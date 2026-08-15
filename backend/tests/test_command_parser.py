from __future__ import annotations

import json
import unittest

from app.core.errors import ValidationError
from app.domain import (
    CaptionPosition,
    CutIntensity,
    OutputQuality,
    TextCase,
    VideoMode,
    ZoomIntensity,
)
from app.editing.command_parser import CommandParser


class CommandParserModeTests(unittest.TestCase):
    def setUp(self) -> None:
        self.parser = CommandParser()

    def test_empty_command_uses_short_defaults(self) -> None:
        settings = self.parser.parse("")
        self.assertEqual(settings.mode, VideoMode.SHORT)
        self.assertEqual((settings.canvas.width, settings.canvas.height), (1080, 1920))
        self.assertTrue(settings.captions.enabled)
        self.assertTrue(settings.cuts.enabled)
        self.assertTrue(settings.zooms.enabled)

    def test_frontend_short_mode_phrase(self) -> None:
        settings = self.parser.parse("Create a vertical 9:16 short video.")
        self.assertEqual(settings.mode, VideoMode.SHORT)
        self.assertEqual(settings.canvas.width, 1080)
        self.assertEqual(settings.canvas.height, 1920)

    def test_frontend_long_mode_phrase(self) -> None:
        settings = self.parser.parse(
            "Create a landscape horizontal 16:9 long video and keep the full duration."
        )
        self.assertEqual(settings.mode, VideoMode.LONG)
        self.assertEqual(settings.canvas.width, 1920)
        self.assertEqual(settings.canvas.height, 1080)
        self.assertIsNone(settings.output.duration_limit)

    def test_square_mode_phrase(self) -> None:
        for command in ("square video", "square format", "1:1", "1 by 1"):
            with self.subTest(command=command):
                settings = self.parser.parse(command)
                self.assertEqual(settings.mode, VideoMode.SQUARE)
                self.assertEqual(
                    (settings.canvas.width, settings.canvas.height),
                    (1080, 1080),
                )

    def test_long_detection_precedes_generic_short_word(self) -> None:
        settings = self.parser.parse(
            "Create a short preview in a landscape horizontal 16:9 long video."
        )
        self.assertEqual(settings.mode, VideoMode.LONG)

    def test_mode_defaults_are_independent_objects(self) -> None:
        first = self.parser.parse("vertical 9:16")
        second = self.parser.parse("vertical 9:16")
        first.captions.color = "red"
        first.cuts.padding = 0.99
        self.assertEqual(second.captions.color, "yellow")
        self.assertNotEqual(second.cuts.padding, 0.99)


class CommandParserCaptionTests(unittest.TestCase):
    def setUp(self) -> None:
        self.parser = CommandParser()

    def test_all_supported_colors(self) -> None:
        colors = (
            "yellow",
            "green",
            "blue",
            "red",
            "pink",
            "orange",
            "purple",
            "white",
        )
        for color in colors:
            with self.subTest(color=color):
                settings = self.parser.parse(f"Use {color} captions")
                self.assertEqual(settings.captions.color, color)

    def test_caption_size_phrases(self) -> None:
        cases = {
            "large captions": 94,
            "big captions": 94,
            "huge captions": 94,
            "medium captions": 76,
            "small captions": 58,
            "tiny captions": 58,
        }
        for command, expected in cases.items():
            with self.subTest(command=command):
                self.assertEqual(
                    self.parser.parse(command).captions.font_size,
                    expected,
                )

    def test_caption_position_phrases(self) -> None:
        cases = {
            "captions at top": CaptionPosition.TOP,
            "top caption": CaptionPosition.TOP,
            "captions at center": CaptionPosition.CENTER,
            "centered captions": CaptionPosition.CENTER,
            "captions at bottom": CaptionPosition.BOTTOM,
            "bottom captions": CaptionPosition.BOTTOM,
        }
        for command, expected in cases.items():
            with self.subTest(command=command):
                self.assertEqual(
                    self.parser.parse(command).captions.position,
                    expected,
                )

    def test_caption_case_phrases(self) -> None:
        cases = {
            "uppercase captions": TextCase.UPPER,
            "upper case captions": TextCase.UPPER,
            "all caps": TextCase.UPPER,
            "title case captions": TextCase.TITLE,
            "capitalize captions": TextCase.TITLE,
            "lowercase captions": TextCase.LOWER,
            "lower case captions": TextCase.LOWER,
        }
        for command, expected in cases.items():
            with self.subTest(command=command):
                self.assertEqual(
                    self.parser.parse(command).captions.text_case,
                    expected,
                )

    def test_words_per_caption_from_two_through_six(self) -> None:
        for count in range(2, 7):
            phrases = (
                f"{count} words per caption",
                f"{count} words",
                f"{count} word per caption",
            )
            for command in phrases:
                with self.subTest(command=command):
                    self.assertEqual(
                        self.parser.parse(command).captions.words_per_group,
                        count,
                    )

    def test_out_of_range_word_count_is_ignored(self) -> None:
        settings = self.parser.parse("Use 12 words per caption")
        self.assertEqual(settings.captions.words_per_group, 3)

    def test_caption_enable_phrases(self) -> None:
        for command in (
            "add captions",
            "use captions",
            "animated captions",
            "highlighted captions",
        ):
            with self.subTest(command=command):
                self.assertTrue(self.parser.parse(command).captions.enabled)

    def test_caption_disable_phrases_take_priority(self) -> None:
        phrases = (
            "no captions",
            "without captions",
            "captions off",
            "disable captions",
            "remove captions",
            "do not add captions",
            "render without captions",
        )
        for command in phrases:
            with self.subTest(command=command):
                settings = self.parser.parse(
                    f"Use animated captions but {command}."
                )
                self.assertFalse(settings.captions.enabled)

    def test_complete_frontend_caption_instruction(self) -> None:
        settings = self.parser.parse(
            "Add large orange lowercase captions at bottom with 2 words per caption."
        )
        self.assertTrue(settings.captions.enabled)
        self.assertEqual(settings.captions.color, "orange")
        self.assertEqual(settings.captions.font_size, 94)
        self.assertEqual(settings.captions.position, CaptionPosition.BOTTOM)
        self.assertEqual(settings.captions.text_case, TextCase.LOWER)
        self.assertEqual(settings.captions.words_per_group, 2)


class CommandParserCutTests(unittest.TestCase):
    def setUp(self) -> None:
        self.parser = CommandParser()

    def test_gentle_cut_phrases(self) -> None:
        for command in (
            "remove long pauses",
            "gentle silence cleanup",
            "gentle pause cleanup",
            "subtle cuts",
        ):
            with self.subTest(command=command):
                settings = self.parser.parse(command)
                self.assertTrue(settings.cuts.enabled)
                self.assertEqual(settings.cuts.intensity, CutIntensity.GENTLE)
                self.assertEqual(settings.cuts.silence_threshold, 1.05)
                self.assertEqual(settings.cuts.padding, 0.18)

    def test_balanced_cut_phrases(self) -> None:
        for command in (
            "remove pauses and add automatic jump cuts",
            "automatic jump cuts",
            "jump cuts",
            "remove pauses",
            "remove silence",
            "cut silence",
            "fast-paced",
        ):
            with self.subTest(command=command):
                settings = self.parser.parse(command)
                self.assertTrue(settings.cuts.enabled)
                self.assertEqual(settings.cuts.intensity, CutIntensity.BALANCED)
                self.assertEqual(settings.cuts.silence_threshold, 0.65)
                self.assertEqual(settings.cuts.padding, 0.12)

    def test_aggressive_cut_phrases(self) -> None:
        for command in (
            "aggressive tight jump cuts",
            "aggressive jump cuts",
            "aggressive cuts",
            "tight cuts",
            "remove all long pauses",
            "maximum editing",
            "max editing",
            "high energy",
        ):
            with self.subTest(command=command):
                settings = self.parser.parse(command)
                self.assertTrue(settings.cuts.enabled)
                self.assertEqual(settings.cuts.intensity, CutIntensity.AGGRESSIVE)
                self.assertEqual(settings.cuts.silence_threshold, 0.42)
                self.assertEqual(settings.cuts.padding, 0.07)

    def test_cut_disable_phrases_take_priority(self) -> None:
        for command in (
            "keep pauses",
            "keep silence",
            "no jump cuts",
            "no automatic jump cuts",
            "no cuts",
            "disable cuts",
            "do not add automatic jump cuts",
        ):
            with self.subTest(command=command):
                settings = self.parser.parse(f"maximum editing but {command}")
                self.assertFalse(settings.cuts.enabled)
                self.assertEqual(settings.cuts.intensity, CutIntensity.OFF)


class CommandParserZoomTests(unittest.TestCase):
    def setUp(self) -> None:
        self.parser = CommandParser()

    def test_gentle_zoom_phrases(self) -> None:
        for command in (
            "subtle dynamic zooms",
            "subtle zooms",
            "gentle zooms",
            "gentle movement",
            "controlled zooms",
        ):
            with self.subTest(command=command):
                settings = self.parser.parse(command)
                self.assertTrue(settings.zooms.enabled)
                self.assertEqual(settings.zooms.intensity, ZoomIntensity.GENTLE)
                self.assertEqual(settings.zooms.scale, 1.06)
                self.assertEqual(settings.zooms.interval, 6.0)

    def test_balanced_zoom_phrases(self) -> None:
        for command in (
            "dynamic punch zooms",
            "punch zoom",
            "automatic zooms",
            "dynamic zoom",
            "energetic editing",
        ):
            with self.subTest(command=command):
                settings = self.parser.parse(command)
                self.assertTrue(settings.zooms.enabled)
                self.assertEqual(settings.zooms.intensity, ZoomIntensity.BALANCED)
                self.assertEqual(settings.zooms.scale, 1.10)

    def test_aggressive_zoom_phrases(self) -> None:
        for command in (
            "aggressive strong punch zooms",
            "aggressive punch zooms",
            "aggressive zooms",
            "strong punch zooms",
            "maximum editing",
            "high energy",
        ):
            with self.subTest(command=command):
                settings = self.parser.parse(command)
                self.assertTrue(settings.zooms.enabled)
                self.assertEqual(settings.zooms.intensity, ZoomIntensity.AGGRESSIVE)
                self.assertEqual(settings.zooms.scale, 1.16)
                self.assertEqual(settings.zooms.interval, 2.5)

    def test_zoom_disable_phrases_take_priority(self) -> None:
        for command in (
            "no zoom",
            "no zooms",
            "without zoom",
            "disable zoom",
            "remove zoom",
            "do not add automatic zooms",
        ):
            with self.subTest(command=command):
                settings = self.parser.parse(f"maximum editing but {command}")
                self.assertFalse(settings.zooms.enabled)
                self.assertEqual(settings.zooms.intensity, ZoomIntensity.OFF)


class CommandParserOutputTests(unittest.TestCase):
    def setUp(self) -> None:
        self.parser = CommandParser()

    def test_quality_phrases(self) -> None:
        cases = {
            "high quality": (OutputQuality.HIGH, "medium", 20),
            "best quality": (OutputQuality.HIGH, "medium", 20),
            "quick render": (OutputQuality.QUICK, "ultrafast", 26),
            "quick preview": (OutputQuality.QUICK, "ultrafast", 26),
            "standard quality": (OutputQuality.STANDARD, "veryfast", 23),
        }
        for command, expected in cases.items():
            with self.subTest(command=command):
                settings = self.parser.parse(command)
                self.assertEqual(settings.output.quality, expected[0])
                self.assertEqual(settings.output.encoder_preset, expected[1])
                self.assertEqual(settings.output.crf, expected[2])

    def test_duration_seconds(self) -> None:
        cases = {
            "30 seconds": 30.0,
            "45 sec": 45.0,
            "1.5 minutes": 90.0,
            "2 mins": 120.0,
            "1 hour": 3600.0,
            "2 hrs": 3600.0,
        }
        for command, expected in cases.items():
            with self.subTest(command=command):
                self.assertEqual(
                    self.parser.parse(command).output.duration_limit,
                    expected,
                )

    def test_duration_clamps_to_limits(self) -> None:
        self.assertEqual(
            self.parser.parse("0.1 seconds").output.duration_limit,
            1.0,
        )
        self.assertEqual(
            self.parser.parse("9999 seconds").output.duration_limit,
            3600.0,
        )

    def test_full_duration_overrides_number(self) -> None:
        settings = self.parser.parse(
            "Limit the final video to 30 seconds but keep the full duration."
        )
        self.assertIsNone(settings.output.duration_limit)

    def test_blur_and_no_blur(self) -> None:
        self.assertTrue(
            self.parser.parse("keep a blurred background").canvas.blur_background
        )
        self.assertFalse(
            self.parser.parse(
                "keep a blurred background but use no blur"
            ).canvas.blur_background
        )

    def test_command_is_normalized(self) -> None:
        settings = self.parser.parse("  high    quality\n vertical   9:16 ")
        self.assertEqual(settings.raw_command, "high quality vertical 9:16")

    def test_command_length_limit(self) -> None:
        with self.assertRaises(ValidationError):
            self.parser.parse("x" * 5001)

    def test_public_settings_are_json_serializable(self) -> None:
        settings = self.parser.parse(
            "landscape 16:9 with white bottom captions and gentle zooms"
        )
        encoded = json.dumps(settings.to_public_dict())
        self.assertIn('"mode": "long"', encoded)
        self.assertIn('"position": "bottom"', encoded)


class FrontendCommandContractTests(unittest.TestCase):
    def setUp(self) -> None:
        self.parser = CommandParser()

    def test_maximum_short_command(self) -> None:
        command = (
            "Create a vertical 9:16 short video. "
            "Add large yellow uppercase captions at center with 2 words per caption. "
            "Use aggressive tight jump cuts and remove all long pauses. "
            "Use aggressive strong punch zooms. "
            "Keep a blurred background around footage that does not fill the canvas. "
            "High quality. Limit the final video to 30 seconds."
        )
        settings = self.parser.parse(command)
        self.assertEqual(settings.mode, VideoMode.SHORT)
        self.assertEqual(settings.captions.color, "yellow")
        self.assertEqual(settings.captions.font_size, 94)
        self.assertEqual(settings.captions.position, CaptionPosition.CENTER)
        self.assertEqual(settings.captions.text_case, TextCase.UPPER)
        self.assertEqual(settings.captions.words_per_group, 2)
        self.assertEqual(settings.cuts.intensity, CutIntensity.AGGRESSIVE)
        self.assertEqual(settings.zooms.intensity, ZoomIntensity.AGGRESSIVE)
        self.assertTrue(settings.canvas.blur_background)
        self.assertEqual(settings.output.quality, OutputQuality.HIGH)
        self.assertEqual(settings.output.duration_limit, 30.0)

    def test_typical_long_command(self) -> None:
        command = (
            "Create a landscape horizontal 16:9 long video and keep the full duration. "
            "Add small white title case captions at bottom with 5 words per caption. "
            "Remove long pauses. Do not add automatic zooms. "
            "Use no blur and use a clean black background when padding is required. "
            "Standard quality."
        )
        settings = self.parser.parse(command)
        self.assertEqual(settings.mode, VideoMode.LONG)
        self.assertEqual(settings.captions.color, "white")
        self.assertEqual(settings.captions.font_size, 58)
        self.assertEqual(settings.captions.position, CaptionPosition.BOTTOM)
        self.assertEqual(settings.captions.text_case, TextCase.TITLE)
        self.assertEqual(settings.captions.words_per_group, 5)
        self.assertEqual(settings.cuts.intensity, CutIntensity.GENTLE)
        self.assertFalse(settings.zooms.enabled)
        self.assertFalse(settings.canvas.blur_background)
        self.assertIsNone(settings.output.duration_limit)


if __name__ == "__main__":
    unittest.main()

