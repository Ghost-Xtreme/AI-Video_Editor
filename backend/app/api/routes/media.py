"""Upload and transcription endpoints retained for frontend compatibility."""

from __future__ import annotations

from fastapi import APIRouter, Depends, File, UploadFile
from fastapi.concurrency import run_in_threadpool

from app.api.dependencies import ServiceContainer, get_container


router = APIRouter(tags=["Media"])


@router.post("/upload")
async def upload_files(
    video: UploadFile = File(...),
    voiceover: UploadFile | None = File(default=None),
    container: ServiceContainer = Depends(get_container),
) -> dict:
    workspace = container.storage.create_job()
    try:
        video_path = await container.storage.save_upload(
            video,
            workspace,
            "video",
        )
        voiceover_path = None
        if voiceover is not None:
            voiceover_path = await container.storage.save_upload(
                voiceover,
                workspace,
                "voiceover",
            )

        # Move files to persistent uploads only after every supplied file has
        # passed validation, avoiding a partial upload when voiceover fails.
        saved_video = container.storage.persist_uploaded_file(
            video_path,
            video.filename or "video.mp4",
            "video",
        )
        saved_voiceover = None
        if voiceover is not None and voiceover_path is not None:
            saved_voiceover = container.storage.persist_uploaded_file(
                voiceover_path,
                voiceover.filename or "voiceover.wav",
                "voiceover",
            )

        return {
            "message": "Files uploaded successfully!",
            "video": saved_video.name,
            "voiceover": saved_voiceover.name if saved_voiceover else None,
        }
    finally:
        workspace.cleanup()


@router.post("/transcribe")
async def transcribe_voiceover(
    voiceover: UploadFile = File(...),
    container: ServiceContainer = Depends(get_container),
) -> dict:
    workspace = container.storage.create_job()
    try:
        voiceover_path = await container.storage.save_upload(
            voiceover,
            workspace,
            "voiceover",
        )
        container.probe.require_audio(voiceover_path)
        transcript = await run_in_threadpool(
            container.transcription.transcribe,
            voiceover_path,
        )
        return {
            "message": "Voiceover transcribed successfully!",
            **transcript.to_dict(),
        }
    finally:
        workspace.cleanup()
