"""External binary discovery and version reporting."""

from __future__ import annotations

from functools import lru_cache
import shutil
import subprocess

from app.core.errors import DependencyError


REQUIRED_BINARIES = ("ffmpeg", "ffprobe")


def binary_path(name: str) -> str | None:
    return shutil.which(name)


def missing_binaries() -> list[str]:
    return [name for name in REQUIRED_BINARIES if binary_path(name) is None]


def verify_media_binaries() -> None:
    missing = missing_binaries()
    if missing:
        raise DependencyError(
            "Required video programs are missing.",
            details={"missing": missing},
        )


@lru_cache(maxsize=4)
def binary_version(name: str) -> str | None:
    executable = binary_path(name)
    if not executable:
        return None
    try:
        result = subprocess.run(
            [executable, "-version"],
            check=True,
            capture_output=True,
            text=True,
            timeout=10,
        )
    except (OSError, subprocess.SubprocessError):
        return None
    first_line = (result.stdout or result.stderr).splitlines()
    return first_line[0] if first_line else None


def dependency_report() -> dict:
    return {
        "ffmpeg": {
            "available": binary_path("ffmpeg") is not None,
            "path": binary_path("ffmpeg"),
            "version": binary_version("ffmpeg"),
        },
        "ffprobe": {
            "available": binary_path("ffprobe") is not None,
            "path": binary_path("ffprobe"),
            "version": binary_version("ffprobe"),
        },
    }

