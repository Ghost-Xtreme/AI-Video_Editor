from __future__ import annotations

from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest

from app.config import AppSettings
from app.domain import SpeechInterval, TimelineOverlay, VideoMode, WordTiming, ZoomEvent
from app.editing.captions import AssCaptionBuilder
from app.editing.profiles import profile_for_mode
from app.rendering.ffmpeg import FfmpegRenderer
from app.services.media_probe import MediaProbeService


HAS_FFMPEG = shutil.which("ffmpeg") is not None and shutil.which("ffprobe") is not None


def run(command: list[str]) -> None:
    subprocess.run(command, check=True, capture_output=True, text=True)


@unittest.skipUnless(HAS_FFMPEG, "FFmpeg integration tests require ffmpeg and ffprobe")
class FfmpegIntegrationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.temporary = tempfile.TemporaryDirectory()
        cls.root = Path(cls.temporary.name)
        cls.video = cls.root / "source.mp4"
        cls.audio = cls.root / "voiceover.wav"
        cls.image = cls.root / "overlay.png"

        run(
            [
                "ffmpeg",
                "-y",
                "-hide_banner",
                "-loglevel",
                "error",
                "-f",
                "lavfi",
                "-i",
                "testsrc=size=320x180:rate=24",
                "-t",
                "4",
                "-c:v",
                "libx264",
                "-pix_fmt",
                "yuv420p",
                str(cls.video),
            ]
        )
        run(
            [
                "ffmpeg",
                "-y",
                "-hide_banner",
                "-loglevel",
                "error",
                "-f",
                "lavfi",
                "-i",
                "color=c=red:size=96x64",
                "-frames:v",
                "1",
                str(cls.image),
            ]
        )
        run(
            [
                "ffmpeg",
                "-y",
                "-hide_banner",
                "-loglevel",
                "error",
                "-f",
                "lavfi",
                "-i",
                "sine=frequency=440:sample_rate=44100",
                "-t",
                "4",
                str(cls.audio),
            ]
        )

    @classmethod
    def tearDownClass(cls) -> None:
        cls.temporary.cleanup()

    def setUp(self) -> None:
        self.config = AppSettings(
            backend_root=self.root / "backend",
            ffmpeg_timeout_seconds=60,
        )
        self.renderer = FfmpegRenderer(self.config)
        self.probe = MediaProbeService(self.config)

    def job_directory(self, name: str) -> Path:
        directory = self.root / name
        if directory.exists():
            shutil.rmtree(directory)
        directory.mkdir()
        return directory

    def lightweight_settings(self):
        settings = profile_for_mode(VideoMode.LONG)
        settings.canvas.width = 320
        settings.canvas.height = 180
        settings.canvas.fps = 24
        settings.output.encoder_preset = "ultrafast"
        settings.output.crf = 28
        return settings

    def test_probe_video_metadata(self) -> None:
        info = self.probe.require_video(self.video)
        self.assertTrue(info.has_video)
        self.assertEqual(info.width, 320)
        self.assertEqual(info.height, 180)
        self.assertGreater(info.duration, 3.8)
        self.assertGreater(info.size_bytes, 0)

    def test_probe_audio_metadata(self) -> None:
        info = self.probe.require_audio(self.audio)
        self.assertTrue(info.has_audio)
        self.assertGreater(info.duration, 3.8)

    def test_render_plain_video(self) -> None:
        directory = self.job_directory("plain")
        output = directory / "output.mp4"
        script = directory / "filters.txt"
        settings = self.lightweight_settings()
        settings.captions.enabled = False
        settings.zooms.enabled = False

        self.renderer.render_final(
            video_path=self.video,
            audio_path=self.audio,
            output_path=output,
            settings=settings,
            zoom_events=[],
            filter_script_path=script,
            final_duration=1.5,
        )
        info = self.probe.probe(output)
        self.assertTrue(output.exists())
        self.assertTrue(info.has_video)
        self.assertTrue(info.has_audio)
        self.assertAlmostEqual(info.duration, 1.5, delta=0.15)

    def test_render_blurred_vertical_canvas(self) -> None:
        directory = self.job_directory("vertical")
        output = directory / "output.mp4"
        script = directory / "filters.txt"
        settings = self.lightweight_settings()
        settings.canvas.width = 180
        settings.canvas.height = 320
        settings.canvas.blur_background = True
        settings.captions.enabled = False
        settings.zooms.enabled = False

        self.renderer.render_final(
            video_path=self.video,
            audio_path=self.audio,
            output_path=output,
            settings=settings,
            zoom_events=[],
            filter_script_path=script,
            final_duration=1.0,
        )
        info = self.probe.probe(output)
        self.assertEqual((info.width, info.height), (180, 320))

    def test_render_with_punch_zoom(self) -> None:
        directory = self.job_directory("zoom")
        output = directory / "output.mp4"
        script = directory / "filters.txt"
        settings = self.lightweight_settings()
        settings.captions.enabled = False
        settings.zooms.enabled = True

        self.renderer.render_final(
            video_path=self.video,
            audio_path=self.audio,
            output_path=output,
            settings=settings,
            zoom_events=[ZoomEvent(start=0.3, duration=0.4, scale=1.12)],
            filter_script_path=script,
            final_duration=1.2,
        )
        self.assertTrue(output.exists())
        expression = script.read_text(encoding="utf-8")
        self.assertIn("between(t,0.300,0.700)", expression)

    def test_render_with_ass_captions(self) -> None:
        directory = self.job_directory("captions")
        output = directory / "output.mp4"
        script = directory / "filters.txt"
        captions = directory / "captions.ass"
        settings = self.lightweight_settings()
        settings.captions.enabled = True
        settings.captions.font_size = 28
        settings.captions.outline = 2
        settings.zooms.enabled = False
        words = (
            WordTiming("Hello", 0.1, 0.5),
            WordTiming("world!", 0.55, 1.0),
        )
        AssCaptionBuilder().build(
            words,
            captions,
            settings.captions,
            settings.canvas.width,
            settings.canvas.height,
        )

        self.renderer.render_final(
            video_path=self.video,
            audio_path=self.audio,
            output_path=output,
            settings=settings,
            zoom_events=[],
            filter_script_path=script,
            captions_path=captions,
            final_duration=1.2,
        )
        self.assertTrue(output.exists())
        self.assertGreater(output.stat().st_size, 0)

    def test_concatenate_multiple_source_videos(self) -> None:
        directory = self.job_directory("multiple-sources")
        output = directory / "joined.mp4"
        script = directory / "join.txt"
        settings = self.lightweight_settings()

        self.renderer.concatenate_videos(
            video_paths=[self.video, self.video],
            output_path=output,
            settings=settings,
            script_path=script,
        )
        info = self.probe.probe(output)
        self.assertEqual((info.width, info.height), (320, 180))
        self.assertAlmostEqual(info.duration, 8.0, delta=0.25)
        self.assertIn("concat=n=2:v=1:a=0", script.read_text(encoding="utf-8"))

    def test_render_with_timed_image_overlay(self) -> None:
        directory = self.job_directory("timed-overlay")
        output = directory / "output.mp4"
        script = directory / "filters.txt"
        settings = self.lightweight_settings()
        settings.captions.enabled = False
        settings.zooms.enabled = False
        overlay = TimelineOverlay(
            path=self.image,
            kind="image",
            start=0.25,
            duration=0.6,
            position="top-right",
            width_percent=30,
            opacity=0.8,
        )

        self.renderer.render_final(
            video_path=self.video,
            audio_path=self.audio,
            output_path=output,
            settings=settings,
            zoom_events=[],
            filter_script_path=script,
            final_duration=1.2,
            overlays=[overlay],
        )
        self.assertTrue(output.exists())
        expression = script.read_text(encoding="utf-8")
        self.assertIn("between(t,0.250,0.850)", expression)
        self.assertIn("setpts=PTS-STARTPTS+0.250/TB", expression)

    def test_create_jump_cut_media(self) -> None:
        directory = self.job_directory("jump-cuts")
        output = directory / "cut-source.mp4"
        script = directory / "jump-cuts.txt"
        intervals = [
            SpeechInterval(0.0, 0.8),
            SpeechInterval(2.0, 2.9),
        ]

        self.renderer.create_jump_cut_media(
            video_path=self.video,
            voiceover_path=self.audio,
            intervals=intervals,
            output_path=output,
            script_path=script,
        )
        info = self.probe.probe(output)
        self.assertTrue(info.has_video)
        self.assertTrue(info.has_audio)
        self.assertAlmostEqual(info.duration, 1.7, delta=0.18)


if __name__ == "__main__":
    unittest.main()
