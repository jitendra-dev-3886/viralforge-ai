import base64
import logging
import os
import time
from io import BytesIO

import requests
from PIL import Image as PILImage, ImageOps

logger = logging.getLogger(__name__)

_DIMENSIONS = {
    "portrait": (1080, 1920, "9:16"),
    "landscape": (1920, 1080, "16:9"),
    "square": (1080, 1080, "1:1"),
}


class GeminiImageService:
    """Generate and validate scene visuals via Google Gemini Image API."""

    _cooldown_until: float = 0.0
    _cooldown_reason: str = ""

    @classmethod
    def reset_cooldown(cls) -> None:
        cls._cooldown_until = 0.0
        cls._cooldown_reason = ""

    @classmethod
    def is_in_cooldown(cls) -> bool:
        return time.monotonic() < cls._cooldown_until

    @classmethod
    def _trip_cooldown(cls, reason: str) -> None:
        seconds = max(0, int(os.getenv("GEMINI_IMAGE_COOLDOWN_SECONDS", "900")))
        cls._cooldown_until = time.monotonic() + seconds
        cls._cooldown_reason = reason

    @staticmethod
    def _api_key() -> str:
        return (
            os.getenv("GEMINI_IMAGE_API_KEY")
            or os.getenv("GEMINI_API_KEY")
            or os.getenv("GOOGLE_API_KEY")
            or ""
        ).strip()

    @staticmethod
    def is_enabled() -> bool:
        return os.getenv("GEMINI_IMAGE_ENABLED", "true").strip().lower() == "true"

    @staticmethod
    def model_name() -> str:
        return os.getenv("GEMINI_IMAGE_MODEL", "gemini-nano-banana-3").strip()

    @staticmethod
    def _extract_image_bytes(payload: dict) -> bytes:
        # Support both Gemini generateContent inlineData and Imagen predictions formats.
        for candidate in payload.get("candidates") or []:
            parts = (candidate.get("content") or {}).get("parts") or []
            for part in parts:
                inline = part.get("inlineData") or part.get("inline_data") or {}
                data = inline.get("data")
                mime = str(inline.get("mimeType") or inline.get("mime_type") or "").lower()
                if data and (not mime or mime.startswith("image/")):
                    return base64.b64decode(data)

        for prediction in payload.get("predictions") or []:
            b64 = prediction.get("bytesBase64Encoded")
            if b64:
                return base64.b64decode(b64)

        raise ValueError("Gemini response did not contain image bytes.")

    @staticmethod
    def generate(db, scene, save_path: str, orientation: str = "portrait") -> dict:
        if not GeminiImageService.is_enabled():
            raise RuntimeError("Gemini image generation is disabled.")

        if GeminiImageService.is_in_cooldown():
            raise RuntimeError(
                f"Gemini image generation paused during cooldown ({GeminiImageService._cooldown_reason})."
            )

        api_key = GeminiImageService._api_key()
        if not api_key:
            raise RuntimeError("GEMINI_API_KEY is not configured.")

        model = GeminiImageService.model_name()
        timeout_sec = int(os.getenv("GEMINI_IMAGE_TIMEOUT", "60"))
        max_retries = max(0, int(os.getenv("GEMINI_IMAGE_MAX_RETRIES", "2")))
        width, height, aspect_ratio = _DIMENSIONS.get(orientation, _DIMENSIONS["portrait"])

        scene_text = (
            getattr(scene, "image_prompt", None)
            or getattr(scene, "keyword", None)
            or getattr(scene, "content", None)
            or "high quality social media scene"
        )
        prompt = (
            f"High-quality photorealistic editorial visual for a {aspect_ratio} social media scene. "
            f"Subject and action: {str(scene_text).strip()[:400]}. "
            "Natural lighting, sharp detail, no text, no watermark, no logo."
        )

        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
        headers = {"Content-Type": "application/json", "x-goog-api-key": api_key}
        body = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {
                "responseModalities": ["IMAGE"],
                "imageConfig": {"aspectRatio": aspect_ratio},
            },
        }

        last_exc = None
        image_bytes = None
        for attempt in range(max_retries + 1):
            try:
                response = requests.post(url, headers=headers, json=body, timeout=(10, timeout_sec))
                if response.status_code == 402:
                    GeminiImageService._trip_cooldown("billing/credits depleted (HTTP 402)")
                    logger.warning(
                        "Gemini image generation paused (HTTP 402 billing/credits depleted). "
                        "Top up credits in Google AI Studio; falling back to other providers."
                    )
                    raise RuntimeError("Gemini image generation failed: billing/credits depleted (HTTP 402).")
                if response.status_code in (429, 500, 502, 503, 504) and attempt < max_retries:
                    time.sleep(1.5 * (2 ** attempt))
                    continue
                response.raise_for_status()
                image_bytes = GeminiImageService._extract_image_bytes(response.json())
                break
            except RuntimeError:
                raise
            except Exception as exc:
                last_exc = exc
                logger.warning(
                    "Gemini image generation attempt %s/%s failed: model=%s error=%s",
                    attempt + 1, max_retries + 1, model, type(exc).__name__,
                )
                if attempt < max_retries:
                    time.sleep(1.5 * (2 ** attempt))

        if not image_bytes or len(image_bytes) > 25 * 1024 * 1024:
            raise RuntimeError(f"Gemini image generation failed: {type(last_exc).__name__ if last_exc else 'empty image'}")

        folder = os.path.dirname(os.path.abspath(save_path))
        os.makedirs(folder, exist_ok=True)
        partial_path = save_path + ".part"
        try:
            with PILImage.open(BytesIO(image_bytes)) as source:
                img = ImageOps.exif_transpose(source).convert("RGB")
                img = ImageOps.fit(img, (width, height), method=PILImage.Resampling.LANCZOS)
                img.save(partial_path, format="JPEG", quality=92, optimize=True)
            os.replace(partial_path, save_path)
        finally:
            if os.path.exists(partial_path):
                os.remove(partial_path)

        return {
            "provider": f"Gemini ({model})"[:50],
            "title": str(scene_text).strip()[:120],
            "file_url": "",
            "file_path": save_path,
            "file_size": os.path.getsize(save_path),
            "width": width,
            "height": height,
            "duration": 0,
            "mime_type": "image/jpeg",
            "extension": ".jpg",
        }
