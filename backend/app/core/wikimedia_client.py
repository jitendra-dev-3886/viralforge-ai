"""Public openly licensed image fallback via the official Wikimedia Commons API."""
import io
import os
import re
from urllib.parse import urlsplit

import requests
from dotenv import load_dotenv
from PIL import Image, ImageOps

from app.core.media_selection import best_for_query
from app.core.visual_download import MAX_VISUAL_BYTES, VisualSizeLimitError, limited_chunks

load_dotenv()


def _strip_html(value: str) -> str:
    return re.sub(r"<[^>]+>", "", str(value or "")).strip()


class WikimediaClient:
    ENABLED = os.getenv("WIKIMEDIA_ENABLED", "true").lower() == "true"
    API_KEY = "public"
    API_URL = "https://commons.wikimedia.org/w/api.php"
    ALLOWED_MIMES = {"image/jpeg", "image/png", "image/webp"}
    USER_AGENT = "ViralFlow/1.0 (https://viralflow.click)"

    @classmethod
    def search_and_download(cls, keyword, media_type, save_path, orientation=None, excluded_urls=None):
        if media_type != "image" or not cls.ENABLED:
            return None

        response = requests.get(
            cls.API_URL,
            params={
                "action": "query",
                "generator": "search",
                "gsrnamespace": 6,
                "gsrsearch": f"{keyword} filetype:bitmap",
                "gsrlimit": 15,
                "prop": "imageinfo",
                "iiprop": "url|size|mime|extmetadata",
                "iiurlwidth": 1600,
                "format": "json",
            },
            headers={"Accept": "application/json", "User-Agent": cls.USER_AGENT},
            timeout=(10, 30),
        )
        response.raise_for_status()
        pages = (response.json().get("query") or {}).get("pages") or {}
        excluded = {url.split("?")[0] for url in (excluded_urls or [])}

        candidates = []
        for page in pages.values():
            info_list = page.get("imageinfo") or []
            if not info_list:
                continue
            info = info_list[0]
            mime = str(info.get("mime") or "").lower()
            url = info.get("thumburl") or info.get("url") or ""
            parsed = urlsplit(url)
            if (
                mime not in cls.ALLOWED_MIMES
                or parsed.scheme != "https"
                or parsed.port not in (None, 443)
                or url.split("?")[0] in excluded
            ):
                continue
            ext = info.get("extmetadata") or {}
            license_name = _strip_html((ext.get("LicenseShortName") or {}).get("value"))
            artist = _strip_html((ext.get("Artist") or {}).get("value"))
            candidates.append({
                "url": url,
                "source_url": info.get("descriptionurl") or url,
                "title": str(page.get("title") or keyword).replace("File:", "", 1),
                "tags": str(page.get("title") or ""),
                "width": info.get("thumbwidth") or info.get("width") or 0,
                "height": info.get("thumbheight") or info.get("height") or 0,
                "license_name": license_name,
                "artist": artist,
            })

        selected = best_for_query(
            candidates,
            lambda item: (item.get("width"), item.get("height")),
            query=keyword,
            media_type="image",
            orientation=orientation,
        )
        if not selected:
            return None

        with requests.get(
            selected["url"],
            headers={"User-Agent": cls.USER_AGENT},
            stream=True,
            timeout=(10, 60),
        ) as download:
            download.raise_for_status()
            ctype = str(download.headers.get("Content-Type") or "").lower()
            if not ctype.startswith("image/"):
                raise ValueError("Wikimedia source did not return an image.")
            buffer = io.BytesIO()
            for chunk in limited_chunks(download):
                buffer.write(chunk)

        buffer.seek(0)
        partial = save_path + ".part"
        os.makedirs(os.path.dirname(os.path.abspath(save_path)), exist_ok=True)
        try:
            with Image.open(buffer) as source:
                photo = ImageOps.exif_transpose(source).convert("RGB")
                photo.thumbnail((4096, 4096))
                width, height = photo.size
                photo.save(partial, format="JPEG", quality=92)
            if os.path.getsize(partial) > MAX_VISUAL_BYTES:
                raise VisualSizeLimitError()
            os.replace(partial, save_path)
        finally:
            if os.path.exists(partial):
                os.remove(partial)

        license_parts = []
        if selected.get("license_name"):
            license_parts.append(selected["license_name"])
        if selected.get("artist"):
            license_parts.append(f"Author: {selected['artist'][:120]}")
        license_info = " | ".join(license_parts) or "See Wikimedia Commons description page for license terms"

        return {
            "provider": "Wikimedia Commons",
            "title": selected["title"][:255],
            "file_url": selected["url"],
            "source_url": selected["source_url"],
            "license_info": license_info[:500],
            "license_status": "attributed" if selected.get("license_name") else "unknown",
            "file_path": save_path,
            "file_size": os.path.getsize(save_path),
            "width": width,
            "height": height,
            "duration": 0,
            "mime_type": "image/jpeg",
            "extension": ".jpg",
        }
