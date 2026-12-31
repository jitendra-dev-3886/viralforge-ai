import base64
import os
import tempfile
import unittest
from io import BytesIO
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

from PIL import Image

from app.services.gemini_image_service import GeminiImageService


def _make_png_bytes(width=64, height=64, color=(80, 120, 200)) -> bytes:
    buf = BytesIO()
    Image.new("RGB", (width, height), color).save(buf, format="PNG")
    return buf.getvalue()


class TestGeminiImageService(unittest.TestCase):
    def setUp(self):
        GeminiImageService.reset_cooldown()
        self.scene = SimpleNamespace(
            user_id=1,
            project_id=1,
            scene_number=1,
            content="Test scene content",
            keyword="modern workspace sunset",
            image_prompt="modern workspace sunset",
        )
        self.tmpdir = tempfile.TemporaryDirectory()
        self.save_path = os.path.join(self.tmpdir.name, "scene_1.jpg")

    def tearDown(self):
        self.tmpdir.cleanup()

    def test_extract_inline_data_and_generate_portrait(self):
        png_b64 = base64.b64encode(_make_png_bytes()).decode()
        mock_resp = MagicMock()
        mock_resp.status_code = 200
        mock_resp.raise_for_status.return_value = None
        mock_resp.json.return_value = {
            "candidates": [
                {"content": {"parts": [{"inlineData": {"mimeType": "image/png", "data": png_b64}}]}}
            ]
        }

        with patch.dict(os.environ, {"GEMINI_IMAGE_ENABLED": "true", "GEMINI_API_KEY": "test-key", "GEMINI_IMAGE_MODEL": "gemini-nano-banana-3"}):
            with patch("app.services.gemini_image_service.requests.post", return_value=mock_resp) as post_mock:
                result = GeminiImageService.generate(None, self.scene, self.save_path, orientation="portrait")

        post_mock.assert_called_once()
        self.assertTrue(os.path.exists(self.save_path))
        self.assertEqual(result["width"], 1080)
        self.assertEqual(result["height"], 1920)
        self.assertEqual(result["mime_type"], "image/jpeg")
        self.assertEqual(result["extension"], ".jpg")
        self.assertIn("Gemini", result["provider"])

    def test_extract_imagen_predictions_format(self):
        png_b64 = base64.b64encode(_make_png_bytes()).decode()
        extracted = GeminiImageService._extract_image_bytes(
            {"predictions": [{"bytesBase64Encoded": png_b64}]}
        )
        self.assertTrue(len(extracted) > 0)

    def test_missing_api_key_raises_cleanly(self):
        with patch.dict(os.environ, {"GEMINI_IMAGE_ENABLED": "true"}, clear=True):
            with self.assertRaises(RuntimeError):
                GeminiImageService.generate(None, self.scene, self.save_path)

    def test_disabled_raises_cleanly(self):
        with patch.dict(os.environ, {"GEMINI_IMAGE_ENABLED": "false", "GEMINI_API_KEY": "test-key"}):
            with self.assertRaises(RuntimeError):
                GeminiImageService.generate(None, self.scene, self.save_path)

    def test_empty_response_raises_value_error(self):
        with self.assertRaises(ValueError):
            GeminiImageService._extract_image_bytes({"candidates": []})

    def test_http_402_trips_cooldown_without_retrying_and_recovers_on_reset(self):
        mock_402 = MagicMock()
        mock_402.status_code = 402
        with patch.dict(os.environ, {"GEMINI_IMAGE_ENABLED": "true", "GEMINI_API_KEY": "test-key", "GEMINI_IMAGE_MAX_RETRIES": "2", "GEMINI_IMAGE_COOLDOWN_SECONDS": "60"}):
            with patch("app.services.gemini_image_service.requests.post", return_value=mock_402) as post_mock:
                # First call hits 402 once (no retries) and trips cooldown.
                with self.assertRaises(RuntimeError) as ctx:
                    GeminiImageService.generate(None, self.scene, self.save_path)
                self.assertIn("402", str(ctx.exception))
                self.assertEqual(post_mock.call_count, 1)
                self.assertTrue(GeminiImageService.is_in_cooldown())

                # Second call during cooldown skips the HTTP request completely.
                with self.assertRaises(RuntimeError) as ctx2:
                    GeminiImageService.generate(None, self.scene, self.save_path)
                self.assertIn("cooldown", str(ctx2.exception))
                self.assertEqual(post_mock.call_count, 1)

                # Explicit reset makes Gemini eligible again.
                GeminiImageService.reset_cooldown()
                self.assertFalse(GeminiImageService.is_in_cooldown())


if __name__ == "__main__":
    unittest.main()
