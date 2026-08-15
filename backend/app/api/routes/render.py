"""Synchronous file-response render endpoints used by the React frontend."""

from __future__ import annotations

import logging
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, UploadFile
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import FileResponse
from starlette.background import BackgroundTask

from app.api.dependencies import ServiceContainer, get_container
from app.services.storage import JobWorkspace, cleanup_workspace
from app.editing.overlays import parse_overlay_plan


logger = logging.getLogger(__name__)
router = APIRouter(tags=["Rendering"])


async def _render_request(
    *,
    videos: list[UploadFile],
    voiceover: UploadFile,
    command: str,
    timeline_assets: list[UploadFile],
    timeline_plan: str,
    container: ServiceContainer,
    force_captions: bool | None,
) -> FileResponse:
    workspace: JobWorkspace = container.storage.create_job()
    container.storage.create_artifact_paths(workspace)

    try:
        if not videos:
            from app.core.errors import ValidationError

            raise ValidationError("Select at least one source video.")
        if len(videos) > 20:
            from app.core.errors import ValidationError

            raise ValidationError("A project can contain at most 20 source videos.")

        video_paths: list[Path] = []
        for index, upload in enumerate(videos):
            video_paths.append(
                await container.storage.save_upload(
                    upload,
                    workspace,
                    f"video-{index}",
                )
            )
        voiceover_path = await container.storage.save_upload(
            voiceover,
            workspace,
            "voiceover",
        )
        asset_paths: list[Path] = []
        for index, upload in enumerate(timeline_assets):
            asset_paths.append(
                await container.storage.save_timeline_asset(
                    upload,
                    workspace,
                    index,
                )
            )
        overlays = parse_overlay_plan(timeline_plan, asset_paths)
        result = await run_in_threadpool(
            container.orchestrator.render,
            workspace,
            video_paths,
            voiceover_path,
            command,
            force_captions=force_captions,
            overlays=overlays,
        )

        # FileResponse streams the MP4. Cleanup runs only after the response has
        # finished, preventing Windows from deleting an open file too early.
        background = None
        if not container.config.keep_completed_jobs:
            background = BackgroundTask(cleanup_workspace, workspace)

        return FileResponse(
            path=result.output_path,
            media_type="video/mp4",
            filename=f"ai-edited-{result.settings.mode.value}-{result.job_id}.mp4",
            background=background,
            headers={
                "X-Editor-Job-Id": result.job_id,
                "X-Editor-Mode": result.settings.mode.value,
            },
        )
    except Exception:
        if not container.config.keep_failed_jobs:
            workspace.cleanup()
        logger.exception("Render job %s failed", workspace.job_id)
        raise


@router.post("/render-with-captions", response_class=FileResponse)
async def render_with_captions(
    voiceover: UploadFile = File(...),
    video: UploadFile | None = File(default=None),
    videos: list[UploadFile] | None = File(default=None),
    timeline_assets: list[UploadFile] | None = File(default=None),
    timeline_plan: str = Form(default="[]"),
    command: str = Form(default=""),
    container: ServiceContainer = Depends(get_container),
) -> FileResponse:
    return await _render_request(
        videos=list(videos or ([video] if video is not None else [])),
        voiceover=voiceover,
        command=command,
        timeline_assets=list(timeline_assets or []),
        timeline_plan=timeline_plan,
        container=container,
        force_captions=None,
    )


@router.post("/render", response_class=FileResponse)
async def render_without_forced_captions(
    voiceover: UploadFile = File(...),
    video: UploadFile | None = File(default=None),
    videos: list[UploadFile] | None = File(default=None),
    timeline_assets: list[UploadFile] | None = File(default=None),
    timeline_plan: str = Form(default="[]"),
    command: str = Form(default=""),
    container: ServiceContainer = Depends(get_container),
) -> FileResponse:
    # Compatibility endpoint: the older backend always rendered this route
    # without captions regardless of command wording.
    return await _render_request(
        videos=list(videos or ([video] if video is not None else [])),
        voiceover=voiceover,
        command=command,
        timeline_assets=list(timeline_assets or []),
        timeline_plan=timeline_plan,
        container=container,
        force_captions=False,
    )
