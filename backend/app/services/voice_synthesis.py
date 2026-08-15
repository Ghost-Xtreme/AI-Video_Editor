"""Gemini-powered text-to-speech: single utterances and multi-segment voiceovers."""

from __future__ import annotations

import io
import time
import wave
from dataclasses import dataclass

from google import genai
from google.genai import errors as genai_errors
from google.genai import types

from app.config import AppSettings
from app.core.errors import AIAssistantError, AIAssistantNotConfiguredError

SAMPLE_RATE = 24000
CHANNELS = 1
SAMPLE_WIDTH_BYTES = 2

VOICE_NAMES = {
    "Zephyr", "Puck", "Charon", "Kore", "Fenrir", "Leda", "Orus", "Aoede",
    "Callirrhoe", "Autonoe", "Enceladus", "Iapetus", "Umbriel", "Algieba",
    "Despina", "Erinome", "Algenib", "Rasalgethi", "Laomedeia", "Achernar",
    "Alnilam", "Schedar", "Gacrux", "Pulcherrima", "Achird", "Zubenelgenubi",
    "Vindemiatrix", "Sadachbia", "Sadaltager", "Sulafat",
}

STYLE_INSTRUCTIONS = {
    "neutral": "in a neutral, natural tone",
    "happy": "in a happy, cheerful tone",
    "excited": "in an excited, energetic tone",
    "angry": "in an angry, frustrated tone",
    "sad": "in a sad, sorrowful tone",
    "serious": "in a serious, firm tone",
    "calm": "in a calm, soothing tone",
    "whisper": "in a soft whisper",
    "fearful": "in a fearful, nervous tone",
    "surprised": "in a surprised, astonished tone",
    "emphasis": "with strong emphasis and stress on the key words",
}

ACCENT_LABELS = {
    "neutral": None,
    "american": "a standard American",
    "british": "a British",
    "australian": "an Australian",
    "indian": "an Indian English",
    "irish": "an Irish",
    "scottish": "a Scottish",
    "south_african": "a South African",
}

MAX_SEGMENT_CHARS = 800
MAX_SEGMENTS = 60
MAX_PAUSE_MS = 5000


@dataclass(slots=True)
class VoiceoverSegment:
    text: str
    style: str = "neutral"
    accent: str = "neutral"
    pause_after_ms: int = 0


def _silence_pcm(duration_ms: int) -> bytes:
    frame_count = int(SAMPLE_RATE * (duration_ms / 1000))
    return b"\x00" * (frame_count * SAMPLE_WIDTH_BYTES * CHANNELS)


def _pcm_to_wav(pcm: bytes) -> bytes:
    buffer = io.BytesIO()
    with wave.open(buffer, "wb") as wav_file:
        wav_file.setnchannels(CHANNELS)
        wav_file.setsampwidth(SAMPLE_WIDTH_BYTES)
        wav_file.setframerate(SAMPLE_RATE)
        wav_file.writeframes(pcm)
    return buffer.getvalue()


def _resolve_voice(voice: str | None) -> str:
    return voice if voice in VOICE_NAMES else "Kore"


def _is_daily_quota_error(error: genai_errors.APIError) -> bool:
    try:
        violations = error.details["error"]["details"]
        for detail in violations:
            for violation in detail.get("violations", []):
                if "PerDay" in violation.get("quotaId", ""):
                    return True
    except (AttributeError, KeyError, TypeError):
        pass
    return False


def _build_instruction(text: str, style: str | None, accent: str | None) -> str:
    style_phrase = STYLE_INSTRUCTIONS.get(style or "neutral", STYLE_INSTRUCTIONS["neutral"])
    accent_phrase = ACCENT_LABELS.get(accent or "neutral")

    descriptor = style_phrase
    if accent_phrase:
        descriptor = f"{descriptor}, with {accent_phrase} accent"

    return f"Say the following {descriptor}: {text}"


def _extract_audio_bytes(response: object) -> bytes | None:
    for candidate in getattr(response, "candidates", None) or []:
        content = getattr(candidate, "content", None)
        for part in getattr(content, "parts", None) or []:
            inline_data = getattr(part, "inline_data", None)
            data = getattr(inline_data, "data", None)
            if data:
                return bytes(data)
    return None


class VoiceSynthesisService:
    def __init__(self, config: AppSettings):
        self._config = config
        self._client: genai.Client | None = None

    @property
    def configured(self) -> bool:
        return bool(self._config.gemini_api_key)

    def _get_client(self) -> genai.Client:
        if not self._config.gemini_api_key:
            raise AIAssistantNotConfiguredError()
        if self._client is None:
            self._client = genai.Client(api_key=self._config.gemini_api_key)
        return self._client

    def _synthesize_pcm(
        self,
        prompt: str,
        voice: str,
        retries: int = 2,
        initial_backoff: float = 2.0,
    ) -> bytes:
        client = self._get_client()
        backoff = initial_backoff

        for attempt in range(retries + 1):
            try:
                response = client.models.generate_content(
                    model=self._config.gemini_tts_model,
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        response_modalities=["AUDIO"],
                        speech_config=types.SpeechConfig(
                            voice_config=types.VoiceConfig(
                                prebuilt_voice_config=types.PrebuiltVoiceConfig(
                                    voice_name=_resolve_voice(voice)
                                )
                            )
                        ),
                    ),
                )
            except genai_errors.ClientError as error:
                if error.code in (401, 403):
                    raise AIAssistantError(
                        "The GEMINI_API_KEY is invalid or unauthorized. "
                        "Double-check the key and restart the backend.",
                    ) from error
                if error.code == 429:
                    if _is_daily_quota_error(error):
                        raise AIAssistantError(
                            "You've used up today's free Gemini voice quota "
                            "for this model (the free tier allows a small "
                            "number of text-to-speech requests per day). It "
                            "resets in about 24 hours, or you can raise the "
                            "limit by enabling billing on your Google Cloud "
                            "project at https://ai.dev/rate-limit.",
                        ) from error
                    if attempt < retries:
                        time.sleep(backoff)
                        backoff *= 2
                        continue
                    raise AIAssistantError(
                        "The voice engine is rate-limited right now. Try "
                        "again in a moment, or with fewer segments.",
                    ) from error
                raise AIAssistantError(
                    f"The voice engine returned an error: {error.message}",
                ) from error
            except genai_errors.ServerError as error:
                raise AIAssistantError(
                    "Could not reach the Gemini API. Check the backend's "
                    "internet connection.",
                ) from error

            audio = _extract_audio_bytes(response)
            if audio:
                return audio

            if attempt < retries:
                time.sleep(0.15)

        raise AIAssistantError("The voice engine did not return any audio.")

    def speak(
        self,
        *,
        text: str,
        voice: str = "Kore",
        style: str = "neutral",
        accent: str = "neutral",
    ) -> bytes:
        clipped = text.strip()[:MAX_SEGMENT_CHARS]
        prompt = _build_instruction(clipped, style, accent)
        pcm = self._synthesize_pcm(
            prompt,
            voice,
            retries=1,
            initial_backoff=0.5,
        )
        return _pcm_to_wav(pcm)

    def synthesize_voiceover(
        self,
        *,
        segments: list[VoiceoverSegment],
        voice: str = "Kore",
    ) -> bytes:
        usable = [item for item in segments if item.text.strip()][:MAX_SEGMENTS]
        if not usable:
            raise AIAssistantError("Add at least one segment of narration text.")

        pcm_parts: list[bytes] = []

        for index, segment in enumerate(usable):
            if index > 0:
                time.sleep(0.4)

            clipped = segment.text.strip()[:MAX_SEGMENT_CHARS]
            prompt = _build_instruction(clipped, segment.style, segment.accent)
            pcm_parts.append(self._synthesize_pcm(prompt, voice))

            pause_ms = max(0, min(segment.pause_after_ms, MAX_PAUSE_MS))
            if pause_ms:
                pcm_parts.append(_silence_pcm(pause_ms))

        return _pcm_to_wav(b"".join(pcm_parts))
