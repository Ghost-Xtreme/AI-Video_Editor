"""Speech-aware cut and motion timeline construction."""

from __future__ import annotations

from dataclasses import replace
import math

from app.domain import (
    CutSettings,
    SpeechInterval,
    Transcript,
    TranscriptSegment,
    WordTiming,
    ZoomEvent,
    ZoomSettings,
    TimelineOverlay,
)


EMPHASIS_WORDS = {
    "amazing",
    "best",
    "big",
    "crazy",
    "danger",
    "finally",
    "first",
    "huge",
    "important",
    "impossible",
    "insane",
    "last",
    "never",
    "new",
    "now",
    "secret",
    "stop",
    "surprise",
    "today",
    "wait",
    "warning",
    "win",
}


class TimelinePlanner:
    """Build edit intervals and retime word timestamps after jump cuts."""

    def build_speech_intervals(
        self,
        words: tuple[WordTiming, ...] | list[WordTiming],
        settings: CutSettings,
        maximum_duration: float | None = None,
    ) -> list[SpeechInterval]:
        if not words:
            return []

        ordered = sorted(words, key=lambda item: (item.start, item.end))
        interval_start = ordered[0].start
        previous_end = ordered[0].end
        raw: list[SpeechInterval] = []

        for word in ordered[1:]:
            if word.start - previous_end > settings.silence_threshold:
                raw.append(
                    SpeechInterval(
                        start=max(0.0, interval_start - settings.padding),
                        end=previous_end + settings.padding,
                    )
                )
                interval_start = word.start
            previous_end = max(previous_end, word.end)

        raw.append(
            SpeechInterval(
                start=max(0.0, interval_start - settings.padding),
                end=previous_end + settings.padding,
            )
        )

        clamped = self.clamp_intervals(raw, maximum_duration)
        return self.merge_intervals(
            clamped,
            merge_gap=settings.merge_gap,
            minimum_duration=settings.minimum_clip,
        )

    @staticmethod
    def clamp_intervals(
        intervals: list[SpeechInterval],
        maximum_duration: float | None,
    ) -> list[SpeechInterval]:
        if maximum_duration is None or not math.isfinite(maximum_duration):
            return intervals

        maximum = max(0.0, maximum_duration)
        result: list[SpeechInterval] = []

        for interval in intervals:
            start = max(0.0, min(interval.start, maximum))
            end = max(0.0, min(interval.end, maximum))
            if end > start:
                result.append(SpeechInterval(start=start, end=end))

        return result

    @staticmethod
    def merge_intervals(
        intervals: list[SpeechInterval],
        merge_gap: float = 0.03,
        minimum_duration: float = 0.12,
    ) -> list[SpeechInterval]:
        ordered = sorted(intervals, key=lambda item: (item.start, item.end))
        merged: list[SpeechInterval] = []

        for interval in ordered:
            if interval.duration < minimum_duration:
                continue

            if merged and interval.start <= merged[-1].end + merge_gap:
                previous = merged[-1]
                merged[-1] = SpeechInterval(
                    start=previous.start,
                    end=max(previous.end, interval.end),
                )
            else:
                merged.append(interval)

        return merged

    @staticmethod
    def output_duration(intervals: list[SpeechInterval]) -> float:
        return sum(interval.duration for interval in intervals)

    def retime_words(
        self,
        words: tuple[WordTiming, ...] | list[WordTiming],
        intervals: list[SpeechInterval],
    ) -> tuple[WordTiming, ...]:
        if not words or not intervals:
            return ()

        ordered_words = sorted(words, key=lambda item: (item.start, item.end))
        result: list[WordTiming] = []
        output_cursor = 0.0
        word_index = 0

        for interval in intervals:
            while (
                word_index < len(ordered_words)
                and ordered_words[word_index].end < interval.start
            ):
                word_index += 1

            scan_index = word_index
            while scan_index < len(ordered_words):
                word = ordered_words[scan_index]
                if word.start > interval.end:
                    break

                clipped_start = max(word.start, interval.start)
                clipped_end = min(word.end, interval.end)
                if clipped_end > clipped_start:
                    result.append(
                        WordTiming(
                            word=word.word,
                            start=round(
                                output_cursor + clipped_start - interval.start,
                                3,
                            ),
                            end=round(
                                output_cursor + clipped_end - interval.start,
                                3,
                            ),
                            confidence=word.confidence,
                        )
                    )
                scan_index += 1

            word_index = scan_index
            output_cursor += interval.duration

        return tuple(result)

    def retime_transcript(
        self,
        transcript: Transcript,
        intervals: list[SpeechInterval],
    ) -> Transcript:
        retimed_words = self.retime_words(transcript.words, intervals)
        if not retimed_words:
            return Transcript(
                language=transcript.language,
                language_probability=transcript.language_probability,
                text=transcript.text,
                segments=(),
            )

        # Rebuild compact sentence-like segments. The caption engine uses words,
        # while API consumers still receive useful segment grouping.
        segments: list[TranscriptSegment] = []
        current: list[WordTiming] = []

        for word in retimed_words:
            current.append(word)
            boundary = word.word.rstrip().endswith((".", "!", "?"))
            if boundary or len(current) >= 20:
                segments.append(self._segment_from_words(current))
                current = []

        if current:
            segments.append(self._segment_from_words(current))

        return Transcript(
            language=transcript.language,
            language_probability=transcript.language_probability,
            text=" ".join(word.word for word in retimed_words),
            segments=tuple(segments),
        )

    @staticmethod
    def retime_position(
        source_time: float,
        intervals: list[SpeechInterval],
    ) -> float:
        """Map a source playhead time onto the timeline after silence cuts."""

        if not intervals:
            return max(0.0, source_time)

        output_cursor = 0.0
        for interval in intervals:
            if source_time < interval.start:
                return output_cursor
            if source_time <= interval.end:
                return output_cursor + max(0.0, source_time - interval.start)
            output_cursor += interval.duration
        return output_cursor

    def retime_overlays(
        self,
        overlays: list[TimelineOverlay],
        intervals: list[SpeechInterval],
    ) -> list[TimelineOverlay]:
        if not intervals:
            return overlays

        result: list[TimelineOverlay] = []
        for overlay in overlays:
            start = self.retime_position(overlay.start, intervals)
            end = self.retime_position(overlay.end, intervals)
            duration = max(0.1, end - start)
            result.append(
                replace(
                    overlay,
                    start=round(start, 3),
                    duration=round(duration, 3),
                )
            )
        return result

    @staticmethod
    def _segment_from_words(words: list[WordTiming]) -> TranscriptSegment:
        return TranscriptSegment(
            start=words[0].start,
            end=words[-1].end,
            text=" ".join(word.word for word in words),
            words=tuple(words),
        )

    def select_zoom_events(
        self,
        words: tuple[WordTiming, ...] | list[WordTiming],
        settings: ZoomSettings,
        maximum_duration: float | None = None,
    ) -> list[ZoomEvent]:
        if not settings.enabled or not words:
            return []

        ordered = sorted(words, key=lambda item: (item.start, item.end))
        candidates = self._rank_zoom_candidates(ordered)
        events: list[ZoomEvent] = []
        next_allowed = settings.initial_delay

        # Prefer meaningful words, but ensure the timeline does not become too
        # sparse by falling back to the first word after each interval.
        candidate_ids = {id(word) for word in candidates}
        for word in ordered:
            if word.start < next_allowed:
                continue
            if maximum_duration is not None and word.start >= maximum_duration:
                break

            is_emphasis = id(word) in candidate_ids
            overdue = word.start >= next_allowed + settings.interval * 0.55
            if not is_emphasis and not overdue:
                continue

            duration = settings.duration
            if maximum_duration is not None:
                duration = min(duration, maximum_duration - word.start)
            if duration <= 0.08:
                continue

            events.append(
                ZoomEvent(
                    start=round(word.start, 3),
                    duration=round(duration, 3),
                    scale=settings.scale,
                )
            )
            next_allowed = word.start + settings.interval

        return events

    @staticmethod
    def _rank_zoom_candidates(words: list[WordTiming]) -> list[WordTiming]:
        result: list[WordTiming] = []
        for index, word in enumerate(words):
            cleaned = word.word.lower().strip(".,!?;:'\"()[]{}")
            punctuation = word.word.rstrip().endswith(("!", "?"))
            emphasis = cleaned in EMPHASIS_WORDS
            sentence_start = index == 0 or words[index - 1].word.endswith(
                (".", "!", "?")
            )
            long_word = len(cleaned) >= 9
            if emphasis or punctuation or sentence_start or long_word:
                result.append(word)
        return result

    @staticmethod
    def trim_words(
        words: tuple[WordTiming, ...] | list[WordTiming],
        maximum_duration: float | None,
    ) -> tuple[WordTiming, ...]:
        if maximum_duration is None:
            return tuple(words)

        result: list[WordTiming] = []
        for word in words:
            if word.start >= maximum_duration:
                break
            end = min(word.end, maximum_duration)
            if end > word.start:
                result.append(replace(word, end=end))
        return tuple(result)
