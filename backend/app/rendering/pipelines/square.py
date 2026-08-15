"""Square social-video pipeline retained for command compatibility."""

from __future__ import annotations

from app.domain import VideoMode
from app.rendering.context import RenderContext
from app.rendering.pipelines.base import BaseVideoPipeline


class SquareVideoPipeline(BaseVideoPipeline):
    mode = VideoMode.SQUARE

    def prepare_mode(self, context: RenderContext) -> None:
        context.settings.mode = VideoMode.SQUARE
        context.settings.canvas.width = 1080
        context.settings.canvas.height = 1080
        context.settings.canvas.fps = 30
        context.diagnostics["pipeline"] = "square_social"
        context.diagnostics["target_ratio"] = "1:1"

