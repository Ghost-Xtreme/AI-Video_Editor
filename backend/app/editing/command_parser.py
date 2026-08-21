"""Deterministic natural-language command parser.

The frontend composes a plain-English command. This parser turns that command
into typed settings. Explicit negative instructions are applied last, so
"maximum editing but no zooms" correctly keeps aggressive cuts while disabling
zooms.
"""

from __future__ import annotations

import re
from collections.abc import Callable, Iterable
from dataclasses import dataclass

from app.core.security import normalize_command
from app.domain import (
    CaptionPosition,
    CutIntensity,
    EditSettings,
    OutputQuality,
    TextCase,
    VideoMode,
    ZoomIntensity,
)
from app.editing.profiles import (
    ASS_COLORS,
    apply_cut_profile,
    apply_quality_profile,
    apply_zoom_profile,
    profile_for_mode,
)


def _contains(text: str, phrases: Iterable[str]) -> bool:
    return any(phrase in text for phrase in phrases)


def _contains_word(text: str, word: str) -> bool:
    return re.search(rf"\b{re.escape(word)}\b", text) is not None


@dataclass(slots=True, frozen=True)
class ParserRule:
    name: str
    applies: Callable[[str], bool]
    update: Callable[[EditSettings], None]


class CommandParser:
    """Parse the supported editing vocabulary into :class:`EditSettings`."""

    duration_pattern = re.compile(
        r"\b(\d{1,4}(?:\.\d+)?)\s*[- ]*"
        r"(seconds?|secs?|minutes?|mins?|hours?|hrs?)\b"
    )
    words_pattern = re.compile(
        r"\b([2-6])\s*(?:words?|word)(?:\s+per\s+caption)?\b"
    )

    mode_phrases = {
        VideoMode.LONG: (
            "long landscape video",
            "landscape horizontal",
            "landscape video",
            "horizontal video",
            "16:9",
            "16 by 9",
            "long-form",
            "long form",
        ),
        VideoMode.SQUARE: (
            "square video",
            "square format",
            "1:1",
            "1 by 1",
        ),
        VideoMode.SHORT: (
            "short vertical video",
            "vertical short",
            "vertical 9:16",
            "9:16",
            "9 by 16",
            "youtube short",
            "instagram reel",
            "tiktok",
        ),
    }

    def detect_mode(self, text: str) -> VideoMode:
        # Landscape comes first because a command may contain the generic word
        # "short" when describing a short preview of a long-form video.
        for mode in (VideoMode.LONG, VideoMode.SQUARE, VideoMode.SHORT):
            if _contains(text, self.mode_phrases[mode]):
                return mode
        return VideoMode.SHORT

    def parse(self, command: str) -> EditSettings:
        normalized = normalize_command(command)
        text = normalized.lower()
        mode = self.detect_mode(text)
        settings = profile_for_mode(mode)
        settings.raw_command = normalized

        self._parse_canvas(text, settings)
        self._parse_captions(text, settings)
        self._parse_cuts(text, settings)
        self._parse_zooms(text, settings)
        self._parse_quality(text, settings)
        self._parse_duration(text, settings)
        self._apply_explicit_disables(text, settings)
        self._validate(settings)
        return settings

    @staticmethod
    def _match(settings: EditSettings, rule: str) -> None:
        if rule not in settings.matched_rules:
            settings.matched_rules.append(rule)

    def _parse_canvas(self, text: str, settings: EditSettings) -> None:
        if settings.mode is VideoMode.LONG:
            settings.canvas.width = 1920
            settings.canvas.height = 1080
            self._match(settings, "mode:long")
        elif settings.mode is VideoMode.SQUARE:
            settings.canvas.width = 1080
            settings.canvas.height = 1080
            self._match(settings, "mode:square")
        else:
            settings.canvas.width = 1080
            settings.canvas.height = 1920
            self._match(settings, "mode:short")

        if _contains(
            text,
            (
                "keep a blurred background",
                "blurred background",
                "use blur",
                "with blur",
            ),
        ):
            settings.canvas.blur_background = True
            self._match(settings, "canvas:blur")

        if _contains(
            text,
            (
                "no blur",
                "without blur",
                "disable blur",
                "clean black background",
                "black background when padding",
            ),
        ):
            settings.canvas.blur_background = False
            self._match(settings, "canvas:no-blur")

    def _parse_captions(self, text: str, settings: EditSettings) -> None:
        for color_name in ASS_COLORS:
            if _contains_word(text, color_name):
                settings.captions.color = color_name
                self._match(settings, f"captions:color:{color_name}")
                break

        if _contains(
            text,
            (
                "large captions",
                "large caption",
                "big captions",
                "big caption",
                "huge captions",
                "bold captions",
            ),
        ):
            settings.captions.font_size = 94
            self._match(settings, "captions:size:large")
        elif _contains(text, ("medium captions", "medium caption")):
            settings.captions.font_size = 76
            self._match(settings, "captions:size:medium")
        elif _contains(
            text,
            ("small captions", "small caption", "tiny captions"),
        ):
            settings.captions.font_size = 58
            self._match(settings, "captions:size:small")

        if _contains(
            text,
            (
                "captions at top",
                "caption at top",
                "top captions",
                "top caption",
            ),
        ):
            settings.captions.position = CaptionPosition.TOP
            self._match(settings, "captions:position:top")
        elif _contains(
            text,
            (
                "captions at bottom",
                "caption at bottom",
                "bottom captions",
                "bottom caption",
            ),
        ):
            settings.captions.position = CaptionPosition.BOTTOM
            self._match(settings, "captions:position:bottom")
        elif _contains(
            text,
            (
                "captions at center",
                "caption at center",
                "center captions",
                "centered captions",
            ),
        ):
            settings.captions.position = CaptionPosition.CENTER
            self._match(settings, "captions:position:center")

        if _contains(text, ("lowercase", "lower case")):
            settings.captions.text_case = TextCase.LOWER
            self._match(settings, "captions:case:lower")
        elif _contains(
            text,
            ("title case", "capitalize captions", "capitalized captions"),
        ):
            settings.captions.text_case = TextCase.TITLE
            self._match(settings, "captions:case:title")
        elif _contains(text, ("uppercase", "upper case", "all caps")):
            settings.captions.text_case = TextCase.UPPER
            self._match(settings, "captions:case:upper")

        words_match = self.words_pattern.search(text)
        if words_match:
            settings.captions.words_per_group = int(words_match.group(1))
            self._match(
                settings,
                f"captions:words:{settings.captions.words_per_group}",
            )

        if _contains(
            text,
            (
                "add captions",
                "use captions",
                "animated captions",
                "highlighted captions",
            ),
        ):
            settings.captions.enabled = True
            self._match(settings, "captions:on")

    def _parse_cuts(self, text: str, settings: EditSettings) -> None:
        aggressive = _contains(
            text,
            (
                "aggressive tight jump cuts",
                "aggressive jump cuts",
                "aggressive cuts",
                "tight cuts",
                "remove all long pauses",
                "maximum editing",
                "max editing",
                "high energy",
            ),
        )
        balanced = _contains(
            text,
            (
                "remove pauses and add automatic jump cuts",
                "automatic jump cuts",
                "jump cuts",
                "remove pauses",
                "remove silence",
                "remove silences",
                "cut silence",
                "cut pauses",
                "fast-paced",
                "fast paced",
            ),
        )
        gentle = _contains(
            text,
            (
                "remove long pauses",
                "gentle silence cleanup",
                "gentle pause cleanup",
                "subtle cuts",
            ),
        )

        if aggressive:
            apply_cut_profile(settings, CutIntensity.AGGRESSIVE)
            self._match(settings, "cuts:aggressive")
        elif balanced:
            apply_cut_profile(settings, CutIntensity.BALANCED)
            self._match(settings, "cuts:balanced")
        elif gentle:
            apply_cut_profile(settings, CutIntensity.GENTLE)
            self._match(settings, "cuts:gentle")

    def _parse_zooms(self, text: str, settings: EditSettings) -> None:
        aggressive = _contains(
            text,
            (
                "aggressive strong punch zooms",
                "aggressive punch zooms",
                "aggressive zooms",
                "aggressive zoom",
                "strong punch zooms",
                "strong zooms",
                "maximum editing",
                "max editing",
                "high energy",
            ),
        )
        balanced = _contains(
            text,
            (
                "dynamic punch zooms",
                "dynamic punch zoom",
                "punch zooms",
                "punch zoom",
                "automatic zooms",
                "automatic zoom",
                "dynamic zooms",
                "dynamic zoom",
                "energetic editing",
                "energetic edit",
            ),
        )
        gentle = _contains(
            text,
            (
                "subtle dynamic zooms",
                "subtle zooms",
                "gentle zooms",
                "gentle movement",
                "controlled zooms",
            ),
        )

        if aggressive:
            apply_zoom_profile(settings, ZoomIntensity.AGGRESSIVE)
            self._match(settings, "zooms:aggressive")
        elif gentle:
            apply_zoom_profile(settings, ZoomIntensity.GENTLE)
            self._match(settings, "zooms:gentle")
        elif balanced:
            apply_zoom_profile(settings, ZoomIntensity.BALANCED)
            self._match(settings, "zooms:balanced")

    def _parse_quality(self, text: str, settings: EditSettings) -> None:
        if _contains(
            text,
            ("high quality", "best quality", "better quality"),
        ):
            apply_quality_profile(settings, OutputQuality.HIGH)
            self._match(settings, "quality:high")
        elif _contains(
            text,
            ("quick render", "fast render", "render quickly", "quick preview"),
        ):
            apply_quality_profile(settings, OutputQuality.QUICK)
            self._match(settings, "quality:quick")
        elif _contains(text, ("standard quality", "balanced quality")):
            apply_quality_profile(settings, OutputQuality.STANDARD)
            self._match(settings, "quality:standard")

    def _parse_duration(self, text: str, settings: EditSettings) -> None:
        keep_full = _contains(
            text,
            (
                "keep the full duration",
                "keep full duration",
                "full length",
                "do not limit duration",
                "no duration limit",
            ),
        )

        if keep_full:
            settings.output.duration_limit = None
            self._match(settings, "duration:full")
            return

        match = self.duration_pattern.search(text)
        if not match:
            return

        value = float(match.group(1))
        unit = match.group(2)
        if unit.startswith("min"):
            value *= 60
        elif unit.startswith("hour") or unit.startswith("hr"):
            value *= 3600

        settings.output.duration_limit = min(max(value, 1.0), 3600.0)
        self._match(settings, f"duration:{settings.output.duration_limit:g}")

    def _apply_explicit_disables(
        self,
        text: str,
        settings: EditSettings,
    ) -> None:
        if _contains(
            text,
            (
                "no captions",
                "without captions",
                "captions off",
                "disable captions",
                "remove captions",
                "do not add captions",
                "render without captions",
            ),
        ):
            settings.captions.enabled = False
            self._match(settings, "captions:off")

        if _contains(
            text,
            (
                "keep pauses",
                "keep silence",
                "no jump cuts",
                "no automatic jump cuts",
                "no cuts",
                "disable cuts",
                "do not add automatic jump cuts",
            ),
        ):
            apply_cut_profile(settings, CutIntensity.OFF)
            self._match(settings, "cuts:off")

        if _contains(
            text,
            (
                "no zoom",
                "no zooms",
                "without zoom",
                "disable zoom",
                "remove zoom",
                "do not add automatic zooms",
            ),
        ):
            apply_zoom_profile(settings, ZoomIntensity.OFF)
            self._match(settings, "zooms:off")

    @staticmethod
    def _validate(settings: EditSettings) -> None:
        settings.captions.words_per_group = min(
            6,
            max(2, settings.captions.words_per_group),
        )
        settings.captions.font_size = min(
            160,
            max(28, settings.captions.font_size),
        )
        settings.zooms.scale = min(1.35, max(1.0, settings.zooms.scale))
        settings.zooms.duration = min(2.0, max(0.1, settings.zooms.duration))
        settings.zooms.interval = min(30.0, max(0.8, settings.zooms.interval))
        settings.cuts.silence_threshold = min(
            4.0,
            max(0.15, settings.cuts.silence_threshold),
        )
        settings.cuts.padding = min(1.0, max(0.0, settings.cuts.padding))


_default_parser = CommandParser()


def parse_edit_command(command: str) -> EditSettings:
    return _default_parser.parse(command)

