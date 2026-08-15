"""Filename and text sanitization helpers."""

from __future__ import annotations

from pathlib import Path
import re

from app.core.errors import ValidationError


SAFE_NAME_PATTERN = re.compile(r"[^A-Za-z0-9._-]+")


def safe_extension(filename: str | None) -> str:
    return Path(filename or "").suffix.lower()


def safe_stem(filename: str | None, fallback: str = "media") -> str:
    stem = Path(filename or fallback).stem
    cleaned = SAFE_NAME_PATTERN.sub("-", stem).strip("-._")
    return cleaned[:80] or fallback


def normalize_command(command: str, maximum_length: int = 5000) -> str:
    normalized = " ".join(str(command or "").strip().split())
    if len(normalized) > maximum_length:
        raise ValidationError(
            f"Editing instructions may not exceed {maximum_length} characters."
        )
    return normalized


def ensure_child_path(parent: Path, candidate: Path) -> Path:
    resolved_parent = parent.resolve()
    resolved_candidate = candidate.resolve()
    try:
        resolved_candidate.relative_to(resolved_parent)
    except ValueError as error:
        raise ValidationError("Unsafe filesystem path was rejected.") from error
    return resolved_candidate

