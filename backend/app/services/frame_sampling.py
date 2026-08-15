"""Shared evenly-spaced frame extraction for vision-based analysis."""

from __future__ import annotations

import tempfile
from pathlib import Path

from app.services.media_probe import MediaProbeService
from app.services.process import run_process


def extract_frames(probe: MediaProbeService, video_path: Path, count: int) -> list[bytes]:
    if count <= 0:
        return []

    media = probe.require_video(video_path)
    duration = max(media.duration, 0.1)
    margin = duration * 0.08
    span = max(duration - (2 * margin), 0.1)
    timestamps = [
        margin + span * (index / max(count - 1, 1))
        for index in range(count)
    ] if count > 1 else [duration / 2]

    frames: list[bytes] = []

    with tempfile.TemporaryDirectory(prefix="aynx-frames-") as tmp:
        tmp_dir = Path(tmp)

        for index, timestamp in enumerate(timestamps):
            frame_path = tmp_dir / f"frame-{index}.jpg"
            run_process(
                [
                    "ffmpeg",
                    "-y",
                    "-ss",
                    f"{timestamp:.3f}",
                    "-i",
                    str(video_path),
                    "-frames:v",
                    "1",
                    "-q:v",
                    "4",
                    str(frame_path),
                ],
                failure_message="Could not extract a preview frame.",
                timeout=30,
            )

            if frame_path.exists() and frame_path.stat().st_size > 0:
                frames.append(frame_path.read_bytes())

    return frames
