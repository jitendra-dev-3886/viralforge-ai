import os
import requests

from dotenv import load_dotenv

from app.core.visual_download import download_visual
from app.core.media_selection import best_by_dimensions, best_for_query

load_dotenv()


class PixabayClient:

    IMAGE_URL = "https://pixabay.com/api/"
    VIDEO_URL = "https://pixabay.com/api/videos/"
    API_KEY = os.getenv("PIXABAY_API_KEY")

    @staticmethod
    def _check_response(response):
        # Pixabay may report invalid credentials as HTTP 400. Never expose
        # its response body or URL, which may contain the API key.
        if response.status_code == 400:
            message = response.text.lower()
            if "key" in message and any(term in message for term in ("invalid", "not valid", "missing")):
                error = requests.HTTPError("Pixabay rejected API credentials", response=response)
                error.credential_error = True
                raise error
        response.raise_for_status()

    @staticmethod
    def _query(query):
        # Pixabay limits q to 100 characters; preserve whole words where possible.
        query = " ".join(query.split())
        if len(query) > 100:
            prefix = query[:100]
            query = prefix.rsplit(" ", 1)[0] if " " in prefix and query[100] != " " else prefix
        return query

    @classmethod
    def headers(cls):
        if not cls.API_KEY:
            raise Exception("PIXABAY_API_KEY not found in .env")

        return {
            "Accept": "application/json",
        }

    @classmethod
    def search_images(
        cls,
        query: str,
        per_page: int = 10,
        page: int = 1,
        orientation: str | None = None,
    ):
        pixabay_orientation = {
            "portrait": "vertical",
            "landscape": "horizontal",
        }.get((orientation or "").lower())
        response = requests.get(
            cls.IMAGE_URL,
            headers=cls.headers(),
            params={
                "key": cls.API_KEY,
                "q": cls._query(query),
                "image_type": "photo",
                "safesearch": "true",
                "per_page": per_page,
                "page": page,
                **({"orientation": pixabay_orientation} if pixabay_orientation else {}),
            },
            timeout=30,
        )
        cls._check_response(response)
        return response.json()

    @classmethod
    def search_videos(cls, query: str, per_page: int = 10, page: int = 1):
        response = requests.get(
            cls.VIDEO_URL,
            headers=cls.headers(),
            params={
                "key": cls.API_KEY,
                "q": cls._query(query),
                "per_page": per_page,
                "page": page,
            },
            timeout=30,
        )
        cls._check_response(response)
        return response.json()

    @classmethod
    def first_image(cls, query: str, orientation: str | None = None, excluded_urls=None, excluded_asset_ids=None):
        excluded = {url.split("?")[0] for url in (excluded_urls or [])}
        excluded_ids = {str(value) for value in (excluded_asset_ids or [])}
        for page in (1, 2):
            data = cls.search_images(query=query, per_page=20, page=page, orientation=orientation)
            hits = [item for item in data.get("hits", [])
                    if str(item.get("id")) not in excluded_ids
                    and not any(str(item.get(key, "")).split("?")[0] in excluded
                               for key in ("largeImageURL", "webformatURL", "previewURL"))]
            image = best_for_query(hits, lambda item: (item.get("imageWidth"), item.get("imageHeight")),
                                   query=query, media_type="image", orientation=orientation)
            if image:
                return {
                    "provider": "Pixabay", "title": image.get("tags", query),
                    "asset_id": image.get("id"), "license_status": "unknown",
                    "file_url": image.get("imageURL") or image.get("largeImageURL"),
                    "width": image.get("imageWidth", 0), "height": image.get("imageHeight", 0),
                    "mime_type": "image/jpeg", "extension": ".jpg", "duration": 0,
                }
        return cls.first_image(query, excluded_urls=excluded_urls, excluded_asset_ids=excluded_asset_ids) if orientation else None

    @classmethod
    def first_video(cls, query: str, orientation: str | None = None, excluded_urls=None, excluded_asset_ids=None):
        excluded = {url.split("?")[0] for url in (excluded_urls or [])}
        excluded_ids = {str(value) for value in (excluded_asset_ids or [])}
        for page in (1, 2):
            data = cls.search_videos(query=query, per_page=20, page=page)
            hits = [item for item in data.get("hits", [])
                    if str(item.get("id")) not in excluded_ids
                    and not any(str(file.get("url", "")).split("?")[0] in excluded
                               for file in item.get("videos", {}).values())]

            def video_dimensions(item):
                files = item.get("videos", {})
                largest = best_by_dimensions(files.values(), lambda file: (file.get("width"), file.get("height")),
                                             media_type="video", orientation=orientation)
                return (largest or {}).get("width", 0), (largest or {}).get("height", 0)

            video = best_for_query(hits, video_dimensions, query=query,
                                   media_type="video", orientation=orientation)
            if not video:
                continue
            files = video.get("videos", {})
            selected_file = best_by_dimensions(files.values(), lambda item: (item.get("width"), item.get("height")),
                                               media_type="video", orientation=orientation)
            if selected_file and selected_file.get("url"):
                return {
                    "provider": "Pixabay", "title": query, "asset_id": video.get("id"), "license_status": "unknown", "file_url": selected_file["url"],
                    "width": selected_file.get("width", 0), "height": selected_file.get("height", 0),
                    "mime_type": "video/mp4", "extension": ".mp4",
                    "duration": int(video.get("duration", 0)),
                }
        return None

    @classmethod
    def download_file(cls, url: str, save_path: str):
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

        download = cls.download_file(media["file_url"], save_path)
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
