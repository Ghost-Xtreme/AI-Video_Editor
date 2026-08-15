"""Gemini-powered chat assistant that can propose editor settings."""

from __future__ import annotations

import logging
from dataclasses import dataclass, field
from pathlib import Path

from google import genai
from google.genai import errors as genai_errors
from google.genai import types

from app.config import AppSettings
from app.core.errors import AIAssistantError, AIAssistantNotConfiguredError
from app.services.frame_sampling import extract_frames
from app.services.media_probe import MediaProbeService

logger = logging.getLogger(__name__)

CONFIGURE_TOOL_NAME = "configure_video_edit"

CONFIGURE_TOOL_SCHEMA = {
        "type": "object",
        "properties": {
            "captions": {
                "type": "object",
                "properties": {
                    "enabled": {"type": "boolean"},
                    "color": {
                        "type": "string",
                        "enum": [
                            "yellow",
                            "white",
                            "green",
                            "blue",
                            "red",
                            "pink",
                            "orange",
                            "purple",
                        ],
                    },
                    "size": {
                        "type": "string",
                        "enum": ["small", "medium", "large"],
                    },
                    "position": {
                        "type": "string",
                        "enum": ["top", "center", "bottom"],
                    },
                    "textCase": {
                        "type": "string",
                        "enum": ["upper", "title", "lower"],
                    },
                    "wordsPerCaption": {
                        "type": "integer",
                        "minimum": 2,
                        "maximum": 6,
                    },
                },
                "additionalProperties": False,
            },
            "cuts": {
                "type": "object",
                "properties": {
                    "enabled": {"type": "boolean"},
                    "intensity": {
                        "type": "string",
                        "enum": ["gentle", "balanced", "aggressive"],
                    },
                },
                "additionalProperties": False,
            },
            "motion": {
                "type": "object",
                "properties": {
                    "zoomsEnabled": {"type": "boolean"},
                    "zoomIntensity": {
                        "type": "string",
                        "enum": ["gentle", "balanced", "aggressive"],
                    },
                },
                "additionalProperties": False,
            },
            "canvas": {
                "type": "object",
                "properties": {
                    "blurredBackground": {"type": "boolean"},
                },
                "additionalProperties": False,
            },
            "output": {
                "type": "object",
                "properties": {
                    "quality": {
                        "type": "string",
                        "enum": ["quick", "standard", "high"],
                    },
                    "duration": {
                        "type": "number",
                        "minimum": 1,
                        "maximum": 600,
                        "description": "Maximum output length in seconds.",
                    },
                },
                "additionalProperties": False,
            },
        },
        "additionalProperties": False,
}

SYSTEM_PROMPT = """You are the built-in AI editing assistant inside AYNX \
Video Editing AI, a local video editor. You help the user decide how their \
video should be edited by chatting with them in plain language.

You may be shown a few frames extracted from the user's source video - use \
them to understand the footage.

If a REFERENCE VIDEO ANALYSIS block is included, it describes the editing \
style of a video the user uploaded as inspiration (pacing, captions, cuts, \
zooms, transitions, color). It does NOT describe the user's own footage. \
When the user asks to match the reference ("make it like the reference", \
"use its caption style", "follow its pacing"), use that analysis to choose \
settings via the configure_video_edit tool - never suggest copying the \
reference's actual content, only its editing characteristics.

When the user asks for a specific editing change (captions, colors, pacing, \
zooms, aspect ratio, quality, duration), call the configure_video_edit tool \
with only the fields they want changed. Keep your reply short and \
conversational - the tool call is what actually applies the change, so \
don't repeat the settings back as a list. If the user is just asking a \
question or chatting, reply normally without calling the tool."""

VOICE_SYSTEM_PROMPT = f"""{SYSTEM_PROMPT}

This is a live voice conversation. Reply in the same language as the user. \
Use no more than two short sentences so the answer can be spoken immediately."""


@dataclass(slots=True)
class AIAssistantReply:
    reply: str
    settings_patch: dict | None = field(default=None)


class AIAssistantService:
    def __init__(self, config: AppSettings, probe: MediaProbeService):
        self._config = config
        self._probe = probe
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

    def extract_frames(self, video_path: Path, count: int) -> list[bytes]:
        return extract_frames(self._probe, video_path, count)

    def chat(
        self,
        *,
        message: str,
        history: list[dict],
        frames: list[bytes],
        reference_context: str | None = None,
        concise: bool = False,
    ) -> AIAssistantReply:
        client = self._get_client()

        contents: list[types.Content] = []

        for item in history:
            text = item.get("content", "")
            if not text:
                continue
            role = "model" if item.get("role") == "assistant" else "user"
            contents.append(
                types.Content(role=role, parts=[types.Part.from_text(text=text)])
            )

        turn_parts: list[types.Part] = []
        if reference_context:
            turn_parts.append(types.Part.from_text(text=reference_context))
        turn_parts.extend(
            types.Part.from_bytes(data=frame, mime_type="image/jpeg")
            for frame in frames
        )
        turn_parts.append(types.Part.from_text(text=message))
        contents.append(types.Content(role="user", parts=turn_parts))

        tools = None
        if not concise:
            tools = [
                types.Tool(
                    function_declarations=[
                        types.FunctionDeclaration(
                            name=CONFIGURE_TOOL_NAME,
                            description=(
                                "Apply a batch of editor settings the user asked for. "
                                "Only include the fields the user actually wants "
                                "changed - omit everything else so existing settings "
                                "are left alone. Field names match the editor's own "
                                "settings panel exactly."
                            ),
                            parameters_json_schema=CONFIGURE_TOOL_SCHEMA,
                        )
                    ]
                )
            ]

        try:
            response = client.models.generate_content(
                model=self._config.gemini_model,
                contents=contents,
                config=types.GenerateContentConfig(
                    system_instruction=(
                        VOICE_SYSTEM_PROMPT if concise else SYSTEM_PROMPT
                    ),
                    tools=tools,
                    max_output_tokens=192 if concise else 1024,
                ),
            )
        except genai_errors.ClientError as error:
            if error.code in (401, 403):
                raise AIAssistantError(
                    "The GEMINI_API_KEY is invalid or unauthorized. "
                    "Double-check the key and restart the backend.",
                ) from error
            if error.code == 429:
                raise AIAssistantError(
                    "The AI assistant is rate-limited right now. Try again "
                    "in a moment.",
                ) from error
            raise AIAssistantError(
                f"The AI assistant returned an error: {error.message}",
            ) from error
        except genai_errors.ServerError as error:
            raise AIAssistantError(
                "Could not reach the Gemini API. Check the backend's "
                "internet connection.",
            ) from error

        reply_parts: list[str] = []
        settings_patch: dict | None = None

        candidate = response.candidates[0] if response.candidates else None
        parts = candidate.content.parts if candidate and candidate.content else []

        for part in parts or []:
            if part.text:
                reply_parts.append(part.text)
            elif part.function_call and part.function_call.name == CONFIGURE_TOOL_NAME:
                settings_patch = dict(part.function_call.args or {})

        reply_text = " ".join(part.strip() for part in reply_parts if part.strip())

        if not reply_text:
            reply_text = (
                "Done - I've updated the settings accordingly."
                if settings_patch
                else "I'm not sure how to help with that yet."
            )

        return AIAssistantReply(reply=reply_text, settings_patch=settings_patch)
