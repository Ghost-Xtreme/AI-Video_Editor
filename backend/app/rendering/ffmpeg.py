"""FFmpeg execution for jump cuts and final encoding."""

from __future__ import annotations

from pathlib import Path

from app.config import AppSettings
from app.core.errors import RenderError
from app.domain import EditSettings, SpeechInterval, TimelineOverlay, ZoomEvent
from app.rendering.filter_graph import FilterGraphBuilder
from app.services.dependencies import verify_media_binaries
from app.services.process import run_process


class FfmpegRenderer:
    def __init__(self, config: AppSettings):
        self.config = config
        self.filter_builder = FilterGraphBuilder()

    def create_jump_cut_media(
        self,
        video_path: Path,
        voiceover_path: Path,
        intervals: list[SpeechInterval],
        output_path: Path,
        script_path: Path,
    ) -> Path:
        verify_media_binaries()
        if not intervals:
            raise RenderError("No usable spoken sections were found for jump cuts.")

        filter_lines: list[str] = []
        concat_inputs: list[str] = []
        for index, interval in enumerate(intervals):
            filter_lines.append(
                f"[0:v]trim=start={interval.start:.3f}:end={interval.end:.3f},"
                f"setpts=PTS-STARTPTS[v{index}]"
            )
            filter_lines.append(
                f"[1:a]atrim=start={interval.start:.3f}:end={interval.end:.3f},"
                f"asetpts=PTS-STARTPTS[a{index}]"
            )
            concat_inputs.append(f"[v{index}][a{index}]")

        filter_lines.append(
            "".join(concat_inputs)
            + f"concat=n={len(intervals)}:v=1:a=1[cutvideo][cutaudio]"
        )
        script_path.write_text(";\n".join(filter_lines), encoding="utf-8")

        command = [
            "ffmpeg",
            "-y",
            "-hide_banner",
            "-loglevel",
            "warning",
            "-i",
            str(video_path),
            "-i",
            str(voiceover_path),
            "-filter_complex_script",
            script_path.name,
            "-map",
            "[cutvideo]",
            "-map",
            "[cutaudio]",
            "-c:v",
            "libx264",
            "-preset",
            "ultrafast",
            "-crf",
            "22",
            "-c:a",
            "aac",
            "-b:a",
            "192k",
            "-movflags",
            "+faststart",
            output_path.name,
        ]
        self._run(
            command,
            cwd=output_path.parent,
            failure_message="Automatic jump-cut rendering failed.",
        )
        self._require_output(output_path, "Jump-cut rendering")
        return output_path

    def concatenate_videos(
        self,
        video_paths: list[Path],
        output_path: Path,
        settings: EditSettings,
        script_path: Path,
    ) -> Path:
        """Normalize source clips to the selected canvas and join them in order."""

        verify_media_binaries()
        if not video_paths:
            raise RenderError("At least one source video is required.")

        canvas = settings.canvas
        lines: list[str] = []
        labels: list[str] = []
        for index, _ in enumerate(video_paths):
            if canvas.blur_background:
                lines.extend(
                    [
                        f"[{index}:v]split=2[bg{index}][fg{index}]",
                        (
                            f"[bg{index}]scale={canvas.width}:{canvas.height}:"
                            "force_original_aspect_ratio=increase,"
                            f"crop={canvas.width}:{canvas.height},"
                            f"boxblur={canvas.blur_strength}:{canvas.blur_power}"
                            f"[blur{index}]"
                        ),
                        (
                            f"[fg{index}]scale={canvas.width}:{canvas.height}:"
                            "force_original_aspect_ratio=decrease"
                            f"[main{index}]"
                        ),
                        (
                            f"[blur{index}][main{index}]"
                            "overlay=(W-w)/2:(H-h)/2:shortest=1,"
                            f"setsar=1,fps={canvas.fps},format=yuv420p,"
                            f"setpts=PTS-STARTPTS[v{index}]"
                        ),
                    ]
                )
            else:
                lines.append(
                    f"[{index}:v]scale={canvas.width}:{canvas.height}:"
                    "force_original_aspect_ratio=decrease,"
                    f"pad={canvas.width}:{canvas.height}:"
                    f"(ow-iw)/2:(oh-ih)/2:color={canvas.background_color},"
                    f"setsar=1,fps={canvas.fps},format=yuv420p,"
                    f"setpts=PTS-STARTPTS[v{index}]"
                )
            labels.append(f"[v{index}]")

        lines.append(
            "".join(labels)
            + f"concat=n={len(video_paths)}:v=1:a=0[joined]"
        )
        script_path.write_text(";\n".join(lines), encoding="utf-8")

        command = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "warning"]
        for path in video_paths:
            command.extend(["-i", str(path)])
        command.extend(
            [
                "-filter_complex_script",
                script_path.name,
                "-map",
                "[joined]",
                "-an",
                "-c:v",
                "libx264",
                "-preset",
                "ultrafast",
                "-crf",
                "22",
                "-movflags",
                "+faststart",
                output_path.name,
            ]
        )
        self._run(
            command,
            cwd=output_path.parent,
            failure_message="Could not join the selected source videos.",
        )
        self._require_output(output_path, "Source video joining")
        return output_path

    def render_final(
        self,
        video_path: Path,
        audio_path: Path,
        output_path: Path,
        settings: EditSettings,
        zoom_events: list[ZoomEvent],
        filter_script_path: Path,
        captions_path: Path | None = None,
        final_duration: float | None = None,
        overlays: list[TimelineOverlay] | None = None,
        input_is_preformatted: bool = False,
    ) -> Path:
        verify_media_binaries()
        graph = self.filter_builder.build(
            settings=settings,
            zoom_events=zoom_events,
            captions_filename=captions_path.name if captions_path else None,
            overlays=overlays,
            input_is_preformatted=input_is_preformatted,
        )
        filter_script_path.write_text(graph.expression, encoding="utf-8")

        command = [
            "ffmpeg",
            "-y",
            "-hide_banner",
            "-loglevel",
            "warning",
            "-i",
            str(video_path),
            "-i",
            str(audio_path),
        ]
        for overlay in overlays or []:
            if overlay.kind == "image":
                command.extend(["-loop", "1", "-framerate", "30"])
            command.extend(["-i", str(overlay.path)])

        command.extend([
            "-filter_complex_script",
            filter_script_path.name,
            "-map",
            f"[{graph.output_label}]",
            "-map",
            "1:a:0",
            "-c:v",
            settings.output.video_codec,
            "-preset",
            settings.output.encoder_preset,
            "-crf",
            str(settings.output.crf),
            "-c:a",
            settings.output.audio_codec,
            "-b:a",
            settings.output.audio_bitrate,
            "-shortest",
            "-movflags",
            "+faststart",
        ])
        if final_duration is not None and final_duration > 0:
            command.extend(["-t", f"{final_duration:.3f}"])
        command.append(output_path.name)

        self._run(
            command,
            cwd=output_path.parent,
            failure_message="FFmpeg could not render the final video.",
        )
        self._require_output(output_path, "Final rendering")
        return output_path

    def _run(
        self,
        command: list[str],
        *,
        cwd: Path,
        failure_message: str,
    ) -> None:
        run_process(
            command,
            cwd=cwd,
            timeout=self.config.ffmpeg_timeout_seconds,
            failure_message=failure_message,
        )

    @staticmethod
    def _require_output(path: Path, stage: str) -> None:
        if not path.exists() or path.stat().st_size == 0:
            path.unlink(missing_ok=True)
            raise RenderError(f"{stage} ended without producing a video.")
