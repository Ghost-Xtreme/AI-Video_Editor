"""Application configuration and filesystem layout."""

from __future__ import annotations

from dataclasses import dataclass, field
import os
import secrets
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent.parent / ".env")


def _env_int(name: str, default: int) -> int:
    raw = os.getenv(name)
    if raw is None:
        return default
    try:
        return int(raw)
    except ValueError:
        return default


def _env_float(name: str, default: float) -> float:
    raw = os.getenv(name)
    if raw is None:
        return default
    try:
        return float(raw)
    except ValueError:
        return default


def _env_bool(name: str, default: bool) -> bool:
    raw = os.getenv(name)
    if raw is None:
        return default
    return raw.strip().lower() in {"1", "true", "yes", "on"}


@dataclass(slots=True)
class AppSettings:
    """Runtime settings loaded from environment variables.

    The default data layout intentionally matches the earlier single-file
    backend: ``uploads`` and ``outputs`` remain beside the backend directory.
    """

    backend_root: Path = field(
        default_factory=lambda: Path(__file__).resolve().parent.parent
    )
    app_name: str = "AYNX Video Editing AI API"
    app_version: str = "3.1.0"
    host: str = field(default_factory=lambda: os.getenv("EDITOR_HOST", "127.0.0.1"))
    port: int = field(default_factory=lambda: _env_int("EDITOR_PORT", 8000))
    log_level: str = field(
        default_factory=lambda: os.getenv("EDITOR_LOG_LEVEL", "INFO").upper()
    )
    whisper_model: str = field(
        default_factory=lambda: os.getenv("WHISPER_MODEL", "base.en")
    )
    whisper_device: str = field(
        default_factory=lambda: os.getenv("WHISPER_DEVICE", "cpu")
    )
    whisper_compute_type: str = field(
        default_factory=lambda: os.getenv("WHISPER_COMPUTE_TYPE", "int8")
    )
    whisper_beam_size: int = field(
        default_factory=lambda: _env_int("WHISPER_BEAM_SIZE", 5)
    )
    max_video_bytes: int = field(
        default_factory=lambda: _env_int(
            "MAX_VIDEO_BYTES", 4 * 1024 * 1024 * 1024
        )
    )
    max_audio_bytes: int = field(
        default_factory=lambda: _env_int(
            "MAX_AUDIO_BYTES", 1024 * 1024 * 1024
        )
    )
    upload_chunk_bytes: int = field(
        default_factory=lambda: _env_int("UPLOAD_CHUNK_BYTES", 1024 * 1024)
    )
    ffmpeg_timeout_seconds: float = field(
        default_factory=lambda: _env_float("FFMPEG_TIMEOUT_SECONDS", 7200.0)
    )
    gemini_api_key: str = field(
        default_factory=lambda: os.getenv("GEMINI_API_KEY", "")
    )
    gemini_model: str = field(
        default_factory=lambda: os.getenv("GEMINI_MODEL", "gemini-flash-latest")
    )
    gemini_tts_model: str = field(
        default_factory=lambda: os.getenv(
            "GEMINI_TTS_MODEL", "gemini-2.5-flash-preview-tts"
        )
    )
    assistant_frame_count: int = field(
        default_factory=lambda: _env_int("ASSISTANT_FRAME_COUNT", 4)
    )
    reference_frame_count: int = field(
        default_factory=lambda: _env_int("REFERENCE_FRAME_COUNT", 8)
    )
    keep_failed_jobs: bool = field(
        default_factory=lambda: _env_bool("KEEP_FAILED_JOBS", False)
    )
    keep_completed_jobs: bool = field(
        default_factory=lambda: _env_bool("KEEP_COMPLETED_JOBS", False)
    )
    cors_origins: tuple[str, ...] = (
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    )
    frontend_url: str = field(
        default_factory=lambda: os.getenv("FRONTEND_URL", "http://localhost:5173")
    )
    session_secret: str = field(
        default_factory=lambda: os.getenv("SESSION_SECRET")
        or secrets.token_urlsafe(32)
    )
    github_client_id: str = field(
        default_factory=lambda: os.getenv("GITHUB_CLIENT_ID", "")
    )
    github_client_secret: str = field(
        default_factory=lambda: os.getenv("GITHUB_CLIENT_SECRET", "")
    )
    google_client_id: str = field(
        default_factory=lambda: os.getenv("GOOGLE_CLIENT_ID", "")
    )
    google_client_secret: str = field(
        default_factory=lambda: os.getenv("GOOGLE_CLIENT_SECRET", "")
    )
    microsoft_client_id: str = field(
        default_factory=lambda: os.getenv("MICROSOFT_CLIENT_ID", "")
    )
    microsoft_client_secret: str = field(
        default_factory=lambda: os.getenv("MICROSOFT_CLIENT_SECRET", "")
    )
    microsoft_tenant: str = field(
        default_factory=lambda: os.getenv("MICROSOFT_TENANT", "common")
    )
    apple_client_id: str = field(
        default_factory=lambda: os.getenv("APPLE_CLIENT_ID", "")
    )
    apple_team_id: str = field(
        default_factory=lambda: os.getenv("APPLE_TEAM_ID", "")
    )
    apple_key_id: str = field(
        default_factory=lambda: os.getenv("APPLE_KEY_ID", "")
    )
    apple_private_key: str = field(
        default_factory=lambda: os.getenv("APPLE_PRIVATE_KEY", "")
    )

    @property
    def project_root(self) -> Path:
        return self.backend_root.parent

    @property
    def data_root(self) -> Path:
        custom = os.getenv("EDITOR_DATA_DIR")
        return Path(custom).resolve() if custom else self.backend_root / "data"

    @property
    def auth_db_path(self) -> Path:
        return self.data_root / "app.db"

    @property
    def uploads_root(self) -> Path:
        custom = os.getenv("EDITOR_UPLOADS_DIR")
        return Path(custom).resolve() if custom else self.project_root / "uploads"

    @property
    def outputs_root(self) -> Path:
        custom = os.getenv("EDITOR_OUTPUTS_DIR")
        return Path(custom).resolve() if custom else self.project_root / "outputs"

    @property
    def jobs_root(self) -> Path:
        return self.outputs_root / "jobs"

    @property
    def reference_root(self) -> Path:
        custom = os.getenv("EDITOR_REFERENCE_DIR")
        return Path(custom).resolve() if custom else self.uploads_root / "reference"

    def ensure_directories(self) -> None:
        self.uploads_root.mkdir(parents=True, exist_ok=True)
        self.outputs_root.mkdir(parents=True, exist_ok=True)
        self.jobs_root.mkdir(parents=True, exist_ok=True)
        self.data_root.mkdir(parents=True, exist_ok=True)
        self.reference_root.mkdir(parents=True, exist_ok=True)


settings = AppSettings()
