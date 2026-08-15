"""Shared speech-aware pipeline stages."""

from __future__ import annotations

from abc import ABC, abstractmethod
import logging

from app.core.errors import NoSpeechError, RenderError
from app.domain import VideoMode
from app.editing.captions import AssCaptionBuilder
from app.editing.timeline import TimelinePlanner
from app.rendering.context import RenderContext
from app.rendering.ffmpeg import FfmpegRenderer
from app.services.media_probe import MediaProbeService
from app.services.transcription import TranscriptionService


logger = logging.getLogger(__name__)


class BaseVideoPipeline(ABC):
    mode: VideoMode

    def __init__(
        self,
        probe: MediaProbeService,
        transcription: TranscriptionService,
        renderer: FfmpegRenderer,
        timeline: TimelinePlanner | None = None,
        captions: AssCaptionBuilder | None = None,
    ):
        self.probe = probe
        self.transcription = transcription
        self.renderer = renderer
        self.timeline = timeline or TimelinePlanner()
        self.captions = captions or AssCaptionBuilder()

    def execute(self, context: RenderContext) -> RenderContext:
        self.prepare_mode(context)
        self._calculate_initial_duration(context)
        self._transcribe_when_needed(context)
        self._apply_jump_cuts(context)
        self._apply_duration_limit(context)
        self._plan_motion(context)
        self._create_captions(context)
        self._render(context)
        return context

    @abstractmethod
    def prepare_mode(self, context: RenderContext) -> None:
        """Apply mode-specific safety and canvas decisions."""

    def _calculate_initial_duration(self, context: RenderContext) -> None:
        context.final_duration = min(
            context.video_info.duration,
            context.voiceover_info.duration,
        )
        context.diagnostics["source_duration"] = context.final_duration

    def _transcribe_when_needed(self, context: RenderContext) -> None:
        if not context.settings.needs_transcript:
            return
        context.transcript = self.transcription.transcribe(
            context.source_voiceover
        )
        context.diagnostics["transcript_words"] = len(context.transcript.words)

    def _apply_jump_cuts(self, context: RenderContext) -> None:
        if not context.settings.cuts.enabled:
            return
        if context.transcript is None or not context.transcript.words:
            raise NoSpeechError()

        intervals = self.timeline.build_speech_intervals(
            context.transcript.words,
            context.settings.cuts,
            maximum_duration=context.final_duration,
        )
        if not intervals:
            raise RenderError("No usable speech intervals remained after analysis.")

        workspace = context.workspace
        assert workspace.cut_media is not None
        cut_script = workspace.path("jump-cuts.txt")
        self.renderer.create_jump_cut_media(
            context.source_video,
            context.source_voiceover,
            intervals,
            workspace.cut_media,
            cut_script,
        )
        context.intervals = intervals
        context.transcript = self.timeline.retime_transcript(
            context.transcript,
            intervals,
        )
        context.overlays = self.timeline.retime_overlays(
            context.overlays,
            intervals,
        )
        context.active_video = workspace.cut_media
        context.active_audio = workspace.cut_media
        context.final_duration = self.timeline.output_duration(intervals)
        context.diagnostics["cut_count"] = max(0, len(intervals) - 1)
        context.diagnostics["speech_sections"] = len(intervals)
        context.diagnostics["duration_after_cuts"] = context.final_duration

    def _apply_duration_limit(self, context: RenderContext) -> None:
        limit = context.settings.output.duration_limit
        if limit is not None:
            context.final_duration = min(context.final_duration or limit, limit)
        context.diagnostics["final_duration"] = context.final_duration

    def _plan_motion(self, context: RenderContext) -> None:
        if not context.settings.zooms.enabled:
            return
        if context.transcript is None:
            raise NoSpeechError()
        context.zoom_events = self.timeline.select_zoom_events(
            context.transcript.words,
            context.settings.zooms,
            maximum_duration=context.final_duration,
        )
        context.diagnostics["zoom_count"] = len(context.zoom_events)

    def _create_captions(self, context: RenderContext) -> None:
        if not context.settings.captions.enabled:
            return
        if context.transcript is None:
            raise NoSpeechError()
        assert context.workspace.captions is not None

        words = self.timeline.trim_words(
            context.transcript.words,
            context.final_duration,
        )
        context.captions_path = self.captions.build(
            words,
            context.workspace.captions,
            context.settings.captions,
            context.settings.canvas.width,
            context.settings.canvas.height,
        )
        context.diagnostics["caption_words"] = len(words)

    def _render(self, context: RenderContext) -> None:
        workspace = context.workspace
        assert workspace.output_video is not None
        assert workspace.filter_script is not None
        self.renderer.render_final(
            video_path=context.active_video,
            audio_path=context.active_audio,
            output_path=workspace.output_video,
            settings=context.settings,
            zoom_events=context.zoom_events,
            filter_script_path=workspace.filter_script,
            captions_path=context.captions_path,
            final_duration=context.final_duration,
            overlays=context.overlays,
            input_is_preformatted=context.input_is_preformatted,
        )
