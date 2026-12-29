import os
import re
from datetime import datetime, timedelta, timezone
from pathlib import Path
from dotenv import load_dotenv
from googleapiclient.discovery import build
import httplib2

BASE_DIR = Path(__file__).resolve().parents[2]
load_dotenv(BASE_DIR / ".env")


class YoutubeProvider:

    def __init__(self):

        key = os.getenv("YOUTUBE_API_KEY")

        if not key:
            raise ValueError("YOUTUBE_API_KEY is not configured")

        self.youtube = build(
            "youtube",
            "v3",
            developerKey=key,
            http=httplib2.Http(timeout=8),
            cache_discovery=False,
        )

    def get_trending(self, query: str | None = None, limit: int = 25, language: str = "en"):
        """Return video titles, optionally focused on one creator niche."""
        limit = max(1, min(limit, 50))

        if not query:
            params = {
                "part": "snippet",
                "chart": "mostPopular",
                "maxResults": limit,
            }
            if language == "hi":
                params["regionCode"] = "IN"
            response = self.youtube.videos().list(**params).execute()
        else:
            # A recent niche search produces useful creator topics; the global
            # most-popular endpoint cannot be filtered by niche.
            published_after = (
                datetime.now(timezone.utc) - timedelta(days=7)
            ).isoformat().replace("+00:00", "Z")
            params = {
                "part": "snippet",
                # YouTube search uses the pipe character for OR; the word OR
                # is treated as a query term and can produce invalid/poor searches.
                "q": re.sub(r"\s+OR\s+", "|", query, flags=re.IGNORECASE),
                "type": "video",
                "order": "viewCount",
                "relevanceLanguage": language,
                "publishedAfter": published_after,
                "maxResults": limit,
            }
            if language == "hi":
                params["regionCode"] = "IN"
            response = self.youtube.search().list(**params).execute()

        return [
            item.get("snippet", {}).get("title", "").strip()
            for item in response.get("items", [])
            if item.get("snippet", {}).get("title")
        ]
