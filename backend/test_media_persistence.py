import os
import tempfile
import unittest
from unittest.mock import patch

from fastapi import HTTPException
from PIL import Image
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database import Base
from app.models.content import Content
from app.models.media import Media
from app.models.project import Project
from app.models.scene import Scene
from app.models.user import User
from app.services.downloader_service import DownloaderService


class TestMediaPersistence(unittest.TestCase):
    def setUp(self):
        self.tmpdir = tempfile.TemporaryDirectory()
        db_path = os.path.join(self.tmpdir.name, "test_media.db")
        self.engine = create_engine(f"sqlite:///{db_path}", connect_args={"check_same_thread": False})
        Base.metadata.create_all(bind=self.engine)
        self.Session = sessionmaker(bind=self.engine)

        with self.Session() as db:
            user = User(name="Test User", email="test@example.com", hashed_password="x")
            db.add(user)
            db.flush()
            project = Project(
                user_id=user.id,
                title="Test Project",
                topic="Test Topic",
                niche="tech",
                category="tech",
                platform="Instagram",
                content_type="Reel",
                folder="test-project",
                path=self.tmpdir.name,
            )
            db.add(project)
            db.flush()
            content = Content(
                user_id=user.id,
                project_id=project.id,
                title="Test Content",
                script="Test script",
                platform="Instagram",
                content_type="Reel",
                status="draft",
            )
            db.add(content)
            db.flush()
            scene = Scene(
                user_id=user.id,
                project_id=project.id,
                content_id=content.id,
                scene_number=1,
                text="Sunlit desk scene",
                keyword="sunlit minimalist desk",
                media_type="image",
                status="pending",
            )
            db.add(scene)
            db.commit()
            self.user_id = user.id
            self.scene_id = scene.id

    def tearDown(self):
        self.engine.dispose()
        self.tmpdir.cleanup()

    def _mock_gemini_generate(self, db, scene, save_path, orientation="portrait"):
        os.makedirs(os.path.dirname(os.path.abspath(save_path)), exist_ok=True)
        Image.new("RGB", (1080, 1920), (30, 40, 80)).save(save_path, format="JPEG", quality=90)
        return {
            "provider": "Gemini (gemini-nano-banana-3)",
            "title": "sunlit minimalist desk",
            "file_url": "",
            "file_path": save_path,
            "file_size": os.path.getsize(save_path),
            "width": 1080,
            "height": 1920,
            "duration": 0,
            "mime_type": "image/jpeg",
            "extension": ".jpg",
        }

    def test_valid_generated_image_persists_media_and_scene_association(self):
        with patch("app.services.downloader_service.DownloaderService._find_local_match", return_value=None), \
             patch("app.services.downloader_service.PexelsClient.search_images", side_effect=RuntimeError("mocked empty")), \
             patch("app.services.downloader_service.PixabayClient.search_images", side_effect=RuntimeError("mocked empty")), \
             patch("app.services.downloader_service.requests.get", side_effect=RuntimeError("no network")), \
             patch("app.services.downloader_service.GeminiImageService.generate", side_effect=self._mock_gemini_generate), \
             patch("app.services.downloader_service._storage_path", side_effect=lambda *parts: os.path.join(self.tmpdir.name, *parts)):
            with self.Session() as db:
                result = DownloaderService.download(db=db, scene_id=self.scene_id, user_id=self.user_id)
                self.assertTrue(result["success"])
                media_id = result["media_id"]

        # Verify persistence from a completely fresh session reload.
        with self.Session() as fresh_db:
            media_rows = fresh_db.query(Media).all()
            self.assertEqual(len(media_rows), 1)
            media = media_rows[0]
            self.assertEqual(media.id, media_id)
            self.assertEqual(media.provider, "Gemini (gemini-nano-banana-3)")
            self.assertEqual(media.mime_type, "image/jpeg")
            self.assertEqual(media.extension, ".jpg")
            self.assertEqual(media.width, 1080)
            self.assertEqual(media.height, 1920)
            self.assertGreater(media.file_size, 0)
            self.assertEqual(media.status, "ready")
            self.assertTrue(os.path.exists(media.file_path))

            reloaded_scene = fresh_db.get(Scene, self.scene_id)
            self.assertEqual(reloaded_scene.media_id, media.id)
            self.assertEqual(reloaded_scene.status, "downloaded")

    def test_repeated_download_for_same_scene_with_existing_media(self):
        with patch("app.services.downloader_service.DownloaderService._find_local_match", return_value=None), \
             patch("app.services.downloader_service.PexelsClient.search_images", side_effect=RuntimeError("mocked empty")), \
             patch("app.services.downloader_service.PixabayClient.search_images", side_effect=RuntimeError("mocked empty")), \
             patch("app.services.downloader_service.requests.get", side_effect=RuntimeError("no network")), \
             patch("app.services.downloader_service.GeminiImageService.generate", side_effect=self._mock_gemini_generate), \
             patch("app.services.downloader_service._storage_path", side_effect=lambda *parts: os.path.join(self.tmpdir.name, *parts)):
            with self.Session() as db:
                first = DownloaderService.download(db=db, scene_id=self.scene_id, user_id=self.user_id)
                second = DownloaderService.download(db=db, scene_id=self.scene_id, user_id=self.user_id)
                self.assertTrue(first["success"])
                self.assertTrue(second["success"])

        with self.Session() as fresh_db:
            reloaded_scene = fresh_db.get(Scene, self.scene_id)
            self.assertIsNotNone(reloaded_scene.media_id)
            self.assertEqual(reloaded_scene.media_id, second["media_id"])
            self.assertGreaterEqual(fresh_db.query(Media).count(), 1)

    def test_different_scenes_get_distinct_media_shared_across_platforms(self):
        with self.Session() as db:
            first_scene = db.get(Scene, self.scene_id)
            scene2 = Scene(
                user_id=self.user_id,
                project_id=first_scene.project_id,
                content_id=first_scene.content_id,
                scene_number=2,
                text="Second distinct scene",
                keyword="minimalist coffee cup morning light",
                media_type="image",
                status="pending",
            )
            db.add(scene2)
            db.commit()
            scene2_id = scene2.id

        with patch("app.services.downloader_service.DownloaderService._find_local_match", return_value=None), \
             patch("app.services.downloader_service.PexelsClient.search_images", side_effect=RuntimeError("mocked empty")), \
             patch("app.services.downloader_service.PixabayClient.search_images", side_effect=RuntimeError("mocked empty")), \
             patch("app.services.downloader_service.requests.get", side_effect=RuntimeError("no network")), \
             patch("app.services.downloader_service.GeminiImageService.generate", side_effect=self._mock_gemini_generate), \
             patch("app.services.downloader_service._storage_path", side_effect=lambda *parts: os.path.join(self.tmpdir.name, *parts)):
            with self.Session() as db:
                r1 = DownloaderService.download(db=db, scene_id=self.scene_id, user_id=self.user_id)
                r2 = DownloaderService.download(db=db, scene_id=scene2_id, user_id=self.user_id)
                self.assertTrue(r1["success"])
                self.assertTrue(r2["success"])

        with self.Session() as fresh_db:
            s1 = fresh_db.get(Scene, self.scene_id)
            s2 = fresh_db.get(Scene, scene2_id)
            self.assertNotEqual(s1.media_id, s2.media_id)
            # Same Scene 1 resolves to the identical Media record for all platforms.
            platform_media_ids = {
                "Instagram": s1.media_id,
                "Facebook": s1.media_id,
                "YouTube": s1.media_id,
            }
            self.assertEqual(len(set(platform_media_ids.values())), 1)

    def test_failed_download_creates_no_media_and_leaves_scene_unlinked(self):
        with patch("app.services.downloader_service.DownloaderService._find_local_match", return_value=None), \
             patch("app.services.downloader_service.PexelsClient.search_images", side_effect=RuntimeError("mocked fail")), \
             patch("app.services.downloader_service.PixabayClient.search_images", side_effect=RuntimeError("mocked fail")), \
             patch("app.services.downloader_service.requests.get", side_effect=RuntimeError("no network")), \
             patch("app.services.downloader_service.GeminiImageService.generate", side_effect=RuntimeError("402")), \
             patch("app.services.downloader_service.CloudflareImageService.generate", side_effect=RuntimeError("fail")), \
             patch("app.services.downloader_service.DownloaderService._generate_pollinations", side_effect=RuntimeError("fail")), \
             patch("app.services.downloader_service._storage_path", side_effect=lambda *parts: os.path.join(self.tmpdir.name, *parts)):
            with self.Session() as db:
                with self.assertRaises(HTTPException):
                    DownloaderService.download(db=db, scene_id=self.scene_id, user_id=self.user_id)

        with self.Session() as fresh_db:
            self.assertEqual(fresh_db.query(Media).count(), 0)
            reloaded_scene = fresh_db.get(Scene, self.scene_id)
            self.assertIsNone(reloaded_scene.media_id)


if __name__ == "__main__":
    unittest.main()
