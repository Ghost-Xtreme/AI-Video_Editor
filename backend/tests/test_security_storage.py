from __future__ import annotations

import tempfile
import unittest
from pathlib import Path

from app.config import AppSettings
from app.core.errors import ValidationError
from app.core.security import (
    ensure_child_path,
    normalize_command,
    safe_extension,
    safe_stem,
)
from app.services.storage import (
    ALLOWED_AUDIO_EXTENSIONS,
    ALLOWED_VIDEO_EXTENSIONS,
    StorageService,
)


class SecurityHelperTests(unittest.TestCase):
    def test_safe_extension_is_lowercase(self) -> None:
        self.assertEqual(safe_extension("Movie.MP4"), ".mp4")

    def test_missing_extension(self) -> None:
        self.assertEqual(safe_extension("movie"), "")

    def test_safe_stem_removes_path_and_symbols(self) -> None:
        self.assertEqual(
            safe_stem("../../My unsafe video (final)!.mp4"),
            "My-unsafe-video-final",
        )

    def test_safe_stem_has_fallback(self) -> None:
        self.assertEqual(safe_stem("###.mp4", "video"), "video")

    def test_safe_stem_is_limited(self) -> None:
        self.assertLessEqual(len(safe_stem("x" * 200 + ".mp4")), 80)

    def test_normalize_command(self) -> None:
        self.assertEqual(
            normalize_command("  use   yellow\n captions  "),
            "use yellow captions",
        )

    def test_normalize_command_rejects_too_long(self) -> None:
        with self.assertRaises(ValidationError):
            normalize_command("a" * 11, maximum_length=10)

    def test_ensure_child_path_accepts_child(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            parent = Path(directory)
            child = parent / "inside.txt"
            self.assertEqual(ensure_child_path(parent, child), child.resolve())

    def test_ensure_child_path_rejects_parent_escape(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            parent = Path(directory) / "jobs"
            parent.mkdir()
            with self.assertRaises(ValidationError):
                ensure_child_path(parent, parent / ".." / "outside.txt")


class StorageTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temporary = tempfile.TemporaryDirectory()
        root = Path(self.temporary.name)
        self.config = AppSettings(backend_root=root / "backend")
        self.service = StorageService(self.config)

    def tearDown(self) -> None:
        self.temporary.cleanup()

    def test_create_job_has_unique_directory(self) -> None:
        first = self.service.create_job()
        second = self.service.create_job()
        self.assertNotEqual(first.job_id, second.job_id)
        self.assertTrue(first.directory.is_dir())
        self.assertTrue(second.directory.is_dir())

    def test_artifact_paths_stay_in_job(self) -> None:
        job = self.service.create_job()
        self.service.create_artifact_paths(job)
        for path in (
            job.captions,
            job.cut_media,
            job.output_video,
            job.filter_script,
        ):
            self.assertIsNotNone(path)
            self.assertEqual(path.parent, job.directory.resolve())

    def test_workspace_cleanup(self) -> None:
        job = self.service.create_job()
        marker = job.path("marker.txt")
        marker.write_text("test", encoding="utf-8")
        job.cleanup()
        self.assertFalse(job.directory.exists())

    def test_video_extensions(self) -> None:
        for extension in ALLOWED_VIDEO_EXTENSIONS:
            with self.subTest(extension=extension):
                result = self.service.validate_extension(
                    f"video{extension}",
                    ALLOWED_VIDEO_EXTENSIONS,
                    "video",
                )
                self.assertEqual(result, extension)

    def test_audio_extensions(self) -> None:
        for extension in ALLOWED_AUDIO_EXTENSIONS:
            with self.subTest(extension=extension):
                result = self.service.validate_extension(
                    f"audio{extension}",
                    ALLOWED_AUDIO_EXTENSIONS,
                    "voiceover",
                )
                self.assertEqual(result, extension)

    def test_reject_unsupported_video_extension(self) -> None:
        with self.assertRaises(ValidationError):
            self.service.validate_extension(
                "video.exe",
                ALLOWED_VIDEO_EXTENSIONS,
                "video",
            )

    def test_reject_missing_extension(self) -> None:
        with self.assertRaises(ValidationError):
            self.service.validate_extension(
                "video",
                ALLOWED_VIDEO_EXTENSIONS,
                "video",
            )


if __name__ == "__main__":
    unittest.main()

