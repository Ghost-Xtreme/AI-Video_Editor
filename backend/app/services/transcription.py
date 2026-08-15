"""Lazy faster-whisper transcription with word timestamps."""

from __future__ import annotations

import logging
from pathlib import Path
from threading import Lock

from app.config import AppSettings
from app.core.errors import NoSpeechError, TranscriptionError
from app.domain import Transcript, TranscriptSegment, WordTiming


logger = logging.getLogger(__name__)


class TranscriptionService:
    def __init__(self, config: AppSettings):
        self.config = config
        self._model = None
        self._model_lock = Lock()
        self._transcribe_lock = Lock()

    @property
    def loaded(self) -> bool:
        return self._model is not None

    def _load_model(self):
        if self._model is not None:
            return self._model

        with self._model_lock:
            if self._model is not None:
                return self._model
            try:
                from faster_whisper import WhisperModel
            except ImportError as error:
                raise TranscriptionError(
                    "faster-whisper is not installed. Run pip install -r requirements.txt."
                ) from error

            logger.info("Loading Whisper model %s", self.config.whisper_model)
            try:
                self._model = WhisperModel(
                    self.config.whisper_model,
                    device=self.config.whisper_device,
                    compute_type=self.config.whisper_compute_type,
                )
            except Exception as error:
                raise TranscriptionError(
                    "Could not load the Whisper transcription model.",
                    details={"error": str(error)},
                ) from error
        return self._model

    def transcribe(self, audio_path: Path) -> Transcript:
        model = self._load_model()
        try:
            # CPU inference is intentionally serialized. Multiple simultaneous
            # Whisper jobs can exhaust memory on a typical laptop.
            with self._transcribe_lock:
                segments_iterator, information = model.transcribe(
                    str(audio_path),
                    beam_size=self.config.whisper_beam_size,
                    word_timestamps=True,
                    vad_filter=True,
                )
                raw_segments = list(segments_iterator)
        except TranscriptionError:
            raise
        except Exception as error:
            raise TranscriptionError(
                "Voiceover transcription failed.",
                details={"error": str(error)},
            ) from error

        segments: list[TranscriptSegment] = []
        complete_text: list[str] = []

        for segment in raw_segments:
            segment_text = str(segment.text or "").strip()
            if segment_text:
                complete_text.append(segment_text)
            words: list[WordTiming] = []

            for word in segment.words or ():
                clean = str(word.word or "").strip()
                if not clean:
                    continue
                probability = getattr(word, "probability", None)
                words.append(
                    WordTiming(
                        word=clean,
                        start=round(float(word.start), 3),
                        end=round(float(word.end), 3),
                        confidence=(
                            round(float(probability), 4)
                            if probability is not None
                            else None
                        ),
                    )
                )

            segments.append(
                TranscriptSegment(
                    start=round(float(segment.start), 3),
                    end=round(float(segment.end), 3),
                    text=segment_text,
                    words=tuple(words),
                )
            )

        transcript = Transcript(
            language=str(getattr(information, "language", "unknown")),
            language_probability=round(
                float(getattr(information, "language_probability", 0.0)),
                4,
            ),
            text=" ".join(complete_text),
            segments=tuple(segments),
        )
        if not transcript.words:
            raise NoSpeechError()
        return transcript

