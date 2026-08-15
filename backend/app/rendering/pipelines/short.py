"""High-retention vertical Short pipeline."""

from __future__ import annotations

from app.domain import VideoMode
from app.rendering.context import RenderContext
from app.rendering.pipelines.base import BaseVideoPipeline


class ShortVideoPipeline(BaseVideoPipeline):
    mode = VideoMode.SHORT

    def prepare_mode(self, context: RenderContext) -> None:
        context.settings.mode = VideoMode.SHORT
        context.settings.canvas.width = 1080
        context.settings.canvas.height = 1920
        context.settings.canvas.fps = 30
        # A user-provided limit remains authoritative. Short mode itself does
        # not silently truncate a longer narration.
        context.diagnostics["pipeline"] = "short_vertical"
        context.diagnostics["target_ratio"] = "9:16"

