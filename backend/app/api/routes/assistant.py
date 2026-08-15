"""Chat and voice endpoints backed by Gemini."""

from __future__ import annotations

import json
import logging

from fastapi import APIRouter, Depends, File, Form, UploadFile
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import Response
from pydantic import BaseModel, Field

from app.api.dependencies import ServiceContainer, get_container
from app.core.errors import AIAssistantNotConfiguredError
from app.services.reference_analysis import build_reference_context
from app.services.voice_synthesis import VoiceoverSegment

logger = logging.getLogger(__name__)
router = APIRouter(tags=["Assistant"])

MAX_HISTORY_TURNS = 12


class VoiceoverSegmentRequest(BaseModel):
    text: str
    style: str = "neutral"
    accent: str = "neutral"
    pause_after_ms: int = Field(default=0, ge=0, le=5000)


class VoiceoverRequest(BaseModel):
    segments: list[VoiceoverSegmentRequest]
    voice: str = "Kore"


@router.get("/assistant/status")
def assistant_status(
    container: ServiceContainer = Depends(get_container),
) -> dict:
    return {"configured": container.assistant.configured}


@router.post("/assistant/chat")
async def assistant_chat(
    message: str = Form(...),
    history: str = Form(default="[]"),
    concise: bool = Form(default=False),
    video: UploadFile | None = File(default=None),
    reference_id: str | None = Form(default=None),
    container: ServiceContainer = Depends(get_container),
) -> dict:
    if not container.assistant.configured:
        raise AIAssistantNotConfiguredError()

    reference_context = None
    if reference_id:
        entry = container.reference_store.get(reference_id)
        if entry and entry.profile and entry.status == "analyzed":
            reference_context = build_reference_context(entry.profile)

    try:
        history_items = json.loads(history)
    except (TypeError, ValueError):
        history_items = []

    chat_history = [
        {"role": item.get("role", "user"), "content": item.get("text", "")}
        for item in history_items
        if isinstance(item, dict) and item.get("text")
    ][-MAX_HISTORY_TURNS:]

    frames: list[bytes] = []

    if video is not None:
        workspace = container.storage.create_job()
        try:
            video_path = await container.storage.save_upload(
                video,
                workspace,
                "video",
            )
            frames = await run_in_threadpool(
                container.assistant.extract_frames,
                video_path,
                container.config.assistant_frame_count,
            )
        finally:
            workspace.cleanup()

    reply = await run_in_threadpool(
        container.assistant.chat,
        message=message,
        history=chat_history,
        frames=frames,
        reference_context=reference_context,
        concise=concise,
    )

    return {"reply": reply.reply, "settings_patch": reply.settings_patch}


@router.post("/assistant/speak")
def assistant_speak(
    text: str = Form(...),
    voice: str = Form(default="Kore"),
    style: str = Form(default="neutral"),
    accent: str = Form(default="neutral"),
    container: ServiceContainer = Depends(get_container),
) -> Response:
    if not container.voice.configured:
        raise AIAssistantNotConfiguredError()

    audio = container.voice.speak(text=text, voice=voice, style=style, accent=accent)
    return Response(content=audio, media_type="audio/wav")


@router.post("/assistant/voiceover")
def assistant_voiceover(
    payload: VoiceoverRequest,
    container: ServiceContainer = Depends(get_container),
) -> Response:
    if not container.voice.configured:
        raise AIAssistantNotConfiguredError()

    segments = [
        VoiceoverSegment(
            text=item.text,
            style=item.style,
            accent=item.accent,
            pause_after_ms=item.pause_after_ms,
        )
        for item in payload.segments
    ]

    audio = container.voice.synthesize_voiceover(segments=segments, voice=payload.voice)
    return Response(content=audio, media_type="audio/wav")
