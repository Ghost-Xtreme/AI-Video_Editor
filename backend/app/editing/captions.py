"""Advanced SubStation Alpha caption generation."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

from app.domain import CaptionPosition, CaptionSettings, TextCase, WordTiming
from app.editing.profiles import ASS_COLORS


@dataclass(slots=True, frozen=True)
class CaptionGroup:
    words: tuple[WordTiming, ...]

    @property
    def start(self) -> float:
        return self.words[0].start

    @property
    def end(self) -> float:
        return self.words[-1].end


def format_ass_time(seconds: float) -> str:
    total_centiseconds = max(0, int(round(seconds * 100)))
    hours = total_centiseconds // 360000
    remaining = total_centiseconds % 360000
    minutes = remaining // 6000
    remaining %= 6000
    whole_seconds = remaining // 100
    centiseconds = remaining % 100
    return f"{hours}:{minutes:02d}:{whole_seconds:02d}.{centiseconds:02d}"


def apply_text_case(text: str, text_case: TextCase) -> str:
    if text_case is TextCase.LOWER:
        return text.lower()
    if text_case is TextCase.TITLE:
        return text.title()
    return text.upper()


def escape_ass_text(text: str) -> str:
    """Prevent transcript text from being interpreted as ASS override tags."""

    return (
        str(text)
        .replace("\\", "/")
        .replace("{", "(")
        .replace("}", ")")
        .replace("\n", " ")
        .replace("\r", " ")
    )


def group_words(
    words: tuple[WordTiming, ...] | list[WordTiming],
    maximum_words: int,
) -> list[CaptionGroup]:
    groups: list[CaptionGroup] = []
    current: list[WordTiming] = []

    for word in words:
        current.append(word)
        punctuation_boundary = word.word.rstrip().endswith((".", "!", "?", ","))
        if len(current) >= maximum_words or punctuation_boundary:
            groups.append(CaptionGroup(words=tuple(current)))
            current = []

    if current:
        groups.append(CaptionGroup(words=tuple(current)))
    return groups


class AssCaptionBuilder:
    """Create word-highlighted ASS captions without leaking formatting braces."""

    def build(
        self,
        words: tuple[WordTiming, ...] | list[WordTiming],
        destination: Path,
        settings: CaptionSettings,
        width: int,
        height: int,
    ) -> Path:
        header = self._header(settings, width, height)
        groups = group_words(words, settings.words_per_group)
        lines: list[str] = []

        for group in groups:
            lines.extend(self._group_lines(group, settings))

        destination.parent.mkdir(parents=True, exist_ok=True)
        destination.write_text(
            header + "\n".join(lines) + ("\n" if lines else ""),
            encoding="utf-8",
        )
        return destination

    @staticmethod
    def _position(settings: CaptionSettings, height: int) -> tuple[int, int]:
        if settings.position is CaptionPosition.TOP:
            return 8, max(80, int(height * 0.12))
        if settings.position is CaptionPosition.BOTTOM:
            return 2, max(100, int(height * 0.12))
        return 5, 0

    def _header(
        self,
        settings: CaptionSettings,
        width: int,
        height: int,
    ) -> str:
        alignment, margin_v = self._position(settings, height)
        return f"""[Script Info]
Title: AYNX Video Editing AI Captions
ScriptType: v4.00+
PlayResX: {width}
PlayResY: {height}
WrapStyle: 2
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.709

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Caption,{settings.font_name},{settings.font_size},&H00FFFFFF,&H00FFFFFF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,{settings.outline},{settings.shadow},{alignment},80,80,{margin_v},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""

    def _group_lines(
        self,
        group: CaptionGroup,
        settings: CaptionSettings,
    ) -> list[str]:
        active_color = ASS_COLORS.get(
            settings.color,
            ASS_COLORS["yellow"],
        )
        result: list[str] = []

        for active_index, active_word in enumerate(group.words):
            start = active_word.start
            if active_index + 1 < len(group.words):
                end = max(group.words[active_index + 1].start, start + 0.08)
            else:
                end = max(active_word.end, start + 0.25)

            display: list[str] = []
            for index, word in enumerate(group.words):
                clean = apply_text_case(
                    escape_ass_text(word.word),
                    settings.text_case,
                )
                if index == active_index:
                    # Exactly one closing brace ends the override block. The
                    # previous backend's doubled brace caused a visible "}".
                    clean = (
                        rf"{{\c{active_color}"
                        rf"\fscx{settings.highlight_scale}"
                        rf"\fscy{settings.highlight_scale}"
                        rf"\t(0,{settings.animation_ms},\fscx100\fscy100)}}"
                        + clean
                        + r"{\rCaption}"
                    )
                display.append(clean)

            result.append(
                "Dialogue: 0,"
                f"{format_ass_time(start)},"
                f"{format_ass_time(end)},"
                "Caption,,0,0,0,,"
                + " ".join(display)
            )

        return result

