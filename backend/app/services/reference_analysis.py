"""Reference-video style analysis.

Produces a ReferenceProfile combining two kinds of fields, clearly labelled:

- MEASURED: computed deterministically from ffprobe metadata and ffmpeg's
  scene-change filter. These are real numbers, not guesses.
- ESTIMATED: Gemini's best read of a handful of sampled frames (captions,
  color impression, zoom/transition frequency). These are the model's
  visual impression, not a precise measurement, and are labelled as such.

Fields that can't honestly be determined from sparse sampled frames without
audio-domain analysis (exact fonts, sound-effect timing, music energy,
precise camera-movement classification, etc.) are simply omitted rather than
guessed.
"""

from __future__ import annotations

import re
from dataclasses import asdict, dataclass, field
from pathlib import Path

from google import genai
from google.genai import errors as genai_errors
from google.genai import types

from app.config import AppSettings
from app.core.errors import AIAssistantError, AIAssistantNotConfiguredError
from app.services.frame_sampling import extract_frames
from app.services.media_probe import MediaProbeService
from app.services.process import run_process

SCENE_THRESHOLD = 0.35
CAPTION_COLOR_NAMES = ["yellow", "white", "green", "blue", "red", "pink", "orange", "purple"]

FAST_SHOT_SECONDS = 1.6
MEDIUM_SHOT_SECONDS = 3.2

ANALYSIS_TOOL_NAME = "report_reference_style"

ANALYSIS_TOOL_SCHEMA = {
    "type": "object",
    "properties": {
        "summary": {
            "type": "string",
            "description": "One short sentence describing the overall editing style, e.g. 'Fast-paced vertical ad with bold captions'.",
        },
        "captions_present": {"type": "boolean"},
        "captions_position": {
            "type": "string",
            "enum": ["top", "center", "bottom", "unclear"],
        },
        "captions_size_impression": {
            "type": "string",
            "enum": ["small", "medium", "large", "unclear"],
        },
        "captions_color_guess": {
            "type": "string",
            "description": "Best-guess dominant caption color as a plain color word (e.g. 'yellow'), or empty string if not visible.",
        },
        "captions_bold": {"type": "boolean"},
        "contrast_impression": {"type": "string", "enum": ["low", "medium", "high"]},
        "saturation_impression": {"type": "string", "enum": ["low", "medium", "high"]},
        "brightness_impression": {"type": "string", "enum": ["dark", "balanced", "bright"]},
        "punch_zoom_impression": {
            "type": "string",
            "enum": ["none", "occasional", "frequent"],
        },
        "transitions_impression": {
            "type": "string",
            "enum": ["hard-cuts-only", "some-transitions"],
        },
        "broll_or_overlays_present": {"type": "boolean"},
        "hook_impression": {
            "type": "string",
            "description": "One short sentence describing what happens in the first couple of seconds.",
        },
    },
    "required": ["summary"],
    "additionalProperties": False,
}

ANALYSIS_SYSTEM_PROMPT = """You are analyzing sampled frames from a reference \
video to describe its EDITING STYLE for another creator to draw inspiration \
from - not to describe its subject matter or content in detail.

Only report what you can actually see in the frames. If something isn't \
visible or you're not confident, use "unclear" or leave text fields empty - \
do not guess to fill every field. Call report_reference_style once with your \
findings."""


@dataclass(slots=True)
class MeasuredStats:
    duration: float
    width: int | None
    height: int | None
    fps: float | None
    aspect_ratio: str
    has_audio: bool
    shot_count: int
    average_shot_seconds: float
    pacing: str  # fast | medium | slow


@dataclass(slots=True)
class EstimatedStyle:
    summary: str = ""
    captions_present: bool | None = None
    captions_position: str | None = None
    captions_size_impression: str | None = None
    captions_color: str | None = None
    captions_bold: bool | None = None
    contrast: str | None = None
    saturation: str | None = None
    brightness: str | None = None
    punch_zoom_impression: str | None = None
    transitions_impression: str | None = None
    broll_or_overlays_present: bool | None = None
    hook_impression: str | None = None


@dataclass(slots=True)
class ReferenceProfile:
    measured: MeasuredStats
    estimated: EstimatedStyle

    def to_dict(self) -> dict:
        return {"measured": asdict(self.measured), "estimated": asdict(self.estimated)}


def _aspect_ratio(width: int | None, height: int | None) -> str:
    if not width or not height:
        return "unknown"

    from math import gcd

    divisor = gcd(width, height) or 1
    w, h = width // divisor, height // divisor

    common = {(9, 16): "9:16", (16, 9): "16:9", (1, 1): "1:1", (4, 5): "4:5", (4, 3): "4:3"}
    return common.get((w, h), f"{w}:{h}")


def _pacing_label(average_shot_seconds: float) -> str:
    if average_shot_seconds <= FAST_SHOT_SECONDS:
        return "fast"
    if average_shot_seconds <= MEDIUM_SHOT_SECONDS:
        return "medium"
    return "slow"


def _normalize_color(raw: str | None) -> str | None:
    if not raw:
        return None
    lowered = raw.strip().lower()
    for name in CAPTION_COLOR_NAMES:
        if name in lowered:
            return name
    return None


class ReferenceAnalysisService:
    def __init__(self, config: AppSettings, probe: MediaProbeService):
        self._config = config
        self._probe = probe
        self._client: genai.Client | None = None

    @property
    def configured(self) -> bool:
        return bool(self._config.gemini_api_key)

    def _get_client(self) -> genai.Client:
        if not self._config.gemini_api_key:
            raise AIAssistantNotConfiguredError()
        if self._client is None:
            self._client = genai.Client(api_key=self._config.gemini_api_key)
        return self._client

    def detect_scene_cuts(self, video_path: Path) -> list[float]:
        result = run_process(
            [
                "ffmpeg",
                "-i",
                str(video_path),
                "-vf",
                f"select='gt(scene,{SCENE_THRESHOLD})',showinfo",
                "-f",
                "null",
                "-",
            ],
            failure_message="Could not analyze scene changes in the reference video.",
            timeout=min(self._config.ffmpeg_timeout_seconds, 120),
        )
        return [float(match) for match in re.findall(r"pts_time:([0-9.]+)", result.stderr)]

    def measure(self, video_path: Path) -> MeasuredStats:
        media = self._probe.require_video(video_path)
        cuts = self.detect_scene_cuts(video_path)
        shot_count = len(cuts) + 1
        average_shot = media.duration / shot_count if shot_count else media.duration

        return MeasuredStats(
            duration=round(media.duration, 2),
            width=media.width,
            height=media.height,
            fps=media.fps,
            aspect_ratio=_aspect_ratio(media.width, media.height),
            has_audio=media.has_audio,
            shot_count=shot_count,
            average_shot_seconds=round(average_shot, 2),
            pacing=_pacing_label(average_shot),
        )

    def estimate_style(self, video_path: Path) -> EstimatedStyle:
        client = self._get_client()
        frames = extract_frames(self._probe, video_path, self._config.reference_frame_count)

        if not frames:
            return EstimatedStyle()

        parts = [
            types.Part.from_bytes(data=frame, mime_type="image/jpeg") for frame in frames
        ]
        parts.append(types.Part.from_text(text="Describe this reference video's editing style."))

        tool = types.Tool(
            function_declarations=[
                types.FunctionDeclaration(
                    name=ANALYSIS_TOOL_NAME,
                    description="Report the observed editing style of the sampled frames.",
                    parameters_json_schema=ANALYSIS_TOOL_SCHEMA,
                )
            ]
        )

        try:
            response = client.models.generate_content(
                model=self._config.gemini_model,
                contents=[types.Content(role="user", parts=parts)],
                config=types.GenerateContentConfig(
                    system_instruction=ANALYSIS_SYSTEM_PROMPT,
                    tools=[tool],
                ),
            )
        except genai_errors.ClientError as error:
            if error.code in (401, 403):
                raise AIAssistantError(
                    "The GEMINI_API_KEY is invalid or unauthorized.",
                ) from error
            if error.code == 429:
                raise AIAssistantError(
                    "The AI is rate-limited right now. Try analyzing again in a moment.",
                ) from error
            raise AIAssistantError(
                f"Reference analysis failed: {error.message}",
            ) from error
        except genai_errors.ServerError as error:
            raise AIAssistantError(
                "Could not reach the Gemini API to analyze the reference video.",
            ) from error

        candidate = response.candidates[0] if response.candidates else None
        parts_out = candidate.content.parts if candidate and candidate.content else []

        args: dict = {}
        for part in parts_out or []:
            if part.function_call and part.function_call.name == ANALYSIS_TOOL_NAME:
                args = dict(part.function_call.args or {})
                break

        def clean(value: str | None) -> str | None:
            return value if value and value != "unclear" else None

        return EstimatedStyle(
            summary=args.get("summary", ""),
            captions_present=args.get("captions_present"),
            captions_position=clean(args.get("captions_position")),
            captions_size_impression=clean(args.get("captions_size_impression")),
            captions_color=_normalize_color(args.get("captions_color_guess")),
            captions_bold=args.get("captions_bold"),
            contrast=args.get("contrast_impression"),
            saturation=args.get("saturation_impression"),
            brightness=args.get("brightness_impression"),
            punch_zoom_impression=args.get("punch_zoom_impression"),
            transitions_impression=args.get("transitions_impression"),
            broll_or_overlays_present=args.get("broll_or_overlays_present"),
            hook_impression=args.get("hook_impression") or None,
        )

    def analyze(self, video_path: Path) -> ReferenceProfile:
        return ReferenceProfile(
            measured=self.measure(video_path),
            estimated=self.estimate_style(video_path),
        )


# ---------------------------------------------------------------------------
# Applying a profile: only pacing, captions and zooms map onto a real AYNX
# setting today (cuts.intensity, captions.*, motion.*). Transitions, color
# treatment and b-roll rhythm have no equivalent dial in the current render
# pipeline, so enabling those characteristics feeds the AI assistant's
# understanding of the reference but does not itself change a setting.
# ---------------------------------------------------------------------------

CHARACTERISTIC_LABELS = {
    "pacing": "Pacing",
    "captions": "Captions",
    "cuts": "Cuts",
    "zooms": "Zooms",
    "transitions": "Transitions",
    "color": "Color treatment",
    "broll": "B-roll rhythm",
}

DEFAULT_ENABLED_CHARACTERISTICS = {key: True for key in CHARACTERISTIC_LABELS}

_ZOOM_INTENSITY_BY_IMPRESSION = {
    "frequent": "aggressive",
    "occasional": "balanced",
    "none": "gentle",
}

_CUT_INTENSITY_BY_PACING = {
    "fast": "aggressive",
    "medium": "balanced",
    "slow": "gentle",
}


def build_settings_patch(
    profile: ReferenceProfile,
    influence: int,
    enabled: dict[str, bool],
) -> dict:
    influence = max(0, min(100, influence))
    measured = profile.measured
    estimated = profile.estimated
    patch: dict = {}

    wants_pacing = enabled.get("pacing", True) or enabled.get("cuts", True)
    wants_zooms = enabled.get("zooms", True)
    wants_captions = enabled.get("captions", True)

    if influence >= 25 and wants_pacing:
        patch["cuts"] = {
            "enabled": True,
            "intensity": _CUT_INTENSITY_BY_PACING[measured.pacing],
        }

    if influence >= 50 and wants_zooms and estimated.punch_zoom_impression:
        patch["motion"] = {
            "zoomsEnabled": estimated.punch_zoom_impression != "none",
            "zoomIntensity": _ZOOM_INTENSITY_BY_IMPRESSION.get(
                estimated.punch_zoom_impression, "balanced"
            ),
        }

    if influence >= 75 and wants_captions and estimated.captions_present:
        captions_patch: dict = {"enabled": True}
        if estimated.captions_position:
            captions_patch["position"] = estimated.captions_position
        if estimated.captions_size_impression:
            captions_patch["size"] = estimated.captions_size_impression
        patch["captions"] = captions_patch

    if influence >= 100 and wants_captions and estimated.captions_color:
        patch.setdefault("captions", {})["color"] = estimated.captions_color

    return patch


def build_reference_context(profile: ReferenceProfile) -> str:
    """A compact text block for the AI assistant's chat context."""
    m, e = profile.measured, profile.estimated
    lines = [
        "REFERENCE VIDEO ANALYSIS (editing style only, not the user's footage):",
        f"- Format: {m.aspect_ratio}, {m.duration}s, pacing: {m.pacing} "
        f"(~{m.average_shot_seconds}s per shot, {m.shot_count} shots)",
    ]
    if e.summary:
        lines.append(f"- Overall style: {e.summary}")
    if e.captions_present:
        details = ", ".join(
            filter(
                None,
                [
                    e.captions_position,
                    e.captions_size_impression,
                    e.captions_color,
                    "bold" if e.captions_bold else None,
                ],
            )
        )
        lines.append(f"- Captions: present ({details})" if details else "- Captions: present")
    if e.punch_zoom_impression:
        lines.append(f"- Punch zooms: {e.punch_zoom_impression}")
    if e.transitions_impression:
        lines.append(f"- Transitions: {e.transitions_impression}")
    if e.contrast or e.saturation or e.brightness:
        color_bits = ", ".join(filter(None, [e.contrast and f"{e.contrast} contrast", e.saturation and f"{e.saturation} saturation", e.brightness]))
        lines.append(f"- Color impression: {color_bits}")
    if e.broll_or_overlays_present:
        lines.append("- B-roll or overlay graphics appear to be used")
    if e.hook_impression:
        lines.append(f"- Hook (first seconds): {e.hook_impression}")
    return "\n".join(lines)
