"""Render job orchestration and mode-specific pipeline selection."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

from app.config import AppSettings
from app.domain import EditSettings, TimelineOverlay, VideoMode
from app.editing.command_parser import CommandParser
from app.rendering.context import RenderContext
from app.rendering.ffmpeg import FfmpegRenderer
from app.rendering.pipelines import (
    LongVideoPipeline,
    ShortVideoPipeline,
    SquareVideoPipeline,
)
from app.services.media_probe import MediaProbeService
from app.services.storage import JobWorkspace
from app.services.transcription import TranscriptionService


@dataclass(slots=True, frozen=True)
class RenderResult:
    job_id: str
    output_path: Path
    settings: EditSettings
    diagnostics: dict


class RenderOrchestrator:
    def __init__(
        self,
        config: AppSettings,
        parser: CommandParser | None = None,
        probe: MediaProbeService | None = None,
        transcription: TranscriptionService | None = None,
        renderer: FfmpegRenderer | None = None,
    ):
        self.config = config
        self.parser = parser or CommandParser()
        self.probe = probe or MediaProbeService(config)
        self.transcription = transcription or TranscriptionService(config)
        self.renderer = renderer or FfmpegRenderer(config)

        common = {
            "probe": self.probe,
            "transcription": self.transcription,
            "renderer": self.renderer,
        }
        self.pipelines = {
            VideoMode.SHORT: ShortVideoPipeline(**common),
            VideoMode.LONG: LongVideoPipeline(**common),
            VideoMode.SQUARE: SquareVideoPipeline(**common),
        }

    def render(
        self,
        workspace: JobWorkspace,
        video_paths: list[Path],
        voiceover_path: Path,
        command: str,
        *,
        force_captions: bool | None = None,
        overlays: list[TimelineOverlay] | None = None,
    ) -> RenderResult:
        edit_settings = self.parser.parse(command)
        if force_captions is not None:
            edit_settings.captions.enabled = force_captions

        if not video_paths:
            raise ValueError("At least one source video is required.")

        input_is_preformatted = len(video_paths) > 1
        video_path = video_paths[0]
        if input_is_preformatted:
            assert workspace.joined_video is not None
            join_script = workspace.path("join-source-videos.txt")
            video_path = self.renderer.concatenate_videos(
                video_paths=video_paths,
                output_path=workspace.joined_video,
                settings=edit_settings,
                script_path=join_script,
            )

        video_info = self.probe.require_video(video_path)
        audio_info = self.probe.require_audio(voiceover_path)
        context = RenderContext(
            workspace=workspace,
            settings=edit_settings,
            source_video=video_path,
            source_voiceover=voiceover_path,
            video_info=video_info,
            voiceover_info=audio_info,
            active_video=video_path,
            active_audio=voiceover_path,
            overlays=list(overlays or []),
            input_is_preformatted=input_is_preformatted,
        )
        pipeline = self.pipelines[edit_settings.mode]
        pipeline.execute(context)
        assert workspace.output_video is not None

        return RenderResult(
            job_id=workspace.job_id,
            output_path=workspace.output_video,
            settings=edit_settings,
            diagnostics=context.diagnostics,
        )
