import os
import requests
from datetime import datetime, timedelta, timezone

from newsapi import NewsApiClient


class TimeoutSession(requests.Session):
    def request(self, method, url, **kwargs):
        kwargs.setdefault("timeout", 6)
        return super().request(method, url, **kwargs)


class NewsProvider:

    def __init__(self):

        self.client = NewsApiClient(api_key=os.getenv("NEWS_API_KEY"), session=TimeoutSession())

    def get_trending(self, query: str | None = None, limit: int = 20):

        try:

            if query:
                response = self.client.get_everything(
                    q=query,
                    language="en",
                    sort_by="popularity",
                    from_param=(datetime.now(timezone.utc) - timedelta(days=7)).strftime("%Y-%m-%d"),
                    page_size=min(limit, 100),
                )
            else:
                response = self.client.get_top_headlines(
                    country="in",
                    page_size=min(limit, 100),
                )

            return [
                article.get("title", "").strip()
                for article in response.get("articles", [])
                if article.get("title")
            ]

        except Exception as e:

            print(e)

            return []
