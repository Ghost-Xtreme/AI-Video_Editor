"""Lazy, in-process Kokoro speech synthesis for the local Voice Studio."""

from __future__ import annotations

import importlib.util
import io
from pathlib import Path
from threading import Lock
from typing import Any

from app.config import AppSettings
from app.core.errors import (
    LocalVoiceSynthesisError,
    LocalVoiceUnavailableError,
    ValidationError,
)

KOKORO_MODEL_FILENAME = "kokoro-v1.0.int8.onnx"
KOKORO_VOICES_FILENAME = "voices-v1.0.bin"
KOKORO_LANGUAGE = "en-us"
KOKORO_VOICES = frozenset(
    {
        "af_heart",
        "af_bella",
        "af_nicole",
        "af_sarah",
        "am_adam",
        "am_michael",
    }
)
MIN_SPEED = 0.5
MAX_SPEED = 2.0
MAX_TEXT_CHARS = 20_000


def _load_kokoro_model(model_path: Path, voices_path: Path) -> Any:
    from kokoro_onnx import Kokoro

    return Kokoro(str(model_path), str(voices_path))


def _encode_wav(samples: Any, sample_rate: int) -> bytes:
    import soundfile as sf

    buffer = io.BytesIO()
    sf.write(buffer, samples, sample_rate, format="WAV")
    return buffer.getvalue()


class LocalVoiceService:
    """Own one reusable Kokoro model and serialize access to its ONNX session."""

    def __init__(self, config: AppSettings):
        self._model_path = config.backend_root / KOKORO_MODEL_FILENAME
        self._voices_path = config.backend_root / KOKORO_VOICES_FILENAME
        self._model: Any | None = None
        self._lock = Lock()

    @property
    def loaded(self) -> bool:
        return self._model is not None

    def _missing_requirements(self) -> list[str]:
        missing: list[str] = []
        if not self._model_path.is_file():
            missing.append(KOKORO_MODEL_FILENAME)
        if not self._voices_path.is_file():
            missing.append(KOKORO_VOICES_FILENAME)
        if importlib.util.find_spec("kokoro_onnx") is None:
            missing.append("kokoro-onnx package")
        if importlib.util.find_spec("soundfile") is None:
            missing.append("soundfile package")
        return missing

    def status(self) -> dict[str, object]:
        missing = self._missing_requirements()
        return {
            "status": "ready" if not missing else "unavailable",
            "available": not missing,
            "loaded": self.loaded,
            "service": "Kokoro",
            "missing": missing,
        }

    def _require_model(self) -> Any:
        if self._model is not None:
            return self._model

        missing = self._missing_requirements()
        if missing:
            raise LocalVoiceUnavailableError(
                "Local voice generation is unavailable. Install or restore: "
                + ", ".join(missing)
                + ".",
                details={"missing": missing},
            )

        try:
            self._model = _load_kokoro_model(self._model_path, self._voices_path)
        except Exception as error:
            raise LocalVoiceUnavailableError(
                "The local Kokoro voice model could not be loaded.",
                details={"reason": str(error)},
            ) from error
        return self._model

    def synthesize(self, *, text: str, voice: str, speed: float) -> bytes:
        cleaned_text = text.strip()
        if not cleaned_text:
            raise ValidationError("Add narration text before generating speech.")
        if len(cleaned_text) > MAX_TEXT_CHARS:
            raise ValidationError(
                f"Narration is too long. Use at most {MAX_TEXT_CHARS:,} characters."
            )
        if voice not in KOKORO_VOICES:
            raise ValidationError("Choose a supported Kokoro voice.")
        if not MIN_SPEED <= speed <= MAX_SPEED:
            raise ValidationError(
                f"Voice speed must be between {MIN_SPEED:.1f} and {MAX_SPEED:.1f}."
            )

        with self._lock:
            model = self._require_model()
            try:
                samples, sample_rate = model.create(
                    cleaned_text,
                    voice=voice,
                    speed=speed,
                    lang=KOKORO_LANGUAGE,
                )
                audio = _encode_wav(samples, sample_rate)
            except (LocalVoiceUnavailableError, ValidationError):
                raise
            except Exception as error:
                raise LocalVoiceSynthesisError(
                    "Kokoro could not generate this voiceover.",
                    details={"reason": str(error)},
                ) from error

        if len(audio) <= 44 or not audio.startswith(b"RIFF"):
            raise LocalVoiceSynthesisError(
                "Kokoro returned an invalid or empty WAV file."
            )
        return audio
