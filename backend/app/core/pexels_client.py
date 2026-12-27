import os
import requests

from dotenv import load_dotenv

from app.core.visual_download import download_visual
from app.core.media_selection import best_by_dimensions, best_for_query

load_dotenv()


class PexelsClient:

    IMAGE_URL = "https://api.pexels.com/v1/search"

    VIDEO_URL = "https://api.pexels.com/videos/search"

    API_KEY = os.getenv("PEXELS_API_KEY")

    # ==========================================================
    # Headers
    # ==========================================================

    @classmethod
    def headers(cls):

        if not cls.API_KEY:

            raise Exception(
                "PEXELS_API_KEY not found in .env"
            )

        return {
            "Authorization": cls.API_KEY,
        }

    # ==========================================================
    # Search Images
    # ==========================================================

    @classmethod
    def search_images(
        cls,
        query: str,
        per_page: int = 10,
        page: int = 1,
        orientation: str | None = None,
    ):

        response = requests.get(

            cls.IMAGE_URL,

            headers=cls.headers(),

            params={
                "query": query,
                "per_page": per_page,
                "page": page,
                **({"orientation": orientation} if orientation else {}),
            },

            timeout=30,

        )

        response.raise_for_status()

        return response.json()

    # ==========================================================
    # Search Videos
    # ==========================================================

    @classmethod
    def search_videos(
        cls,
        query: str,
        per_page: int = 10,
        page: int = 1,
        orientation: str | None = None,
    ):

        response = requests.get(

            cls.VIDEO_URL,

            headers=cls.headers(),

            params={
                "query": query,
                "per_page": per_page,
                "page": page,
                **({"orientation": orientation} if orientation else {}),
            },

            timeout=30,

        )

        response.raise_for_status()

        return response.json()

    # ==========================================================
    # First Image
    # ==========================================================

    @classmethod
    def first_image(
        cls,
        query: str,
        orientation: str | None = None,
        excluded_urls=None,
        excluded_asset_ids=None,
    ):
        excluded = {url.split("?")[0] for url in (excluded_urls or [])}
        excluded_ids = {str(value) for value in (excluded_asset_ids or [])}
        for page in (1, 2):
            data = cls.search_images(query=query, per_page=20, page=page, orientation=orientation)
            photos = [item for item in data.get("photos", [])
                      if str(item.get("id")) not in excluded_ids
                      and not any(str(url).split("?")[0] in excluded for url in item.get("src", {}).values())]
            photo = best_for_query(photos, lambda item: (item.get("width"), item.get("height")),
                                   query=query, media_type="image", orientation=orientation)
            if photo:
                return {
                    "provider": "Pexels",
                    "asset_id": photo.get("id"), "license_status": "unknown",
                    "title": photo.get("alt") or query,
                    "file_url": photo["src"].get("original") or photo["src"]["large2x"],
                    "width": photo.get("width", 0),
                    "height": photo.get("height", 0),
                    "mime_type": "image/jpeg",
                    "extension": ".jpg",
                    "duration": 0,
                }
        return cls.first_image(query, excluded_urls=excluded_urls, excluded_asset_ids=excluded_asset_ids) if orientation else None

    # ==========================================================
    # First Video
    # ==========================================================

    @classmethod
    def first_video(
        cls,
        query: str,
        orientation: str | None = None,
        excluded_urls=None,
        excluded_asset_ids=None,
    ):
        excluded = {url.split("?")[0] for url in (excluded_urls or [])}
        excluded_ids = {str(value) for value in (excluded_asset_ids or [])}
        for page in (1, 2):
            data = cls.search_videos(query=query, per_page=20, page=page, orientation=orientation)
            videos = [item for item in data.get("videos", [])
                      if str(item.get("id")) not in excluded_ids
                      and not any(str(file.get("link", "")).split("?")[0] in excluded for file in item.get("video_files", []))]
            video = best_for_query(videos, lambda item: (item.get("width"), item.get("height")),
                                   query=query, media_type="video", orientation=orientation)
            if not video:
                continue
            files = video.get("video_files", [])
            if not files:
                continue
            best = best_by_dimensions(
                [item for item in files if item.get("file_type") in (None, "video/mp4")],
                lambda item: (item.get("width"), item.get("height")),
                media_type="video", orientation=orientation,
            )
            if not best or not best.get("link"):
                continue
            return {
                "provider": "Pexels",
                "asset_id": video.get("id"), "license_status": "unknown",
                "title": query,
                "file_url": best["link"],
                "width": best.get("width", 0),
                "height": best.get("height", 0),
                "mime_type": "video/mp4",
                "extension": ".mp4",
                "duration": int(video.get("duration", 0)),
            }
        return cls.first_video(query, excluded_urls=excluded_urls, excluded_asset_ids=excluded_asset_ids) if orientation else None

    # ==========================================================
    # Download File
    # ==========================================================

    @classmethod
    def download_file(
        cls,
        url: str,
        save_path: str,
    ):

        return download_visual(url, save_path)

    @classmethod
    def search_and_download(
        cls,
        keyword: str,
        media_type: str,
        save_path: str,
        orientation: str | None = None,
        excluded_urls=None,
        excluded_asset_ids=None,
    ):

        if media_type.lower() == "image":

            media = cls.first_image(keyword, orientation=orientation, excluded_urls=excluded_urls, excluded_asset_ids=excluded_asset_ids)

        elif media_type.lower() == "video":

            media = cls.first_video(keyword, orientation=orientation, excluded_urls=excluded_urls, excluded_asset_ids=excluded_asset_ids)

        else:

            raise Exception("Unsupported media type.")

        if not media:

            return None

        download = cls.download_file(

            media["file_url"],

            save_path,

        )

        return {

            "provider": media["provider"],

            "asset_id": media.get("asset_id"),

            "license_status": media.get("license_status", "unknown"),

            "title": media["title"],

            "file_url": media["file_url"],

            "file_path": download["file_path"],

            "file_size": download["file_size"],

            "width": media["width"],

            "height": media["height"],

            "mime_type": media["mime_type"],

            "extension": media["extension"],

            "duration": media["duration"],

        }
