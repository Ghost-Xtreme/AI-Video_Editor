"""Pydantic API contracts."""

from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field


class CommandRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    command: str = Field(default="", max_length=5000)


class CommandParseResponse(BaseModel):
    mode: str
    settings: dict


class HealthResponse(BaseModel):
    status: str
    version: str
    ffmpeg: bool
    ffprobe: bool
    whisper_loaded: bool

