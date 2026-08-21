"""Local Kokoro voice endpoints served by the primary backend."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends
from fastapi.responses import Response
from pydantic import BaseModel, Field

from app.api.dependencies import ServiceContainer, get_container
from app.services.local_voice import MAX_SPEED, MAX_TEXT_CHARS, MIN_SPEED

router = APIRouter(prefix="/voice", tags=["Voice"])
ContainerDependency = Annotated[ServiceContainer, Depends(get_container)]


class LocalVoiceRequest(BaseModel):
    text: str = Field(min_length=1, max_length=MAX_TEXT_CHARS)
    voice: str = Field(default="af_heart", min_length=1, max_length=40)
    speed: float = Field(default=1.0, ge=MIN_SPEED, le=MAX_SPEED)


@router.get("/status")
def local_voice_status(
    container: ContainerDependency,
) -> dict[str, object]:
    return container.local_voice.status()


@router.post("/tts")
def local_voice_tts(
    payload: LocalVoiceRequest,
    container: ContainerDependency,
) -> Response:
    audio = container.local_voice.synthesize(
        text=payload.text,
        voice=payload.voice,
        speed=payload.speed,
    )
    return Response(
        content=audio,
        media_type="audio/wav",
        headers={
            "Cache-Control": "no-store",
            "Content-Disposition": 'inline; filename="aynx-voice.wav"',
        },
    )
