"""FFprobe-backed media inspection."""

from __future__ import annotations

import json
import math
from pathlib import Path

from app.config import AppSettings
from app.core.errors import ProbeError
from app.domain import MediaInfo
from app.services.dependencies import verify_media_binaries
from app.services.process import run_process


def _safe_float(value, default: float = 0.0) -> float:
    try:
        number = float(value)
        return number if math.isfinite(number) else default
    except (TypeError, ValueError):
        return default


def _safe_int(value) -> int | None:
    try:
        return int(value)
    except (TypeError, ValueError):
        return None


def _parse_fps(value: str | None) -> float | None:
    if not value or value in {"0/0", "N/A"}:
        return None
    if "/" in value:
        numerator, denominator = value.split("/", 1)
        divisor = _safe_float(denominator)
        if divisor == 0:
            return None
        return round(_safe_float(numerator) / divisor, 3)
    parsed = _safe_float(value)
    return round(parsed, 3) if parsed else None


class MediaProbeService:
    def __init__(self, config: AppSettings):
        self.config = config

    def probe(self, path: Path) -> MediaInfo:
        verify_media_binaries()
        result = run_process(
            [
                "ffprobe",
                "-v",
                "error",
                "-show_format",
                "-show_streams",
                "-of",
                "json",
                str(path),
            ],
            timeout=min(self.config.ffmpeg_timeout_seconds, 60),
            failure_message="Could not inspect the uploaded media.",
        )

        try:
            payload = json.loads(result.stdout)
        except json.JSONDecodeError as error:
            raise ProbeError(
                "FFprobe returned invalid media information.",
                details={"error": str(error)},
            ) from error

        streams = payload.get("streams") or []
        format_data = payload.get("format") or {}
        video = next(
            (stream for stream in streams if stream.get("codec_type") == "video"),
            None,
        )
        audio = next(
            (stream for stream in streams if stream.get("codec_type") == "audio"),
            None,
        )

        duration = _safe_float(format_data.get("duration"))
        if duration <= 0:
            durations = [_safe_float(stream.get("duration")) for stream in streams]
            duration = max(durations, default=0.0)
        if duration <= 0:
            raise ProbeError("Could not read the uploaded media duration.")

        return MediaInfo(
            path=path,
            duration=duration,
            width=_safe_int(video.get("width")) if video else None,
            height=_safe_int(video.get("height")) if video else None,
            fps=_parse_fps(video.get("avg_frame_rate")) if video else None,
            video_codec=video.get("codec_name") if video else None,
            audio_codec=audio.get("codec_name") if audio else None,
            has_video=video is not None,
            has_audio=audio is not None,
            size_bytes=path.stat().st_size if path.exists() else 0,
        )

    def require_video(self, path: Path) -> MediaInfo:
        info = self.probe(path)
        if not info.has_video:
            raise ProbeError("The selected video file contains no video stream.")
        return info

    def require_audio(self, path: Path) -> MediaInfo:
        info = self.probe(path)
        if not info.has_audio:
            raise ProbeError("The selected voiceover contains no audio stream.")
        return info

