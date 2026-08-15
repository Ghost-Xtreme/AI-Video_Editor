"""Continuity-preserving landscape long-video pipeline."""

from __future__ import annotations

from app.domain import VideoMode
from app.rendering.context import RenderContext
from app.rendering.pipelines.base import BaseVideoPipeline


class LongVideoPipeline(BaseVideoPipeline):
    mode = VideoMode.LONG

    def prepare_mode(self, context: RenderContext) -> None:
        context.settings.mode = VideoMode.LONG
        context.settings.canvas.width = 1920
        context.settings.canvas.height = 1080
        context.settings.canvas.fps = 30
        context.diagnostics["pipeline"] = "long_landscape"
        context.diagnostics["target_ratio"] = "16:9"

