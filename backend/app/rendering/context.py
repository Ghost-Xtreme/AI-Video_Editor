"""Mutable context passed through the render pipeline."""

from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

from app.domain import (
    EditSettings,
    MediaInfo,
    SpeechInterval,
    TimelineOverlay,
    Transcript,
    ZoomEvent,
)
from app.services.storage import JobWorkspace


@dataclass(slots=True)
class RenderContext:
    workspace: JobWorkspace
    settings: EditSettings
    source_video: Path
    source_voiceover: Path
    video_info: MediaInfo
    voiceover_info: MediaInfo
    active_video: Path
    active_audio: Path
    transcript: Transcript | None = None
    intervals: list[SpeechInterval] = field(default_factory=list)
    zoom_events: list[ZoomEvent] = field(default_factory=list)
    overlays: list[TimelineOverlay] = field(default_factory=list)
    input_is_preformatted: bool = False
    captions_path: Path | None = None
    final_duration: float | None = None
    diagnostics: dict[str, Any] = field(default_factory=dict)
