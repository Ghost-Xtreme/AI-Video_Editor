from __future__ import annotations

import unittest
from pathlib import Path

from app.domain import (
    CutIntensity,
    CutSettings,
    SpeechInterval,
    Transcript,
    TranscriptSegment,
    TimelineOverlay,
    WordTiming,
    ZoomIntensity,
    ZoomSettings,
)
from app.editing.timeline import TimelinePlanner


def word(text: str, start: float, end: float) -> WordTiming:
    return WordTiming(word=text, start=start, end=end)


class SpeechIntervalTests(unittest.TestCase):
    def setUp(self) -> None:
        self.planner = TimelinePlanner()

    def test_no_words_returns_no_intervals(self) -> None:
        settings = CutSettings(enabled=True)
        self.assertEqual(self.planner.build_speech_intervals([], settings), [])

    def test_continuous_speech_is_one_interval(self) -> None:
        words = [
            word("one", 0.2, 0.5),
            word("two", 0.6, 0.9),
            word("three", 1.0, 1.3),
        ]
        settings = CutSettings(
            enabled=True,
            silence_threshold=0.65,
            padding=0.1,
        )
        intervals = self.planner.build_speech_intervals(words, settings)
        self.assertEqual(len(intervals), 1)
        self.assertAlmostEqual(intervals[0].start, 0.1)
        self.assertAlmostEqual(intervals[0].end, 1.4)

    def test_long_gap_splits_intervals(self) -> None:
        words = [
            word("hello", 0.2, 0.5),
            word("world", 0.6, 0.9),
            word("again", 2.0, 2.4),
        ]
        settings = CutSettings(
            enabled=True,
            silence_threshold=0.65,
            padding=0.1,
        )
        intervals = self.planner.build_speech_intervals(words, settings)
        self.assertEqual(len(intervals), 2)
        self.assertAlmostEqual(intervals[0].start, 0.1)
        self.assertAlmostEqual(intervals[0].end, 1.0)
        self.assertAlmostEqual(intervals[1].start, 1.9)
        self.assertAlmostEqual(intervals[1].end, 2.5)

    def test_padding_is_clamped_to_zero(self) -> None:
        words = [word("hello", 0.02, 0.3)]
        settings = CutSettings(enabled=True, padding=0.2)
        interval = self.planner.build_speech_intervals(words, settings)[0]
        self.assertEqual(interval.start, 0.0)

    def test_intervals_are_clamped_to_media_duration(self) -> None:
        words = [word("hello", 0.2, 0.8), word("late", 2.0, 3.0)]
        settings = CutSettings(
            enabled=True,
            silence_threshold=0.5,
            padding=0.2,
        )
        intervals = self.planner.build_speech_intervals(
            words,
            settings,
            maximum_duration=2.4,
        )
        self.assertEqual(intervals[-1].end, 2.4)

    def test_merge_overlapping_intervals(self) -> None:
        intervals = [
            SpeechInterval(0.0, 1.0),
            SpeechInterval(0.95, 2.0),
            SpeechInterval(3.0, 4.0),
        ]
        merged = self.planner.merge_intervals(intervals, merge_gap=0.03)
        self.assertEqual(
            merged,
            [SpeechInterval(0.0, 2.0), SpeechInterval(3.0, 4.0)],
        )

    def test_merge_small_positive_gap(self) -> None:
        intervals = [
            SpeechInterval(0.0, 1.0),
            SpeechInterval(1.02, 2.0),
        ]
        merged = self.planner.merge_intervals(intervals, merge_gap=0.03)
        self.assertEqual(merged, [SpeechInterval(0.0, 2.0)])

    def test_discard_tiny_intervals(self) -> None:
        intervals = [
            SpeechInterval(0.0, 0.05),
            SpeechInterval(1.0, 2.0),
        ]
        merged = self.planner.merge_intervals(
            intervals,
            minimum_duration=0.12,
        )
        self.assertEqual(merged, [SpeechInterval(1.0, 2.0)])

    def test_output_duration_is_sum(self) -> None:
        intervals = [SpeechInterval(0.0, 1.5), SpeechInterval(3.0, 4.25)]
        self.assertAlmostEqual(self.planner.output_duration(intervals), 2.75)

    def test_gentle_and_aggressive_thresholds_change_split_count(self) -> None:
        words = [
            word("one", 0.0, 0.2),
            word("two", 0.8, 1.0),
        ]
        gentle = CutSettings(
            enabled=True,
            intensity=CutIntensity.GENTLE,
            silence_threshold=1.05,
            padding=0.1,
        )
        aggressive = CutSettings(
            enabled=True,
            intensity=CutIntensity.AGGRESSIVE,
            silence_threshold=0.42,
            padding=0.07,
        )
        self.assertEqual(
            len(self.planner.build_speech_intervals(words, gentle)),
            1,
        )
        self.assertEqual(
            len(self.planner.build_speech_intervals(words, aggressive)),
            2,
        )


class RetimeTests(unittest.TestCase):
    def setUp(self) -> None:
        self.planner = TimelinePlanner()

    def test_retime_words_joins_two_sections(self) -> None:
        words = [
            word("first", 0.2, 0.5),
            word("section", 0.6, 0.9),
            word("second", 2.2, 2.5),
            word("section", 2.6, 2.9),
        ]
        intervals = [
            SpeechInterval(0.1, 1.0),
            SpeechInterval(2.1, 3.0),
        ]
        retimed = self.planner.retime_words(words, intervals)
        self.assertEqual(len(retimed), 4)
        self.assertAlmostEqual(retimed[0].start, 0.1)
        self.assertAlmostEqual(retimed[1].end, 0.8)
        self.assertAlmostEqual(retimed[2].start, 1.0)
        self.assertAlmostEqual(retimed[3].end, 1.7)

    def test_retime_clips_word_at_boundary(self) -> None:
        words = [word("crossing", 0.8, 1.2)]
        intervals = [SpeechInterval(1.0, 2.0)]
        retimed = self.planner.retime_words(words, intervals)
        self.assertEqual(len(retimed), 1)
        self.assertEqual(retimed[0].start, 0.0)
        self.assertAlmostEqual(retimed[0].end, 0.2)

    def test_retime_preserves_confidence(self) -> None:
        words = [WordTiming("sure", 0.2, 0.5, confidence=0.91)]
        retimed = self.planner.retime_words(
            words,
            [SpeechInterval(0.1, 0.6)],
        )
        self.assertEqual(retimed[0].confidence, 0.91)

    def test_retime_transcript_rebuilds_segments(self) -> None:
        original_words = (
            word("Hello", 0.2, 0.4),
            word("world.", 0.5, 0.8),
            word("Again!", 2.0, 2.3),
        )
        transcript = Transcript(
            language="en",
            language_probability=0.99,
            text="Hello world. Again!",
            segments=(
                TranscriptSegment(
                    0.2,
                    2.3,
                    "Hello world. Again!",
                    original_words,
                ),
            ),
        )
        result = self.planner.retime_transcript(
            transcript,
            [SpeechInterval(0.1, 0.9), SpeechInterval(1.9, 2.4)],
        )
        self.assertEqual(result.language, "en")
        self.assertEqual(len(result.words), 3)
        self.assertEqual(len(result.segments), 2)
        self.assertEqual(result.text, "Hello world. Again!")

    def test_trim_words_stops_at_duration(self) -> None:
        words = [
            word("one", 0.0, 0.4),
            word("two", 0.5, 1.2),
            word("three", 1.3, 1.6),
        ]
        trimmed = self.planner.trim_words(words, 1.0)
        self.assertEqual([item.word for item in trimmed], ["one", "two"])
        self.assertEqual(trimmed[-1].end, 1.0)


class OverlayRetimeTests(unittest.TestCase):
    def setUp(self) -> None:
        self.planner = TimelinePlanner()
        self.intervals = [
            SpeechInterval(0.0, 1.0),
            SpeechInterval(3.0, 5.0),
        ]

    def test_overlay_after_removed_pause_moves_earlier(self) -> None:
        overlay = TimelineOverlay(
            path=Path("image.png"),
            kind="image",
            start=3.5,
            duration=1.0,
        )
        result = self.planner.retime_overlays([overlay], self.intervals)[0]
        self.assertEqual(result.start, 1.5)
        self.assertEqual(result.duration, 1.0)

    def test_overlay_inside_removed_pause_moves_to_cut_boundary(self) -> None:
        overlay = TimelineOverlay(
            path=Path("image.png"),
            kind="image",
            start=2.0,
            duration=1.5,
        )
        result = self.planner.retime_overlays([overlay], self.intervals)[0]
        self.assertEqual(result.start, 1.0)
        self.assertEqual(result.duration, 0.5)


class ZoomPlanningTests(unittest.TestCase):
    def setUp(self) -> None:
        self.planner = TimelinePlanner()

    def test_disabled_zoom_returns_no_events(self) -> None:
        settings = ZoomSettings(enabled=False)
        self.assertEqual(
            self.planner.select_zoom_events([word("hello", 1.0, 1.2)], settings),
            [],
        )

    def test_no_words_returns_no_events(self) -> None:
        settings = ZoomSettings(enabled=True)
        self.assertEqual(self.planner.select_zoom_events([], settings), [])

    def test_events_respect_initial_delay(self) -> None:
        words = [
            word("Today", 0.2, 0.4),
            word("Now", 1.0, 1.2),
        ]
        settings = ZoomSettings(
            enabled=True,
            intensity=ZoomIntensity.BALANCED,
            interval=1.0,
            initial_delay=0.8,
        )
        events = self.planner.select_zoom_events(words, settings)
        self.assertTrue(events)
        self.assertGreaterEqual(events[0].start, 0.8)

    def test_emphasis_words_are_preferred(self) -> None:
        words = [
            word("ordinary", 0.8, 1.0),
            word("impossible", 1.1, 1.4),
            word("filler", 2.0, 2.2),
            word("finally", 3.7, 4.0),
        ]
        settings = ZoomSettings(
            enabled=True,
            interval=2.0,
            initial_delay=0.8,
            duration=0.4,
            scale=1.1,
        )
        events = self.planner.select_zoom_events(words, settings)
        self.assertEqual(events[0].start, 0.8)
        self.assertTrue(any(event.start == 3.7 for event in events))

    def test_zoom_events_respect_maximum_duration(self) -> None:
        words = [word("Now", 0.9, 1.1), word("Finally", 2.9, 3.1)]
        settings = ZoomSettings(
            enabled=True,
            interval=1.0,
            duration=0.5,
            scale=1.1,
        )
        events = self.planner.select_zoom_events(
            words,
            settings,
            maximum_duration=3.0,
        )
        self.assertTrue(all(event.end <= 3.0 for event in events))

    def test_events_use_requested_scale(self) -> None:
        settings = ZoomSettings(
            enabled=True,
            interval=1.0,
            duration=0.45,
            scale=1.16,
        )
        events = self.planner.select_zoom_events(
            [word("Now!", 1.0, 1.2)],
            settings,
        )
        self.assertEqual(events[0].scale, 1.16)
        self.assertEqual(events[0].duration, 0.45)


if __name__ == "__main__":
    unittest.main()
