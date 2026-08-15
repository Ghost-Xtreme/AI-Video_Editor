"""Dataclasses representing transcripts, timelines, and edit settings."""

from __future__ import annotations

from dataclasses import asdict, dataclass, field
from pathlib import Path
from typing import Any

from .enums import (
    CaptionPosition,
    CutIntensity,
    OutputQuality,
    TextCase,
    VideoMode,
    ZoomIntensity,
)


@dataclass(slots=True, frozen=True)
class WordTiming:
    word: str
    start: float
    end: float
    confidence: float | None = None

    @property
    def duration(self) -> float:
        return max(0.0, self.end - self.start)

    def to_dict(self) -> dict[str, Any]:
        value = asdict(self)
        if value["confidence"] is None:
            value.pop("confidence")
        return value


@dataclass(slots=True, frozen=True)
class TranscriptSegment:
    start: float
    end: float
    text: str
    words: tuple[WordTiming, ...] = ()

    @property
    def duration(self) -> float:
        return max(0.0, self.end - self.start)

    def to_dict(self) -> dict[str, Any]:
        return {
            "start": self.start,
            "end": self.end,
            "text": self.text,
            "words": [word.to_dict() for word in self.words],
        }


@dataclass(slots=True, frozen=True)
class Transcript:
    language: str
    language_probability: float
    text: str
    segments: tuple[TranscriptSegment, ...] = ()

    @property
    def words(self) -> tuple[WordTiming, ...]:
        return tuple(word for segment in self.segments for word in segment.words)

    @property
    def duration(self) -> float:
        words = self.words
        if words:
            return words[-1].end
        if self.segments:
            return self.segments[-1].end
        return 0.0

    def to_dict(self) -> dict[str, Any]:
        return {
            "language": self.language,
            "language_probability": self.language_probability,
            "text": self.text,
            "segments": [segment.to_dict() for segment in self.segments],
        }


@dataclass(slots=True, frozen=True)
class MediaInfo:
    path: Path
    duration: float
    width: int | None = None
    height: int | None = None
    fps: float | None = None
    video_codec: str | None = None
    audio_codec: str | None = None
    has_video: bool = False
    has_audio: bool = False
    size_bytes: int = 0

    @property
    def aspect_ratio(self) -> float | None:
        if not self.width or not self.height:
            return None
        return self.width / self.height

    def to_public_dict(self) -> dict[str, Any]:
        return {
            "duration": self.duration,
            "width": self.width,
            "height": self.height,
            "fps": self.fps,
            "video_codec": self.video_codec,
            "audio_codec": self.audio_codec,
            "has_video": self.has_video,
            "has_audio": self.has_audio,
            "size_bytes": self.size_bytes,
        }


@dataclass(slots=True, frozen=True)
class SpeechInterval:
    start: float
    end: float

    @property
    def duration(self) -> float:
        return max(0.0, self.end - self.start)


@dataclass(slots=True, frozen=True)
class ZoomEvent:
    start: float
    duration: float
    scale: float

    @property
    def end(self) -> float:
        return self.start + self.duration


@dataclass(slots=True, frozen=True)
class TimelineOverlay:
    """A user-supplied image or silent video placed on the output timeline."""

    path: Path
    kind: str
    start: float
    duration: float
    position: str = "center"
    width_percent: float = 45.0
    opacity: float = 1.0
    instruction: str = ""
    asset_index: int = 0

    @property
    def end(self) -> float:
        return self.start + self.duration


@dataclass(slots=True)
class CaptionSettings:
    enabled: bool = True
    color: str = "yellow"
    font_size: int = 76
    position: CaptionPosition = CaptionPosition.CENTER
    words_per_group: int = 4
    text_case: TextCase = TextCase.UPPER
    font_name: str = "Arial"
    outline: int = 5
    shadow: int = 1
    highlight_scale: int = 115
    animation_ms: int = 120


@dataclass(slots=True)
class CutSettings:
    enabled: bool = False
    intensity: CutIntensity = CutIntensity.OFF
    silence_threshold: float = 0.65
    padding: float = 0.12
    minimum_clip: float = 0.12
    merge_gap: float = 0.03


@dataclass(slots=True)
class ZoomSettings:
    enabled: bool = False
    intensity: ZoomIntensity = ZoomIntensity.OFF
    scale: float = 1.10
    duration: float = 0.38
    interval: float = 3.5
    initial_delay: float = 0.8


@dataclass(slots=True)
class CanvasSettings:
    width: int = 1080
    height: int = 1920
    blur_background: bool = True
    background_color: str = "black"
    blur_strength: int = 20
    blur_power: int = 10
    fps: int = 30


@dataclass(slots=True)
class OutputSettings:
    quality: OutputQuality = OutputQuality.STANDARD
    encoder_preset: str = "veryfast"
    crf: int = 23
    audio_bitrate: str = "192k"
    duration_limit: float | None = None
    video_codec: str = "libx264"
    audio_codec: str = "aac"
    pixel_format: str = "yuv420p"


@dataclass(slots=True)
class EditSettings:
    mode: VideoMode
    captions: CaptionSettings = field(default_factory=CaptionSettings)
    cuts: CutSettings = field(default_factory=CutSettings)
    zooms: ZoomSettings = field(default_factory=ZoomSettings)
    canvas: CanvasSettings = field(default_factory=CanvasSettings)
    output: OutputSettings = field(default_factory=OutputSettings)
    raw_command: str = ""
    matched_rules: list[str] = field(default_factory=list)

    @property
    def needs_transcript(self) -> bool:
        return self.captions.enabled or self.cuts.enabled or self.zooms.enabled

    def to_public_dict(self) -> dict[str, Any]:
        return {
            "mode": self.mode.value,
            "captions": {
                **asdict(self.captions),
                "position": self.captions.position.value,
                "text_case": self.captions.text_case.value,
            },
            "cuts": {
                **asdict(self.cuts),
                "intensity": self.cuts.intensity.value,
            },
            "zooms": {
                **asdict(self.zooms),
                "intensity": self.zooms.intensity.value,
            },
            "canvas": asdict(self.canvas),
            "output": {
                **asdict(self.output),
                "quality": self.output.quality.value,
            },
            "matched_rules": list(self.matched_rules),
        }
