"""Strongly typed editing option identifiers."""

from __future__ import annotations

from enum import Enum


class StringEnum(str, Enum):
    """String enum with a user-friendly string representation."""

    def __str__(self) -> str:
        return self.value


class VideoMode(StringEnum):
    SHORT = "short"
    LONG = "long"
    SQUARE = "square"


class CaptionPosition(StringEnum):
    TOP = "top"
    CENTER = "center"
    BOTTOM = "bottom"


class TextCase(StringEnum):
    UPPER = "upper"
    TITLE = "title"
    LOWER = "lower"


class CutIntensity(StringEnum):
    OFF = "off"
    GENTLE = "gentle"
    BALANCED = "balanced"
    AGGRESSIVE = "aggressive"


class ZoomIntensity(StringEnum):
    OFF = "off"
    GENTLE = "gentle"
    BALANCED = "balanced"
    AGGRESSIVE = "aggressive"


class OutputQuality(StringEnum):
    QUICK = "quick"
    STANDARD = "standard"
    HIGH = "high"

