"""Root, health, capabilities, and command-inspection endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from app import __version__
from app.api.dependencies import ServiceContainer, get_container
from app.api.schemas import CommandParseResponse, CommandRequest, HealthResponse
from app.editing.profiles import capabilities
from app.services.dependencies import dependency_report


router = APIRouter(tags=["Information"])


@router.get("/")
def home(container: ServiceContainer = Depends(get_container)) -> dict:
    return {
        "message": "AYNX Video Editing AI backend is running!",
        "status": "success",
        "version": __version__,
        "pipelines": ["short", "long", "square"],
        "docs": "/docs",
    }


@router.get("/health", response_model=HealthResponse)
def health(container: ServiceContainer = Depends(get_container)) -> dict:
    report = dependency_report()
    binary_health = (
        report["ffmpeg"]["available"] and report["ffprobe"]["available"]
    )
    return {
        "status": "healthy" if binary_health else "degraded",
        "version": __version__,
        "ffmpeg": report["ffmpeg"]["available"],
        "ffprobe": report["ffprobe"]["available"],
        "whisper_loaded": container.transcription.loaded,
    }


@router.get("/dependencies")
def dependencies() -> dict:
    return dependency_report()


@router.get("/capabilities")
def editor_capabilities() -> dict:
    return capabilities()


@router.get("/command-examples")
def command_examples() -> dict:
    return {
        "examples": [
            "Create a vertical 9:16 short video with large yellow uppercase captions at center with 3 words per caption.",
            "Create a landscape horizontal 16:9 long video and keep the full duration.",
            "Use aggressive tight jump cuts and aggressive strong punch zooms.",
            "Remove pauses and add automatic jump cuts with dynamic punch zooms.",
            "Remove long pauses and use subtle dynamic zooms.",
            "Use small white title case captions at bottom with 5 words per caption.",
            "Make a square video with pink lowercase captions.",
            "Limit the final video to 30 seconds and render in high quality.",
            "Keep pauses, do not add automatic zooms, and render without captions.",
            "Use a clean black background when padding is required.",
        ]
    }


@router.post("/parse-command", response_model=CommandParseResponse)
def parse_command(
    payload: CommandRequest,
    container: ServiceContainer = Depends(get_container),
) -> dict:
    parsed = container.parser.parse(payload.command)
    return {
        "mode": parsed.mode.value,
        "settings": parsed.to_public_dict(),
    }

