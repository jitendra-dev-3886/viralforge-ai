from app.core.visual_download import VisualSizeLimitError
import os
import re
import json
import shutil
import subprocess
import threading
import time
from io import BytesIO
from urllib.parse import quote

import requests
from PIL import Image as PILImage, ImageOps

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.scene import Scene
from app.models.media import Media

from app.core.pexels_client import PexelsClient
from app.core.pixabay_client import PixabayClient
from app.core.coverr_client import CoverrClient
from app.core.openverse_client import OpenverseClient
from app.core.wikimedia_client import WikimediaClient
from app.core.media_selection import best_for_query, dimension_score
from app.services.media_service import _storage_path
from app.services.cloudflare_image_service import CloudflareImageService
from app.services.gemini_image_service import GeminiImageService
from types import SimpleNamespace


class DownloaderService:

    _scene_locks_guard = threading.Lock()
    _scene_locks: dict[int, threading.Lock] = {}

    @classmethod
    def _get_scene_lock(cls, scene_id: int) -> threading.Lock:
        with cls._scene_locks_guard:
            lock = cls._scene_locks.get(scene_id)
            if lock is None:
                lock = threading.Lock()
                cls._scene_locks[scene_id] = lock
            return lock

    @staticmethod
    def _generate_pollinations(keyword, save_path, orientation):
        """Last image fallback, validated and normalized for scene rendering."""
        dimensions = {
            "portrait": (1080, 1920),
            "landscape": (1920, 1080),
            "square": (1080, 1080),
        }
        width, height = dimensions.get(orientation, dimensions["square"])
        prompt = (
            "High quality, scene-specific visual, clear subject and action: "
            f"{keyword}. Photorealistic editorial composition, natural detail, "
            "no text, no logo, no watermark."
        )
        url = f"https://image.pollinations.ai/prompt/{quote(prompt, safe='')}"
        response = None
        for attempt in range(3):
            response = requests.get(
                url, params={"width": width, "height": height, "nologo": "true"},
                timeout=(10, 60),
            )
            if response.status_code in (429, 500, 502, 503, 504) and attempt < 2:
                time.sleep(2 * (attempt + 1))
                continue
            break
        response.raise_for_status()
        if not response.headers.get("Content-Type", "").lower().startswith("image/"):
            raise ValueError("Pollinations did not return an image.")
        if not response.content or len(response.content) > 25 * 1024 * 1024:
            raise ValueError("Pollinations returned an empty or oversized image.")

        folder = os.path.dirname(os.path.abspath(save_path))
        os.makedirs(folder, exist_ok=True)
        partial_path = save_path + ".part"
        try:
            with PILImage.open(BytesIO(response.content)) as source:
                image = ImageOps.exif_transpose(source).convert("RGB")
                image = ImageOps.fit(image, (width, height), method=PILImage.Resampling.LANCZOS)
                image.save(partial_path, format="JPEG", quality=92, optimize=True)
            os.replace(partial_path, save_path)
        finally:
            if os.path.exists(partial_path):
                os.remove(partial_path)
        return {
            "provider": "Pollinations AI", "title": keyword, "file_url": "",
            "file_path": save_path, "file_size": os.path.getsize(save_path),
            "width": width, "height": height, "duration": 0,
            "mime_type": "image/jpeg", "extension": ".jpg",
        }

    @staticmethod
    def _local_dimensions(path, media_type):
        """Read dimensions for older uploads whose Media row has no metadata."""
        if media_type == "image":
            try:
                from PIL import Image as PILImage
                with PILImage.open(path) as image:
                    return image.size
            except Exception:
                return (0, 0)

        ffprobe = shutil.which("ffprobe")
        if not ffprobe:
            ffmpeg = shutil.which("ffmpeg")
            if ffmpeg:
                sibling = os.path.join(os.path.dirname(ffmpeg), "ffprobe.exe" if os.name == "nt" else "ffprobe")
                if os.path.isfile(sibling):
                    ffprobe = sibling
        if not ffprobe:
            return (0, 0)
        try:
            probe = subprocess.run(
                [ffprobe, "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height",
                 "-of", "json", str(path)],
                capture_output=True, text=True, timeout=20, check=True,
            )
            stream = (json.loads(probe.stdout).get("streams") or [{}])[0]
            return (stream.get("width", 0), stream.get("height", 0))
        except (OSError, ValueError, KeyError, IndexError, subprocess.SubprocessError):
            return (0, 0)

    @staticmethod
    def _find_local_match(db, scene, keyword, media_type, orientation, excluded_urls, excluded_asset_ids=None):
        """Reuse a user's stored, scene-matching, high-resolution media file."""
        query = (db.query(Media)
                 .filter(Media.user_id == scene.user_id,
                         Media.media_type == media_type,
                         Media.status == "ready")
                 .order_by(Media.updated_at.desc())
                 .limit(500))
        candidates = []
        for item in query.all():
            if ((item.file_url and item.file_url in excluded_urls)
                    or (item.source_url and item.source_url in excluded_urls)
                    or (item.asset_id and str(item.asset_id) in (excluded_asset_ids or set()))):
                continue
            path = _storage_path(item.file_path)
            if not path or not path.is_file():
                continue
            width, height = item.width, item.height
            if not width or not height:
                width, height = DownloaderService._local_dimensions(path, media_type)
            candidate = {
                "record": item,
                "title": item.title or "",
                "tags": item.file_name or "",
                "url": item.file_url or "",
                "width": width,
                "height": height,
            }
            candidates.append(candidate)
        selected = best_for_query(
            candidates,
            lambda item: (item["width"], item["height"]),
            query=keyword,
            media_type=media_type,
            orientation=orientation,
            min_video_long_side=1280,
        )
        return selected["record"] if selected else None

    @staticmethod
    def _search_queries(scene, keyword):
        """Build strict relevance tiers: scene, selected topic, niche, project."""
        content = getattr(scene, "content", None)
        project = getattr(scene, "project", None) or getattr(content, "project", None)
        config = getattr(content, "generation_config", None) or {}
        candidates = [
            ("scene", keyword),
            ("topic", config.get("topic") or getattr(content, "title", None)),
            ("niche", config.get("niche") or getattr(project, "niche", None)),
            ("project", getattr(project, "topic", None) or getattr(project, "title", None)),
        ]
        queries = []
        seen = set()
        for level, value in candidates:
            value = re.sub(r"\s+", " ", str(value or "").replace("_", " ")).strip()
            key = value.casefold()
            if value and key not in seen:
                queries.append((level, value))
                seen.add(key)
        return queries

    @staticmethod
    def _media_orientation(scene: Scene) -> str:
        """Choose source media that needs the least crop for the final post."""
        content = scene.content
        platform = (getattr(content, "platform", "") or "").lower()
        content_type = (getattr(content, "content_type", "") or "").lower()

        if any(value in content_type for value in ("reel", "short", "story")):
            return "portrait"
        if "long video" in content_type or content_type == "video":
            return "landscape"
        if "carousel" in content_type:
            return "portrait"
        if "youtube" in platform and "community" not in content_type:
            return "landscape"
        if "instagram" in platform or "facebook" in platform:
            return "portrait"
        return "square"

    # ==========================================================
    # Download Scene Media
    # ==========================================================

    @staticmethod
    def download(
        db: Session,
        scene_id: int,
        user_id: int | None = None,
    ):
        with DownloaderService._get_scene_lock(scene_id):
            return DownloaderService._download_locked(db=db, scene_id=scene_id, user_id=user_id)

    @staticmethod
    def _download_locked(
        db: Session,
        scene_id: int,
        user_id: int | None = None,
    ):

        # ======================================================
        # Get Scene
        # ======================================================

        db.expire_all()
        scene = (

            db.query(Scene)

            .filter(Scene.id == scene_id)

            .first()

        )

        if scene and user_id is not None and scene.user_id != user_id:
            scene = None

        if not scene:

            raise HTTPException(

                status_code=404,

                detail="Scene not found.",

            )

        # ======================================================
        # Resolve Search Keyword
        # ======================================================

        scene_media_type = (scene.media_type or "").lower()

        if scene_media_type == "image":
            search_keyword = (
                scene.keyword
                or scene.image_prompt
                or scene.video_prompt
            )
        elif scene_media_type == "video":
            search_keyword = (
                scene.keyword
                or scene.video_prompt
                or scene.image_prompt
            )
        else:
            search_keyword = (
                scene.keyword
                or scene.image_prompt
                or scene.video_prompt
            )

        if isinstance(search_keyword, (list, tuple)):
            search_keyword = " ".join(str(item) for item in search_keyword)

        search_keyword = str(search_keyword or "").strip()

        search_queries = DownloaderService._search_queries(scene, search_keyword)
        if not search_queries:

            raise HTTPException(

                status_code=400,

                detail="Add a scene topic, niche, or project description to find relevant media.",

            )

        # ======================================================
        # Already Downloaded?
        # ======================================================

        if scene.media_id:

            media = (

                db.query(Media)

                .filter(
                    Media.id == scene.media_id,
                )

                .first()

            )

            if media and os.path.isfile(media.file_path):

                return {

                    "success": True,

                    "scene_id": scene.id,

                    "media_id": media.id,

                    "provider": media.provider,

                    "title": media.title,

                    "file_name": media.file_name,

                    "file_path": media.file_path,

                    "file_url": media.file_url,

                    "status": media.status,
                    "match_level": next((level for level in ("scene",)
                                         if (media.title or "").startswith(f"Scene {scene.scene_number} [{level}]:")), None),

                }

        # ======================================================
        # Storage Folder
        # ======================================================

        folder = os.path.join(

            "storage",

            "projects",

            str(scene.project_id),

        )

        media_type = (scene.media_type or "").lower()

        if media_type == "image":

            folder = os.path.join(
                folder,
                "images",
            )

        else:

            folder = os.path.join(
                folder,
                "videos",
            )

        os.makedirs(

            folder,

            exist_ok=True,

        )

        # ======================================================
        # File Name
        # ======================================================

        extension = (
            ".jpg"
            if media_type == "image"
            else ".mp4"
        )

        # Scene numbers restart for each content item. Include the content id so
        # generating several selected formats cannot overwrite previous media.
        filename = f"content_{scene.content_id}_scene_{scene.scene_number}{extension}"

        filepath = os.path.join(

            folder,

            filename,

        )

                # ======================================================
        # Download From Pexels or Pixabay
        # ======================================================

        media = None
        provider_errors = []
        provider_results = {}
        orientation = DownloaderService._media_orientation(scene)

        failed_providers = set()
        match_level = "scene"
        excluded_urls = list((getattr(scene.content, "generation_config", None) or {}).get("excluded_media_urls", []))
        # Prefer fresh assets across the user's projects and niches when providers expose stable URLs.
        prior_urls = (db.query(Media.source_url, Media.file_url)
                      .filter(Media.user_id == scene.user_id, Media.status == "ready")
                      .order_by(Media.updated_at.desc()).limit(100).all())
        excluded_urls.extend(url for pair in prior_urls for url in pair if url)
        excluded_asset_ids = {str(asset_id) for (asset_id,) in (
            db.query(Media.asset_id).filter(Media.user_id == scene.user_id,
                                             Media.status == "ready",
                                             Media.asset_id.isnot(None)).all()
        )}
        used_in_output = (db.query(Media.file_url).join(Scene, Scene.media_id == Media.id)
                          .filter(Scene.content_id == scene.content_id, Scene.id != scene.id).all())
        excluded_urls.extend(url for (url,) in used_in_output if url)
        used_media_ids = {media_id for (media_id,) in (
            db.query(Scene.media_id)
            .filter(Scene.content_id == scene.content_id, Scene.id != scene.id)
            .all()
        ) if media_id}
        primary_clients = [PexelsClient, PixabayClient]
        fourth_clients = []
        if media_type == "video" and CoverrClient.API_KEY:
            fourth_clients.append(CoverrClient)
        if media_type == "image" and OpenverseClient.ENABLED:
            fourth_clients.append(OpenverseClient)
        if media_type == "image" and WikimediaClient.ENABLED:
            fourth_clients.append(WikimediaClient)

        def search_clients(clients, query_level, query):
            nonlocal media, match_level
            for client in clients:
                if client in failed_providers:
                    continue
                provider_name = client.__name__.replace("Client", "")
                try:
                    found = client.search_and_download(
                        keyword=query, media_type=media_type, save_path=filepath,
                        orientation=orientation,
                        **({"excluded_urls": excluded_urls} if excluded_urls else {}),
                        **({"excluded_asset_ids": excluded_asset_ids} if client in (PexelsClient, PixabayClient) and excluded_asset_ids else {}),
                    )
                except VisualSizeLimitError:
                    provider_results[provider_name] = "found a visual that exceeds the 1 GB file limit"
                    provider_errors.append(f"{provider_name}: visual exceeds the 1 GB file limit")
                    continue
                except Exception as exc:
                    status = getattr(getattr(exc, "response", None), "status_code", None)
                    credentials_failed = getattr(exc, "credential_error", False) or status in (401, 403) or not getattr(client, "API_KEY", None)
                    provider_key = f"{client.__name__.replace('Client', '').upper()}_API_KEY"
                    reason = (f"API credentials rejected or missing; update {provider_key} in the backend environment and restart the backend" if credentials_failed
                              else "rate limit reached; retry later" if status == 429
                              else "search request rejected (HTTP 400); check search parameters" if status == 400
                              else "request failed; retry later")
                    provider_results[provider_name] = reason
                    provider_errors.append(f"{provider_name}: {reason}")
                    if status != 400 or credentials_failed:
                        failed_providers.add(client)
                    continue
                if found:
                    media = found
                    provider_results[provider_name] = f"downloaded a matching {query_level}-related visual"
                    match_level = query_level
                    return
                provider_results[provider_name] = f"searched; no scene-matching visual for {query_level}"

        # Keep each source in the requested order for every relevance tier:
        # scene first, then topic, niche, and project.
        for query_level, query in search_queries:
            search_clients([PexelsClient], query_level, query)
            if media:
                break
            search_clients([PixabayClient], query_level, query)
            if media:
                break

            local_record = DownloaderService._find_local_match(
                db, scene, query, media_type, orientation, excluded_urls, excluded_asset_ids,
            )
            if local_record and local_record.id not in used_media_ids:
                media = {
                    "reuse_media_id": local_record.id,
                    "provider": local_record.provider or "Local storage",
                    "title": local_record.title or local_record.file_name,
                    "file_name": local_record.file_name,
                    "file_path": str(_storage_path(local_record.file_path)),
                    "file_url": local_record.file_url or "",
                    "mime_type": local_record.mime_type,
                    "extension": local_record.extension,
                    "duration": local_record.duration,
                    "width": local_record.width,
                    "height": local_record.height,
                    "file_size": local_record.file_size,
                }
                provider_results["Local storage"] = f"reused a matching {query_level}-related visual"
                match_level = "local"
                break
            provider_results["Local storage"] = f"no unused scene-matching {query_level} visual"

            if fourth_clients:
                search_clients(fourth_clients, query_level, query)
                if media:
                    break

        # Final fallback creates a new visual from this scene's visual keyword
        # (including when stock video search finds no matching clip).
        if not media:
            generated_scene = SimpleNamespace(
                user_id=scene.user_id, project_id=scene.project_id,
                scene_number=scene.scene_number, content=scene.content,
                keyword=search_keyword, image_prompt=search_keyword,
                video_prompt=search_keyword,
            )
            gemini_error = ""
            try:
                media = GeminiImageService.generate(db, generated_scene, filepath, orientation)
                provider_results["Gemini AI image"] = "generated a scene-specific visual"
                match_level = "generated"
            except Exception as g_exc:
                gemini_error = str(g_exc)[:120]
                try:
                    media = CloudflareImageService.generate(db, generated_scene, filepath, orientation)
                    provider_results["AI image generation"] = "generated a scene-specific visual"
                    match_level = "generated"
                except Exception as exc:
                    cloudflare_error = str(exc)[:120]
                    try:
                        media = DownloaderService._generate_pollinations(
                            search_keyword, filepath, orientation,
                        )
                        provider_results["Pollinations AI"] = "generated a scene-specific visual"
                        match_level = "generated"
                    except Exception as fallback_exc:
                        provider_results["AI image generation"] = (
                            f"Gemini unavailable ({gemini_error}); "
                            f"Cloudflare unavailable ({cloudflare_error}); "
                            f"Pollinations unavailable ({str(fallback_exc)[:120]})"
                        )

        # ======================================================
        # Validate Download
        # ======================================================

        if not media:

            attempts = "; ".join(f"{name}: {status}" for name, status in provider_results.items())
            detail = "No scene-matching visual was found from stock providers or local storage. "
            if attempts:
                detail += attempts + ". "
            detail += "Try a more concrete English subject and action for this scene, or upload a visual."
            raise HTTPException(status_code=503 if provider_errors else 404, detail=detail)

        if not os.path.exists(media["file_path"]):

            raise HTTPException(

                status_code=500,

                detail="Downloaded file not found.",

            )

        # ======================================================
        # Create Media Record
        # ======================================================

        media_record = db.query(Media).filter(Media.id == media["reuse_media_id"]).first() if media.get("reuse_media_id") else Media(

            user_id=scene.user_id,

            project_id=scene.project_id,

            media_type=scene.media_type,

            # The database provider column is VARCHAR(50); AI model identifiers
            # can be much longer than stock provider names.
            provider=str(media.get("provider") or "Unknown")[:50],
            source_url=media.get("source_url") or media.get("file_url"),
            asset_id=str(media.get("asset_id"))[:255] if media.get("asset_id") is not None else None,
            license_info=media.get("license_info"),
            license_status=media.get("license_status") or "unknown",
            usage_history=[{"project_id": scene.project_id, "content_id": scene.content_id, "scene_id": scene.id}],

            title=f"Scene {scene.scene_number} [{match_level}]: {media.get('title') or query}"[:255],

            file_name=media.get("file_name") or filename,

            file_path=media["file_path"],

            file_url=media.get("file_url", ""),

            mime_type=media["mime_type"],

            extension=media["extension"],

            duration=media.get("duration"),

            width=media.get("width"),

            height=media.get("height"),

            file_size=media.get("file_size"),

            status="ready",

        )

                # ======================================================
        # Save Media + Update Scene
        # ======================================================

        try:

            if media.get("reuse_media_id"):
                history = list(media_record.usage_history or [])
                history.append({"project_id": scene.project_id, "content_id": scene.content_id, "scene_id": scene.id})
                media_record.usage_history = history[-100:]

            if not media.get("reuse_media_id"):
                db.add(media_record)
                db.flush()

            # Update Scene

            scene.media_id = media_record.id

            scene.status = "downloaded"

            db.commit()

            db.refresh(media_record)

            db.refresh(scene)

        except Exception as e:

            db.rollback()

            raise HTTPException(

                status_code=500,

                detail=f"Database error : {str(e)}",

            )

        # ======================================================
        # Response
        # ======================================================

        return {

            "success": True,

            "scene_id": scene.id,

            "media_id": media_record.id,

            "provider": media_record.provider,

            "title": media_record.title,

            "file_name": media_record.file_name,

            "file_path": media_record.file_path,

            "file_url": media_record.file_url,

            "media_type": media_record.media_type,

            "match_level": match_level,

            "status": media_record.status,

        }
