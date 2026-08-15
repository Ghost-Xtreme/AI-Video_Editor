from __future__ import annotations

import unittest

from app.domain import VideoMode, ZoomEvent
from app.editing.profiles import profile_for_mode
from app.rendering.filter_graph import FilterGraphBuilder


class FilterGraphBuilderTests(unittest.TestCase):
    def setUp(self) -> None:
        self.builder = FilterGraphBuilder()

    def test_short_blurred_canvas(self) -> None:
        settings = profile_for_mode(VideoMode.SHORT)
        graph = self.builder.build(settings, [])
        self.assertIn("scale=1080:1920:force_original_aspect_ratio=increase", graph.expression)
        self.assertIn("crop=1080:1920", graph.expression)
        self.assertIn("boxblur=20:10", graph.expression)
        self.assertIn("overlay=(W-w)/2:(H-h)/2", graph.expression)
        self.assertIn("[final]", graph.expression)

    def test_long_black_canvas(self) -> None:
        settings = profile_for_mode(VideoMode.LONG)
        graph = self.builder.build(settings, [])
        self.assertIn("scale=1920:1080:force_original_aspect_ratio=decrease", graph.expression)
        self.assertIn("pad=1920:1080", graph.expression)
        self.assertIn("color=black", graph.expression)
        self.assertNotIn("boxblur", graph.expression)

    def test_square_canvas(self) -> None:
        settings = profile_for_mode(VideoMode.SQUARE)
        graph = self.builder.build(settings, [])
        self.assertIn("scale=1080:1080", graph.expression)

    def test_caption_filter_uses_relative_safe_name(self) -> None:
        settings = profile_for_mode(VideoMode.SHORT)
        graph = self.builder.build(settings, [], "captions.ass")
        self.assertIn("ass=filename='captions.ass'", graph.expression)

    def test_no_caption_filter_when_filename_missing(self) -> None:
        settings = profile_for_mode(VideoMode.SHORT)
        graph = self.builder.build(settings, [])
        self.assertNotIn("ass=", graph.expression)

    def test_no_caption_filter_when_captions_disabled(self) -> None:
        settings = profile_for_mode(VideoMode.SHORT)
        settings.captions.enabled = False
        graph = self.builder.build(settings, [], "captions.ass")
        self.assertNotIn("ass=", graph.expression)

    def test_single_zoom_event(self) -> None:
        settings = profile_for_mode(VideoMode.SHORT)
        event = ZoomEvent(start=1.0, duration=0.4, scale=1.1)
        graph = self.builder.build(settings, [event])
        self.assertIn("scale=1188:2112", graph.expression)
        self.assertIn("crop=1080:1920", graph.expression)
        self.assertIn("between(t,1.000,1.400)", graph.expression)

    def test_multiple_zoom_events_are_combined(self) -> None:
        settings = profile_for_mode(VideoMode.SHORT)
        events = [
            ZoomEvent(start=1.0, duration=0.4, scale=1.1),
            ZoomEvent(start=4.0, duration=0.4, scale=1.1),
        ]
        graph = self.builder.build(settings, events)
        self.assertIn(
            "between(t,1.000,1.400)+between(t,4.000,4.400)",
            graph.expression,
        )

    def test_zoom_is_omitted_when_disabled(self) -> None:
        settings = profile_for_mode(VideoMode.LONG)
        event = ZoomEvent(start=1.0, duration=0.4, scale=1.1)
        graph = self.builder.build(settings, [event])
        self.assertNotIn("[zoomsource]", graph.expression)

    def test_output_fps_and_pixel_format(self) -> None:
        settings = profile_for_mode(VideoMode.SHORT)
        settings.canvas.fps = 24
        settings.output.pixel_format = "yuv420p"
        graph = self.builder.build(settings, [])
        self.assertIn("fps=24,format=yuv420p[final]", graph.expression)


if __name__ == "__main__":
    unittest.main()

