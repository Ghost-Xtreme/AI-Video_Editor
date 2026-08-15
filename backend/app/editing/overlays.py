"""Validation and normalization for structured timeline media instructions."""

from __future__ import annotations

import json
import math
from pathlib import Path

from app.core.errors import ValidationError
from app.domain import TimelineOverlay
from app.services.storage import ALLOWED_IMAGE_EXTENSIONS


ALLOWED_POSITIONS = {
    "top-left",
    "top",
    "top-right",
    "left",
    "center",
    "right",
    "bottom-left",
    "bottom",
    "bottom-right",
    "fullscreen",
}


def _number(value, name: str, *, minimum: float, maximum: float) -> float:
    try:
        parsed = float(value)
    except (TypeError, ValueError) as error:
        raise ValidationError(f"Timeline asset {name} must be a number.") from error
    if not math.isfinite(parsed) or parsed < minimum or parsed > maximum:
        raise ValidationError(
            f"Timeline asset {name} must be between {minimum} and {maximum}."
        )
    return parsed


def parse_overlay_plan(
    raw_plan: str,
    asset_paths: list[Path],
) -> list[TimelineOverlay]:
    if not asset_paths:
        return []
    if len(asset_paths) > 20:
        raise ValidationError("A project can contain at most 20 timeline assets.")

    try:
        payload = json.loads(raw_plan or "[]")
    except json.JSONDecodeError as error:
        raise ValidationError("The timeline media plan is not valid JSON.") from error

    if not isinstance(payload, list):
        raise ValidationError("The timeline media plan must be a list.")
    if len(payload) != len(asset_paths):
        raise ValidationError(
            "Every uploaded timeline asset must have one matching timing entry."
        )

    overlays: list[TimelineOverlay] = []
    used_indices: set[int] = set()
    for entry in payload:
        if not isinstance(entry, dict):
            raise ValidationError("Each timeline media entry must be an object.")
        try:
            index = int(entry.get("asset_index"))
        except (TypeError, ValueError) as error:
            raise ValidationError("Timeline asset_index must be an integer.") from error
        if index < 0 or index >= len(asset_paths) or index in used_indices:
            raise ValidationError("Timeline asset indexes are invalid or duplicated.")
        used_indices.add(index)

        position = str(entry.get("position", "center")).strip().lower()
        if position not in ALLOWED_POSITIONS:
            raise ValidationError(f"Unsupported timeline position '{position}'.")

        instruction = str(entry.get("instruction", "")).strip()
        if len(instruction) > 500:
            raise ValidationError(
                "Each timeline asset instruction is limited to 500 characters."
            )

        path = asset_paths[index]
        kind = "image" if path.suffix.lower() in ALLOWED_IMAGE_EXTENSIONS else "video"
        overlays.append(
            TimelineOverlay(
                path=path,
                kind=kind,
                start=_number(
                    entry.get("start", 0), "start time", minimum=0, maximum=36000
                ),
                duration=_number(
                    entry.get("duration", 3), "duration", minimum=0.1, maximum=3600
                ),
                position=position,
                width_percent=_number(
                    entry.get("width_percent", 45),
                    "width",
                    minimum=5,
                    maximum=100,
                ),
                opacity=_number(
                    entry.get("opacity", 1),
                    "opacity",
                    minimum=0.05,
                    maximum=1,
                ),
                instruction=instruction,
                asset_index=index,
            )
        )

    return sorted(overlays, key=lambda item: (item.start, item.asset_index))
