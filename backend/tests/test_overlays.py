from __future__ import annotations

import json
from pathlib import Path
import unittest

from app.core.errors import ValidationError
from app.editing.overlays import parse_overlay_plan


class OverlayPlanTests(unittest.TestCase):
    def test_parses_image_and_video_assets(self) -> None:
        paths = [Path("picture.png"), Path("broll.mp4")]
        payload = json.dumps(
            [
                {
                    "asset_index": 0,
                    "start": 1.25,
                    "duration": 2.5,
                    "position": "top-right",
                    "width_percent": 35,
                    "opacity": 0.8,
                    "instruction": "Show with the first reveal.",
                },
                {
                    "asset_index": 1,
                    "start": 4,
                    "duration": 1.5,
                    "position": "fullscreen",
                    "width_percent": 100,
                    "opacity": 1,
                },
            ]
        )
        overlays = parse_overlay_plan(payload, paths)
        self.assertEqual([item.kind for item in overlays], ["image", "video"])
        self.assertEqual(overlays[0].start, 1.25)
        self.assertEqual(overlays[1].position, "fullscreen")

    def test_rejects_missing_timing_entry(self) -> None:
        with self.assertRaises(ValidationError):
            parse_overlay_plan("[]", [Path("picture.png")])

    def test_rejects_duplicate_asset_index(self) -> None:
        payload = json.dumps(
            [
                {"asset_index": 0, "start": 0, "duration": 1},
                {"asset_index": 0, "start": 1, "duration": 1},
            ]
        )
        with self.assertRaises(ValidationError):
            parse_overlay_plan(payload, [Path("a.png"), Path("b.png")])

    def test_rejects_unsafe_values(self) -> None:
        payload = json.dumps(
            [{"asset_index": 0, "start": -1, "duration": 1}]
        )
        with self.assertRaises(ValidationError):
            parse_overlay_plan(payload, [Path("a.png")])


if __name__ == "__main__":
    unittest.main()
