from __future__ import annotations

from pathlib import Path
import tempfile
import unittest

from app.domain import CaptionPosition, CaptionSettings, TextCase, WordTiming
from app.editing.captions import (
    AssCaptionBuilder,
    apply_text_case,
    escape_ass_text,
    format_ass_time,
    group_words,
)


def sample_words() -> tuple[WordTiming, ...]:
    return (
        WordTiming("This", 0.00, 0.20),
        WordTiming("is", 0.22, 0.35),
        WordTiming("amazing!", 0.37, 0.70),
        WordTiming("Try", 0.90, 1.10),
        WordTiming("it", 1.12, 1.25),
        WordTiming("now.", 1.27, 1.50),
    )


class AssTimeTests(unittest.TestCase):
    def test_zero(self) -> None:
        self.assertEqual(format_ass_time(0), "0:00:00.00")

    def test_negative_clamps_to_zero(self) -> None:
        self.assertEqual(format_ass_time(-5), "0:00:00.00")

    def test_minutes_seconds_and_centiseconds(self) -> None:
        self.assertEqual(format_ass_time(61.239), "0:01:01.24")

    def test_hours(self) -> None:
        self.assertEqual(format_ass_time(3661.5), "1:01:01.50")


class CaptionTextTests(unittest.TestCase):
    def test_uppercase(self) -> None:
        self.assertEqual(apply_text_case("Hello World", TextCase.UPPER), "HELLO WORLD")

    def test_lowercase(self) -> None:
        self.assertEqual(apply_text_case("Hello World", TextCase.LOWER), "hello world")

    def test_title_case(self) -> None:
        self.assertEqual(apply_text_case("hello WORLD", TextCase.TITLE), "Hello World")

    def test_escape_ass_braces_and_backslash(self) -> None:
        self.assertEqual(
            escape_ass_text(r"{hello}\world}"),
            "(hello)/world)",
        )

    def test_escape_newlines(self) -> None:
        self.assertEqual(escape_ass_text("hello\nworld\r"), "hello world ")


class CaptionGroupingTests(unittest.TestCase):
    def test_group_by_maximum_words(self) -> None:
        words = (
            WordTiming("one", 0, 0.1),
            WordTiming("two", 0.2, 0.3),
            WordTiming("three", 0.4, 0.5),
            WordTiming("four", 0.6, 0.7),
        )
        groups = group_words(words, 2)
        self.assertEqual(len(groups), 2)
        self.assertEqual([word.word for word in groups[0].words], ["one", "two"])

    def test_punctuation_ends_group_early(self) -> None:
        words = (
            WordTiming("one", 0, 0.1),
            WordTiming("two!", 0.2, 0.3),
            WordTiming("three", 0.4, 0.5),
        )
        groups = group_words(words, 6)
        self.assertEqual(len(groups), 2)
        self.assertEqual(len(groups[0].words), 2)

    def test_empty_input(self) -> None:
        self.assertEqual(group_words([], 3), [])


class AssCaptionBuilderTests(unittest.TestCase):
    def setUp(self) -> None:
        self.builder = AssCaptionBuilder()
        self.temporary = tempfile.TemporaryDirectory()
        self.destination = Path(self.temporary.name) / "captions.ass"

    def tearDown(self) -> None:
        self.temporary.cleanup()

    def build(self, **overrides) -> str:
        settings = CaptionSettings(**overrides)
        self.builder.build(
            sample_words(),
            self.destination,
            settings,
            width=1080,
            height=1920,
        )
        return self.destination.read_text(encoding="utf-8")

    def test_build_writes_file(self) -> None:
        text = self.build()
        self.assertTrue(self.destination.exists())
        self.assertIn("[Script Info]", text)
        self.assertIn("[V4+ Styles]", text)
        self.assertIn("[Events]", text)

    def test_one_dialogue_line_per_active_word(self) -> None:
        text = self.build(words_per_group=3)
        dialogue = [line for line in text.splitlines() if line.startswith("Dialogue:")]
        self.assertEqual(len(dialogue), len(sample_words()))

    def test_highlight_has_no_visible_extra_bracket(self) -> None:
        text = self.build(words_per_group=3)
        self.assertNotIn("}}THIS", text)
        self.assertNotIn("}}IS", text)
        self.assertNotIn("}}AMAZING", text)
        self.assertIn("}THIS", text)

    def test_highlight_color(self) -> None:
        text = self.build(color="pink")
        self.assertIn(r"\c&H00D84FFF&", text)

    def test_font_and_size(self) -> None:
        text = self.build(font_name="Verdana", font_size=94)
        self.assertIn("Style: Caption,Verdana,94", text)

    def test_center_alignment(self) -> None:
        text = self.build(position=CaptionPosition.CENTER)
        style = next(line for line in text.splitlines() if line.startswith("Style:"))
        self.assertIn(",5,80,80,0,1", style)

    def test_top_alignment(self) -> None:
        text = self.build(position=CaptionPosition.TOP)
        style = next(line for line in text.splitlines() if line.startswith("Style:"))
        self.assertIn(",8,80,80,230,1", style)

    def test_bottom_alignment(self) -> None:
        text = self.build(position=CaptionPosition.BOTTOM)
        style = next(line for line in text.splitlines() if line.startswith("Style:"))
        self.assertIn(",2,80,80,230,1", style)

    def test_title_case_caption_text(self) -> None:
        text = self.build(text_case=TextCase.TITLE)
        self.assertIn("}This{\\rCaption} Is Amazing!", text)
        self.assertNotIn("THIS", text)

    def test_lowercase_caption_text(self) -> None:
        text = self.build(text_case=TextCase.LOWER)
        self.assertIn("}this{\\rCaption} is amazing!", text)
        self.assertNotIn("THIS", text)

    def test_animation_parameters(self) -> None:
        text = self.build(highlight_scale=120, animation_ms=160)
        self.assertIn(r"\fscx120\fscy120\t(0,160,\fscx100\fscy100)", text)

    def test_empty_words_produces_valid_header(self) -> None:
        settings = CaptionSettings()
        self.builder.build(
            [],
            self.destination,
            settings,
            1080,
            1920,
        )
        text = self.destination.read_text(encoding="utf-8")
        self.assertIn("[Events]", text)
        self.assertNotIn("Dialogue:", text)


if __name__ == "__main__":
    unittest.main()
