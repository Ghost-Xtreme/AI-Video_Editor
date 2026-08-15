"""Per-job workspace creation, safe uploads, and cleanup."""

from __future__ import annotations

from dataclasses import dataclass, field
import logging
from pathlib import Path
import shutil
from uuid import uuid4

from app.config import AppSettings
from app.core.errors import ValidationError
from app.core.security import ensure_child_path, safe_extension, safe_stem


logger = logging.getLogger(__name__)


ALLOWED_VIDEO_EXTENSIONS = {
    ".mp4",
    ".mov",
    ".mkv",
    ".webm",
    ".avi",
    ".m4v",
}

ALLOWED_AUDIO_EXTENSIONS = {
    ".mp3",
    ".wav",
    ".m4a",
    ".aac",
    ".ogg",
    ".flac",
    ".opus",
}

ALLOWED_IMAGE_EXTENSIONS = {
    ".jpg",
    ".jpeg",
    ".png",
    ".webp",
    ".bmp",
}


@dataclass(slots=True)
class JobWorkspace:
    job_id: str
    directory: Path
    input_video: Path | None = None
    input_voiceover: Path | None = None
    captions: Path | None = None
    cut_media: Path | None = None
    output_video: Path | None = None
    filter_script: Path | None = None
    joined_video: Path | None = None
    source_videos: list[Path] = field(default_factory=list)
    timeline_assets: list[Path] = field(default_factory=list)
    metadata: dict = field(default_factory=dict)

    def path(self, filename: str) -> Path:
        return ensure_child_path(self.directory, self.directory / filename)

    def cleanup(self) -> None:
        try:
            shutil.rmtree(self.directory, ignore_errors=True)
        except OSError:
            logger.exception("Could not clean job workspace %s", self.job_id)


class StorageService:
    def __init__(self, config: AppSettings):
        self.config = config
        self.config.ensure_directories()

    def create_job(self) -> JobWorkspace:
        job_id = str(uuid4())
        directory = self.config.jobs_root / job_id
        directory.mkdir(parents=True, exist_ok=False)
        return JobWorkspace(job_id=job_id, directory=directory)

    @staticmethod
    def validate_extension(
        filename: str | None,
        allowed: set[str],
        description: str,
    ) -> str:
        extension = safe_extension(filename)
        if extension not in allowed:
            allowed_text = ", ".join(sorted(allowed))
            raise ValidationError(
                f"Unsupported {description} format "
                f"'{extension or 'unknown'}'. Allowed formats: {allowed_text}"
            )
        return extension

    async def save_upload(
        self,
        upload,
        workspace: JobWorkspace,
        kind: str,
    ) -> Path:
        is_video = kind == "video" or kind.startswith("video-")
        allowed = ALLOWED_VIDEO_EXTENSIONS if is_video else ALLOWED_AUDIO_EXTENSIONS
        limit = (
            self.config.max_video_bytes
            if is_video
            else self.config.max_audio_bytes
        )
        extension = self.validate_extension(upload.filename, allowed, kind)
        stem = safe_stem(upload.filename, kind)
        destination = workspace.path(f"input-{kind}-{stem}{extension}")
        total = 0

        try:
            with destination.open("wb") as stream:
                while True:
                    chunk = await upload.read(self.config.upload_chunk_bytes)
                    if not chunk:
                        break
                    total += len(chunk)
                    if total > limit:
                        raise ValidationError(
                            f"The selected {kind} exceeds the configured "
                            f"{limit / (1024 ** 3):.1f} GB safety limit."
                        )
                    stream.write(chunk)
        except Exception:
            destination.unlink(missing_ok=True)
            raise
        finally:
            try:
                await upload.close()
            except Exception:
                pass

        if total == 0:
            destination.unlink(missing_ok=True)
            raise ValidationError(f"The selected {kind} is empty.")

        if is_video:
            workspace.input_video = destination
            workspace.source_videos.append(destination)
        else:
            workspace.input_voiceover = destination
        return destination

    async def save_timeline_asset(
        self,
        upload,
        workspace: JobWorkspace,
        index: int,
    ) -> Path:
        extension = safe_extension(upload.filename)
        allowed = ALLOWED_VIDEO_EXTENSIONS | ALLOWED_IMAGE_EXTENSIONS
        if extension not in allowed:
            allowed_text = ", ".join(sorted(allowed))
            raise ValidationError(
                f"Unsupported timeline media format '{extension or 'unknown'}'. "
                f"Allowed formats: {allowed_text}"
            )

        stem = safe_stem(upload.filename, f"asset-{index}")
        destination = workspace.path(
            f"timeline-asset-{index:02d}-{stem}{extension}"
        )
        total = 0

        try:
            with destination.open("wb") as stream:
                while True:
                    chunk = await upload.read(self.config.upload_chunk_bytes)
                    if not chunk:
                        break
                    total += len(chunk)
                    if total > self.config.max_video_bytes:
                        raise ValidationError(
                            "A timeline asset exceeds the configured upload limit."
                        )
                    stream.write(chunk)
        except Exception:
            destination.unlink(missing_ok=True)
            raise
        finally:
            try:
                await upload.close()
            except Exception:
                pass

        if total == 0:
            destination.unlink(missing_ok=True)
            raise ValidationError("A selected timeline asset is empty.")

        workspace.timeline_assets.append(destination)
        return destination

    def create_artifact_paths(self, workspace: JobWorkspace) -> JobWorkspace:
        workspace.captions = workspace.path("captions.ass")
        workspace.cut_media = workspace.path("cut-source.mp4")
        workspace.output_video = workspace.path("edited-video.mp4")
        workspace.filter_script = workspace.path("filter-complex.txt")
        workspace.joined_video = workspace.path("joined-source-video.mp4")
        return workspace

    async def save_reference_video(self, upload, reference_id: str) -> Path:
        """Reference videos are stored separately from source uploads and job
        workspaces, in ``config.reference_root``, so they never mix with the
        media used to build the actual render."""
        extension = self.validate_extension(upload.filename, ALLOWED_VIDEO_EXTENSIONS, "reference video")
        destination = self.config.reference_root / f"{reference_id}{extension}"
        total = 0

        try:
            with destination.open("wb") as stream:
                while True:
                    chunk = await upload.read(self.config.upload_chunk_bytes)
                    if not chunk:
                        break
                    total += len(chunk)
                    if total > self.config.max_video_bytes:
                        raise ValidationError(
                            f"The reference video exceeds the configured "
                            f"{self.config.max_video_bytes / (1024 ** 3):.1f} GB safety limit."
                        )
                    stream.write(chunk)
        except Exception:
            destination.unlink(missing_ok=True)
            raise
        finally:
            try:
                await upload.close()
            except Exception:
                pass

        if total == 0:
            destination.unlink(missing_ok=True)
            raise ValidationError("The selected reference video is empty.")

        return destination

    def delete_reference_video(self, reference_id: str) -> None:
        for match in self.config.reference_root.glob(f"{reference_id}.*"):
            match.unlink(missing_ok=True)

    def find_reference_video(self, reference_id: str) -> Path | None:
        matches = list(self.config.reference_root.glob(f"{reference_id}.*"))
        return matches[0] if matches else None

    def persist_uploaded_file(
        self,
        source: Path,
        original_filename: str,
        prefix: str,
    ) -> Path:
        extension = safe_extension(original_filename)
        stem = safe_stem(original_filename)
        destination = self.config.uploads_root / (
            f"{prefix}-{uuid4()}-{stem}{extension}"
        )
        shutil.move(str(source), str(destination))
        return destination


def cleanup_workspace(workspace: JobWorkspace) -> None:
    workspace.cleanup()
