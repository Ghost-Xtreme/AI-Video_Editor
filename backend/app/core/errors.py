"""Application-specific errors translated into HTTP responses."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any


@dataclass(slots=True)
class EditorError(Exception):
    message: str
    status_code: int = 500
    code: str = "editor_error"
    details: Any = None

    def __str__(self) -> str:
        return self.message


class ValidationError(EditorError):
    def __init__(self, message: str, details: Any = None):
        super().__init__(
            message=message,
            status_code=400,
            code="validation_error",
            details=details,
        )


class DependencyError(EditorError):
    def __init__(self, message: str, details: Any = None):
        super().__init__(
            message=message,
            status_code=500,
            code="missing_dependency",
            details=details,
        )


class ProbeError(EditorError):
    def __init__(self, message: str, details: Any = None):
        super().__init__(
            message=message,
            status_code=422,
            code="media_probe_failed",
            details=details,
        )


class TranscriptionError(EditorError):
    def __init__(self, message: str, details: Any = None):
        super().__init__(
            message=message,
            status_code=500,
            code="transcription_failed",
            details=details,
        )


class NoSpeechError(EditorError):
    def __init__(self):
        super().__init__(
            message="No speech was detected in the voiceover.",
            status_code=400,
            code="no_speech_detected",
        )


class RenderError(EditorError):
    def __init__(self, message: str, details: Any = None):
        super().__init__(
            message=message,
            status_code=500,
            code="render_failed",
            details=details,
        )


class JobCancelledError(EditorError):
    def __init__(self):
        super().__init__(
            message="The render job was cancelled.",
            status_code=409,
            code="job_cancelled",
        )


class AIAssistantError(EditorError):
    def __init__(self, message: str, details: Any = None):
        super().__init__(
            message=message,
            status_code=502,
            code="ai_assistant_failed",
            details=details,
        )


class AIAssistantNotConfiguredError(EditorError):
    def __init__(self):
        super().__init__(
            message=(
                "The AI assistant is not configured. Set the GEMINI_API_KEY "
                "environment variable on the backend and restart it."
            ),
            status_code=503,
            code="ai_assistant_not_configured",
        )


class LocalVoiceUnavailableError(EditorError):
    def __init__(self, message: str, details: Any = None):
        super().__init__(
            message=message,
            status_code=503,
            code="local_voice_unavailable",
            details=details,
        )


class LocalVoiceSynthesisError(EditorError):
    def __init__(self, message: str, details: Any = None):
        super().__init__(
            message=message,
            status_code=500,
            code="local_voice_synthesis_failed",
            details=details,
        )


class UnauthorizedError(EditorError):
    def __init__(self, message: str = "You need to sign in to do that."):
        super().__init__(
            message=message,
            status_code=401,
            code="unauthorized",
        )


class OAuthNotConfiguredError(EditorError):
    def __init__(self, provider: str):
        super().__init__(
            message=(
                f"Sign-in with {provider.capitalize()} isn't configured on "
                "this backend yet."
            ),
            status_code=503,
            code="oauth_not_configured",
        )


class NotFoundError(EditorError):
    def __init__(self, message: str = "Not found."):
        super().__init__(
            message=message,
            status_code=404,
            code="not_found",
        )
