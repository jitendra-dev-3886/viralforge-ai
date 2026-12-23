import re
import json
import logging
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from time import monotonic
from typing import Optional

logger = logging.getLogger(__name__)


def youtube_error_summary(exc):
    # HttpError text includes the request URL and API key. Log only known codes.
    status = getattr(getattr(exc, "resp", None), "status", None)
    reason = "unknown"
    try:
        errors = json.loads(exc.content).get("error", {}).get("errors", [])
        known = {"quotaExceeded", "dailyLimitExceeded", "keyInvalid", "accessNotConfigured",
                 "ipRefererBlocked", "forbidden", "rateLimitExceeded", "badRequest",
                 "invalidParameter", "invalidValue"}
        reason = next((item.get("reason") for item in errors if item.get("reason") in known), "unknown")
    except (AttributeError, ValueError, TypeError):
        pass
    return status, reason

class TrendService:
    """Return up to five live topics per language for any selected niche."""
    _cache = {}
    _NICHE_SEEDS = {
        "sarkariupdates": ("recruitment|government exam|official notification|admit card|exam result|eligibility|application deadline|government scheme", "सरकारी भर्ती|सरकारी परीक्षा|आधिकारिक सूचना|एडमिट कार्ड|परीक्षा परिणाम|पात्रता|आवेदन|सरकारी योजना"),
        "aitechnology": ("artificial intelligence|AI agents|machine learning|software development|coding|automation|cybersecurity|APIs", "आर्टिफिशियल इंटेलिजेंस|एआई|कोडिंग|सॉफ्टवेयर|ऑटोमेशन|साइबर सुरक्षा|तकनीक|डेटा"),
        "cosmicknowledge": ("space|planets|stars|black holes|galaxies|astronomy|space mission|universe", "अंतरिक्ष|ग्रह|तारे|ब्लैक होल|आकाशगंगा|ब्रह्मांड|अंतरिक्ष मिशन"),
        "financialfreedom": ("saving|budgeting|investing|debt|financial planning|insurance|tax|credit score", "बचत|बजट|निवेश|कर्ज|वित्तीय योजना|बीमा|टैक्स|क्रेडिट स्कोर|पैसा"),
        "loveromance": ("dating|romance|relationship|couples|attraction|communication|trust|boundaries", "डेटिंग|प्यार|प्रेम|रिश्ता|रिश्ते|आकर्षण|बातचीत|भरोसा|सीमाएं"),
        "psychology": ("psychology|behavior|emotions|cognition|attachment|personality|memory|biases", "मनोविज्ञान|व्यवहार|भावनाएं|सोच|लगाव|व्यक्तित्व|याददाश्त|पूर्वाग्रह"),
        "morningspiritual": ("spirituality|meditation|prayer|yoga|mantra|devotion|mindfulness|morning routine", "आध्यात्मिक|ध्यान|प्रार्थना|योग|मंत्र|भक्ति|सचेतन|सुबह की दिनचर्या"),
        "intimacyindex": ("dating|romance|relationship|couples|attraction|communication|trust|boundaries", "डेटिंग|प्यार|प्रेम|रिश्ता|रिश्ते|आकर्षण|बातचीत|भरोसा|सीमाएं"),
        "finlogic": ("saving|budgeting|investing|debt|financial planning|insurance|tax|credit score", "बचत|बजट|निवेश|कर्ज|वित्तीय योजना|बीमा|टैक्स|क्रेडिट स्कोर|पैसा"),
        "cosmicnight": ("space|planets|stars|black holes|galaxies|astronomy|space mission|universe", "अंतरिक्ष|ग्रह|तारे|ब्लैक होल|आकाशगंगा|ब्रह्मांड|अंतरिक्ष मिशन"),
        "psychopathcc": ("psychology|behavior|emotions|cognition|attachment|personality|memory|biases", "मनोविज्ञान|व्यवहार|भावनाएं|सोच|लगाव|व्यक्तित्व|याददाश्त|पूर्वाग्रह"),
        "ystech": ("artificial intelligence|AI agents|machine learning|software development|coding|automation|cybersecurity|APIs", "आर्टिफिशियल इंटेलिजेंस|एआई|कोडिंग|सॉफ्टवेयर|ऑटोमेशन|साइबर सुरक्षा|तकनीक|डेटा"),
        "zenhack": ("mindset|habits|discipline|focus|confidence|stress|productivity|personal growth", "मानसिकता|आदतें|अनुशासन|ध्यान|आत्मविश्वास|तनाव|उत्पादकता|व्यक्तिगत विकास"),
    }

    @staticmethod
    def _identity(value):
        return re.sub(r"[^a-z0-9]", "", str(value or "").casefold())

    @classmethod
    def _scope_terms(cls, niche, boundary, brand, language):
        identities = (cls._identity(niche), cls._identity(brand))
        seeded = None
        for identity in identities:
            seeded = next((value for key, value in cls._NICHE_SEEDS.items() if key in identity), None)
            if seeded:
                break
        if seeded:
            return (seeded[1] if language == "hi" else seeded[0]).split("|")
        if boundary:
            terms = [item.strip() for item in re.split(r"[,;]", boundary) if item.strip()]
            terms = [item for item in terms if bool(re.search(r"[\u0900-\u097f]", item)) == (language == "hi")]
            if terms:
                return terms[:12]
        return [niche] if niche else []

    @classmethod
    def _is_niche_relevant(cls, title, niche, boundary, brand, language):
        text = re.sub(r"[^\w\u0900-\u097f]+", " ", str(title or "").casefold())
        stop = {"about", "after", "before", "from", "into", "what", "when", "where", "which", "your", "with", "basic", "guide", "tips", "things", "ways"}
        for phrase in cls._scope_terms(niche, boundary, brand, language):
            value = re.sub(r"[^\w\u0900-\u097f]+", " ", phrase.casefold()).strip()
            if value and value in text:
                return True
            words = [word for word in value.split() if len(word) > 2 and word not in stop]
            if any(re.search(rf"(?<!\w){re.escape(word)}\w*", text) for word in words):
                return True
        return False

    @staticmethod
    def _unique_titles(items) -> list[str]:
        titles = []
        seen = set()
        for item in items:
            title = item.get("title", "") if isinstance(item, dict) else item
            title = re.sub(r"\s+", " ", str(title or "")).strip()
            key = TrendService._title_key(title)
            if title and key and key not in seen:
                seen.add(key)
                titles.append(title)
        return titles

    @staticmethod
    def _title_key(title: str) -> str:
        return re.sub(r"[^\w\u0900-\u097f]+", "", title.casefold())

    @classmethod
    def get_trending(cls, niche: Optional[str] = None, limit: int = 10, *, credentials=None, user_id=None, brand="", boundary="", platform="", content_type=""):
        query = re.sub(r"[_\s]+", " ", niche or "").strip()
        if not query:
            return {"trends": [], "niche": "", "total": 0, "live_count": 0, "sources": []}
        cache_key = (user_id, query.casefold(), brand, boundary, platform, content_type)
        cached = cls._cache.get(cache_key)
        if cached and monotonic() < cached[0]:
            return cached[1]
        search_terms = cls._scope_terms(query, boundary, brand, "en")
        search_query = "|".join(search_terms[:8]) if search_terms else query
        topics, sources = [], []
        def fetch_source(provider, query_for_provider, language):
            try:
                if provider == "YouTube":
                    from app.providers.youtube_trends import YoutubeProvider
                    return provider, YoutubeProvider().get_trending(query=query_for_provider, limit=25, language=language)
                if provider == "News":
                    from app.providers.news_provider import NewsProvider
                    return provider, NewsProvider().get_trending(query=query_for_provider.replace("|", " OR "), limit=20)
                from app.providers.rss_provider import RSSProvider
                return "Google News", RSSProvider().get_trending(query=query_for_provider, language=language, limit=30)
            except Exception as exc:
                if provider == "YouTube":
                    status, reason = youtube_error_summary(exc)
                    logger.warning("YouTube trends unavailable: error=%s status=%s reason=%s; trying other sources",
                                   type(exc).__name__, status, reason)
                else:
                    logger.warning("%s trends unavailable: error=%s", provider, type(exc).__name__)
                return provider, []

        def fetch_language(language):
            local_query = search_query
            language_terms = cls._scope_terms(query, boundary, brand, language)
            if language_terms:
                local_query = "|".join(language_terms[:8])
            provider_jobs = [("YouTube", local_query), ("Google News", local_query)]
            if language == "en":
                provider_jobs.append(("News", local_query))
            found, available = [], []
            with ThreadPoolExecutor(max_workers=len(provider_jobs)) as pool:
                futures = [pool.submit(fetch_source, provider, source_query, language)
                           for provider, source_query in provider_jobs]
                for future in as_completed(futures):
                    provider, titles = future.result()
                    if titles:
                        available.append(provider)
                        found.extend(titles)
            return language, found, available

        with ThreadPoolExecutor(max_workers=2) as pool:
            language_results = [future.result() for future in
                                (pool.submit(fetch_language, language) for language in ("hi", "en"))]
        for language, source_titles, available_sources in language_results:
            sources.extend(source for source in available_sources if source not in sources)

            def matches_language(title):
                return (bool(re.search(r"[\u0900-\u097f]", title)) if language == "hi"
                        else any(c.isalpha() for c in title) and all(c.isascii() for c in title if c.isalpha()))

            live_titles = [title for title in cls._unique_titles(source_titles)
                           if matches_language(title)
                           and cls._is_niche_relevant(title, query, boundary, brand, language)][:30]
            scope_terms = cls._scope_terms(query, boundary, brand, language)
            topics.extend({"title": title, "category": query, "language": language, "source": "live",
                           "scope_terms": scope_terms}
                          for title in live_titles)

        if topics:
            from app.providers.trend_ai_ranker import TrendAIRanker

            topics = TrendAIRanker.rank(topics, niche=query, boundary=boundary or query, brand=brand,
                                        platform=platform, content_type=content_type, credentials=credentials or {})
        observed_at = datetime.now(timezone.utc).isoformat()
        for topic in topics:
            topic["observed_at"] = observed_at
        result = {
            "trends": topics,
            "niche": query,
            "total": len(topics),
            "live_count": sum(topic["source"] == "live" for topic in topics),
            "sources": sources,
        }
        # Cache complete live lists longer; retry incomplete sources after a minute.
        if len(cls._cache) >= 128:
            cls._cache.clear()
        cls._cache[cache_key] = (monotonic() + (600 if result["live_count"] == 10 else 60), result)
        return result
