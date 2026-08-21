"""Safe subprocess execution with concise diagnostics."""

from __future__ import annotations

import subprocess
from collections.abc import Sequence
from dataclasses import dataclass
from pathlib import Path

from app.core.errors import RenderError


@dataclass(slots=True, frozen=True)
class ProcessResult:
    stdout: str
    stderr: str
    returncode: int


def tail_text(text: str | None, maximum: int = 6000) -> str:
    value = text or ""
    return value[-maximum:]


def run_process(
    command: Sequence[str],
    *,
    cwd: Path | None = None,
    timeout: float | None = None,
    failure_message: str = "External media command failed.",
) -> ProcessResult:
    try:
        completed = subprocess.run(
            list(command),
            check=True,
            capture_output=True,
            text=True,
            cwd=str(cwd) if cwd else None,
            timeout=timeout,
        )
    except subprocess.TimeoutExpired as error:
        raise RenderError(
            f"{failure_message} The process exceeded the time limit.",
            details={
                "timeout_seconds": timeout,
                "stderr": tail_text(
                    error.stderr.decode(errors="replace")
                    if isinstance(error.stderr, bytes)
                    else error.stderr
                ),
            },
        ) from error
    except subprocess.CalledProcessError as error:
        raise RenderError(
            failure_message,
            details={
                "returncode": error.returncode,
                "stderr": tail_text(error.stderr),
            },
        ) from error
    except OSError as error:
        raise RenderError(
            failure_message,
            details={"error": str(error)},
        ) from error

    return ProcessResult(
        stdout=completed.stdout,
        stderr=completed.stderr,
        returncode=completed.returncode,
    )

