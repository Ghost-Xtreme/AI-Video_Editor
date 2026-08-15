"""Defaults and supported option metadata for each editing mode."""

from __future__ import annotations

from copy import deepcopy

from app.domain import (
    CaptionPosition,
    CaptionSettings,
    CanvasSettings,
    CutIntensity,
    CutSettings,
    EditSettings,
    OutputQuality,
    OutputSettings,
    TextCase,
    VideoMode,
    ZoomIntensity,
    ZoomSettings,
)


ASS_COLORS: dict[str, str] = {
    # ASS stores colors as BBGGRR.
    "yellow": "&H0000D7FF&",
    "green": "&H0066FF00&",
    "blue": "&H00F6823B&",
    "red": "&H00303BFF&",
    "pink": "&H00D84FFF&",
    "orange": "&H00008CFF&",
    "purple": "&H00E22B8A&",
    "white": "&H00FFFFFF&",
}


QUALITY_PROFILES: dict[OutputQuality, tuple[str, int]] = {
    OutputQuality.QUICK: ("ultrafast", 26),
    OutputQuality.STANDARD: ("veryfast", 23),
    OutputQuality.HIGH: ("medium", 20),
}


CUT_PROFILES: dict[CutIntensity, tuple[float, float]] = {
    CutIntensity.OFF: (0.65, 0.12),
    CutIntensity.GENTLE: (1.05, 0.18),
    CutIntensity.BALANCED: (0.65, 0.12),
    CutIntensity.AGGRESSIVE: (0.42, 0.07),
}


ZOOM_PROFILES: dict[ZoomIntensity, tuple[float, float, float]] = {
    # scale, duration, interval
    ZoomIntensity.OFF: (1.00, 0.00, 9999.0),
    ZoomIntensity.GENTLE: (1.06, 0.32, 6.0),
    ZoomIntensity.BALANCED: (1.10, 0.38, 3.5),
    ZoomIntensity.AGGRESSIVE: (1.16, 0.45, 2.5),
}


def short_profile() -> EditSettings:
    return EditSettings(
        mode=VideoMode.SHORT,
        captions=CaptionSettings(
            enabled=True,
            color="yellow",
            font_size=94,
            position=CaptionPosition.CENTER,
            words_per_group=3,
            text_case=TextCase.UPPER,
        ),
        cuts=CutSettings(
            enabled=True,
            intensity=CutIntensity.BALANCED,
            silence_threshold=0.65,
            padding=0.12,
        ),
        zooms=ZoomSettings(
            enabled=True,
            intensity=ZoomIntensity.BALANCED,
            scale=1.10,
            duration=0.38,
            interval=3.5,
        ),
        canvas=CanvasSettings(
            width=1080,
            height=1920,
            blur_background=True,
        ),
        output=OutputSettings(
            quality=OutputQuality.STANDARD,
            encoder_preset="veryfast",
            crf=23,
        ),
    )


def long_profile() -> EditSettings:
    return EditSettings(
        mode=VideoMode.LONG,
        captions=CaptionSettings(
            enabled=True,
            color="white",
            font_size=58,
            position=CaptionPosition.BOTTOM,
            words_per_group=5,
            text_case=TextCase.TITLE,
            outline=3,
        ),
        cuts=CutSettings(
            enabled=True,
            intensity=CutIntensity.GENTLE,
            silence_threshold=1.05,
            padding=0.18,
        ),
        zooms=ZoomSettings(
            enabled=False,
            intensity=ZoomIntensity.OFF,
            scale=1.06,
            duration=0.32,
            interval=6.0,
        ),
        canvas=CanvasSettings(
            width=1920,
            height=1080,
            blur_background=False,
        ),
        output=OutputSettings(
            quality=OutputQuality.STANDARD,
            encoder_preset="veryfast",
            crf=23,
            duration_limit=None,
        ),
    )


def square_profile() -> EditSettings:
    profile = short_profile()
    profile.mode = VideoMode.SQUARE
    profile.canvas.width = 1080
    profile.canvas.height = 1080
    profile.captions.font_size = 76
    return profile


def profile_for_mode(mode: VideoMode) -> EditSettings:
    factories = {
        VideoMode.SHORT: short_profile,
        VideoMode.LONG: long_profile,
        VideoMode.SQUARE: square_profile,
    }
    return deepcopy(factories[mode]())


def apply_cut_profile(settings: EditSettings, intensity: CutIntensity) -> None:
    threshold, padding = CUT_PROFILES[intensity]
    settings.cuts.intensity = intensity
    settings.cuts.enabled = intensity is not CutIntensity.OFF
    settings.cuts.silence_threshold = threshold
    settings.cuts.padding = padding


def apply_zoom_profile(settings: EditSettings, intensity: ZoomIntensity) -> None:
    scale, duration, interval = ZOOM_PROFILES[intensity]
    settings.zooms.intensity = intensity
    settings.zooms.enabled = intensity is not ZoomIntensity.OFF
    settings.zooms.scale = scale
    settings.zooms.duration = duration
    settings.zooms.interval = interval


def apply_quality_profile(
    settings: EditSettings,
    quality: OutputQuality,
) -> None:
    preset, crf = QUALITY_PROFILES[quality]
    settings.output.quality = quality
    settings.output.encoder_preset = preset
    settings.output.crf = crf


def capabilities() -> dict:
    return {
        "modes": {
            "short": {
                "ratio": "9:16",
                "width": 1080,
                "height": 1920,
                "pipeline": "high-retention vertical",
            },
            "long": {
                "ratio": "16:9",
                "width": 1920,
                "height": 1080,
                "pipeline": "continuity-preserving landscape",
            },
            "square": {
                "ratio": "1:1",
                "width": 1080,
                "height": 1080,
                "pipeline": "social square",
            },
        },
        "caption_colors": list(ASS_COLORS),
        "caption_positions": [item.value for item in CaptionPosition],
        "text_cases": [item.value for item in TextCase],
        "words_per_caption": {"minimum": 2, "maximum": 6},
        "cut_intensities": [item.value for item in CutIntensity],
        "zoom_intensities": [item.value for item in ZoomIntensity],
        "output_qualities": [item.value for item in OutputQuality],
        "duration_seconds": {"minimum": 1, "maximum": 3600},
    }

