from pathlib import Path
from uuid import uuid4
from typing import Callable, Optional
import os
import re
import shutil
import subprocess
import threading
import time

from fastapi import BackgroundTasks, FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from faster_whisper import WhisperModel


app = FastAPI(
    title="AI Video Editor API",
    description="Local AI transcription, captions, and command-controlled video editing.",
    version="2.0.0",
)

EXTRA_ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.environ.get("ALLOWED_ORIGINS", "").split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        *EXTRA_ALLOWED_ORIGINS,
    ],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

APP_PASSWORD = os.environ.get("APP_PASSWORD", "")


@app.middleware("http")
async def enforce_app_password(request, call_next):
    """Gate every request behind a shared password when APP_PASSWORD is set.

    Left unset (the local-development default), this is a no-op so nothing
    changes for anyone running the backend on their own machine.
    """
    if not APP_PASSWORD:
        return await call_next(request)

    if request.method == "OPTIONS" or request.url.path in ("/", "/health"):
        return await call_next(request)

    if request.headers.get("x-app-password") != APP_PASSWORD:
        return JSONResponse(
            status_code=401,
            content={"detail": "Invalid or missing app password."},
        )

    return await call_next(request)


PROJECT_FOLDER = Path(__file__).resolve().parent.parent
UPLOADS_FOLDER = PROJECT_FOLDER / "uploads"
OUTPUTS_FOLDER = PROJECT_FOLDER / "outputs"

UPLOADS_FOLDER.mkdir(parents=True, exist_ok=True)
OUTPUTS_FOLDER.mkdir(parents=True, exist_ok=True)

ALLOWED_VIDEO_EXTENSIONS = {
    ".mp4",
    ".mov",
    ".mkv",
    ".webm",
    ".avi",
    ".m4v",
}

ALLOWED_AUDIO_EXTENSIONS = {
    ".mp3",
    ".wav",
    ".m4a",
    ".aac",
    ".ogg",
    ".flac",
    ".opus",
}

ASS_COLORS = {
    "yellow": "&H0000D7FF&",
    "green": "&H0066FF00&",
    "blue": "&H00F6823B&",
    "red": "&H00303BFF&",
    "pink": "&H00D84FFF&",
    "orange": "&H00008CFF&",
    "purple": "&H00E22B8A&",
    "white": "&H00FFFFFF&",
}

class RenderJobError(Exception):
    """A user-facing rendering failure raised from a background job."""


JOBS: dict[str, dict] = {}
JOBS_LOCK = threading.Lock()
JOB_RETENTION_SECONDS = 2 * 60 * 60


def update_job(job_id: str, **fields):
    with JOBS_LOCK:
        if job_id in JOBS:
            JOBS[job_id].update(fields)


def set_job_process(job_id: str, process):
    with JOBS_LOCK:
        if job_id in JOBS:
            JOBS[job_id]["_process"] = process


def is_job_cancelled(job_id: str) -> bool:
    with JOBS_LOCK:
        job = JOBS.get(job_id)
        return bool(job and job.get("cancelled"))


def prune_old_jobs():
    cutoff = time.time() - JOB_RETENTION_SECONDS
    expired_outputs = []

    with JOBS_LOCK:
        expired_ids = [
            job_id
            for job_id, job in JOBS.items()
            if job["status"] in ("done", "failed", "cancelled")
            and job["created_at"] < cutoff
        ]

        for job_id in expired_ids:
            expired_outputs.append(JOBS[job_id].get("output_path"))
            del JOBS[job_id]

    remove_files(*expired_outputs)


whisper_model = None


def get_whisper_model():
    global whisper_model

    if whisper_model is None:
        whisper_model = WhisperModel(
            "base.en",
            device="cpu",
            compute_type="int8",
        )

    return whisper_model


def verify_programs():
    missing = []

    if shutil.which("ffmpeg") is None:
        missing.append("ffmpeg")

    if shutil.which("ffprobe") is None:
        missing.append("ffprobe")

    if missing:
        raise HTTPException(
            status_code=500,
            detail={
                "message": "Required video programs are missing.",
                "missing": missing,
            },
        )


def probe_duration(media_path: Path) -> float:
    verify_programs()

    command = [
        "ffprobe",
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "default=noprint_wrappers=1:nokey=1",
        str(media_path),
    ]

    try:
        result = subprocess.run(
            command,
            check=True,
            capture_output=True,
            text=True,
        )
        return float(result.stdout.strip())
    except (subprocess.CalledProcessError, ValueError) as error:
        raise HTTPException(
            status_code=500,
            detail={
                "message": "Could not read the uploaded media duration.",
                "error": str(error),
            },
        )


def clamp_intervals_to_media(
    intervals: list[tuple[float, float]],
    maximum_duration: float,
) -> list[tuple[float, float]]:
    clamped = []

    for start, end in intervals:
        safe_start = max(0.0, min(start, maximum_duration))
        safe_end = max(0.0, min(end, maximum_duration))

        if safe_end - safe_start >= 0.12:
            clamped.append((safe_start, safe_end))

    return clamped


def save_upload(
    upload: UploadFile,
    allowed_extensions: set[str],
    file_description: str,
) -> Path:
    extension = Path(upload.filename or "").suffix.lower()

    if extension not in allowed_extensions:
        allowed = ", ".join(sorted(allowed_extensions))
        raise HTTPException(
            status_code=400,
            detail=(
                f"Unsupported {file_description} format '{extension or 'unknown'}'. "
                f"Allowed formats: {allowed}"
            ),
        )

    destination = UPLOADS_FOLDER / f"{uuid4()}{extension}"

    try:
        with destination.open("wb") as file:
            shutil.copyfileobj(upload.file, file)
    except OSError as error:
        raise HTTPException(
            status_code=500,
            detail=f"Could not save the {file_description}: {error}",
        )

    if destination.stat().st_size == 0:
        destination.unlink(missing_ok=True)
        raise HTTPException(
            status_code=400,
            detail=f"The selected {file_description} is empty.",
        )

    return destination


def remove_files(*paths: Path | None):
    for path in paths:
        if path is not None:
            try:
                path.unlink(missing_ok=True)
            except OSError:
                pass


def parse_edit_command(command_text: str) -> dict:
    text = " ".join(command_text.lower().strip().split())

    settings = {
        "captions": True,
        "caption_color": "yellow",
        "font_size": 76,
        "caption_position": "center",
        "words_per_caption": 4,
        "text_case": "upper",
        "width": 1080,
        "height": 1920,
        "blur_background": True,
        "duration": None,
        "preset": "veryfast",
        "crf": "23",
        "zoom_enabled": False,
        "zoom_scale": 1.10,
        "zoom_duration": 0.38,
        "zoom_interval": 3.5,
        "zoom_times": [],
        "remove_silence": False,
        "silence_threshold": 0.65,
        "silence_padding": 0.12,
        "trim_start": 0.0,
        "fade_in": False,
        "fade_out": False,
        "fade_duration": 0.6,
        "speed": 1.0,
        "volume": 1.0,
    }

    if any(
        phrase in text
        for phrase in (
            "no captions",
            "without captions",
            "captions off",
            "disable captions",
            "remove captions",
        )
    ):
        settings["captions"] = False

    for color_name in ASS_COLORS:
        if re.search(rf"\b{re.escape(color_name)}\b", text):
            settings["caption_color"] = color_name
            break

    if any(
        phrase in text
        for phrase in (
            "captions at top",
            "caption at top",
            "top captions",
            "top caption",
        )
    ):
        settings["caption_position"] = "top"
    elif any(
        phrase in text
        for phrase in (
            "captions at bottom",
            "caption at bottom",
            "bottom captions",
            "bottom caption",
        )
    ):
        settings["caption_position"] = "bottom"

    if any(
        phrase in text
        for phrase in (
            "large captions",
            "large caption",
            "big captions",
            "big caption",
            "huge captions",
        )
    ):
        settings["font_size"] = 94
    elif any(
        phrase in text
        for phrase in (
            "small captions",
            "small caption",
            "tiny captions",
        )
    ):
        settings["font_size"] = 58

    words_match = re.search(
        r"\b([2-6])\s*(?:words?|word)(?:\s+per\s+caption)?\b",
        text,
    )

    if words_match:
        settings["words_per_caption"] = int(words_match.group(1))

    if "lowercase" in text or "lower case" in text:
        settings["text_case"] = "lower"
    elif "title case" in text or "capitalize captions" in text:
        settings["text_case"] = "title"

    if "landscape" in text or "horizontal video" in text:
        settings["width"] = 1920
        settings["height"] = 1080
    elif "square video" in text or "square format" in text:
        settings["width"] = 1080
        settings["height"] = 1080

    if "no blur" in text or "without blur" in text:
        settings["blur_background"] = False

    if any(
        phrase in text
        for phrase in (
            "punch zoom",
            "punch-in zoom",
            "punch in zoom",
            "dynamic zoom",
            "automatic zoom",
            "energetic editing",
            "energetic edit",
            "fast-paced",
            "fast paced",
            "high energy",
            "maximum editing",
            "max editing",
        )
    ):
        settings["zoom_enabled"] = True

    if any(
        phrase in text
        for phrase in (
            "aggressive zoom",
            "strong zoom",
            "maximum editing",
            "max editing",
            "high energy",
        )
    ):
        settings["zoom_enabled"] = True
        settings["zoom_scale"] = 1.16
        settings["zoom_duration"] = 0.45
        settings["zoom_interval"] = 2.5

    if any(
        phrase in text
        for phrase in (
            "no zoom",
            "without zoom",
            "disable zoom",
            "remove zoom",
        )
    ):
        settings["zoom_enabled"] = False

    if any(
        phrase in text
        for phrase in (
            "remove silence",
            "remove silences",
            "remove pauses",
            "cut silence",
            "cut pauses",
            "jump cuts",
            "automatic cuts",
            "fast-paced",
            "fast paced",
            "maximum editing",
            "max editing",
            "high energy",
        )
    ):
        settings["remove_silence"] = True

    if any(
        phrase in text
        for phrase in (
            "aggressive cuts",
            "tight cuts",
            "maximum editing",
            "max editing",
            "high energy",
        )
    ):
        settings["remove_silence"] = True
        settings["silence_threshold"] = 0.42
        settings["silence_padding"] = 0.07

    if any(
        phrase in text
        for phrase in (
            "keep pauses",
            "keep silence",
            "no jump cuts",
            "no cuts",
            "disable cuts",
        )
    ):
        settings["remove_silence"] = False

    trim_match = re.search(
        r"\b(?:skip|trim|cut|remove)\s+(?:the\s+)?first\s+"
        r"(\d{1,3}(?:\.\d+)?)\s*(?:seconds?|secs?)\b",
        text,
    ) or re.search(
        r"\bstart\s+at\s+(\d{1,3}(?:\.\d+)?)\s*(?:seconds?|secs?)\b",
        text,
    )

    if trim_match:
        settings["trim_start"] = min(max(float(trim_match.group(1)), 0.0), 3600.0)
        text = (text[: trim_match.start()] + " " + text[trim_match.end() :]).strip()
        text = " ".join(text.split())

    duration_match = re.search(
        r"(?<!first )(?<!the first )\b(\d{1,3}(?:\.\d+)?)\s*[- ]*"
        r"(seconds?|secs?|minutes?|mins?)\b",
        text,
    )

    if duration_match:
        duration = float(duration_match.group(1))
        unit = duration_match.group(2)

        if unit.startswith("min"):
            duration *= 60

        settings["duration"] = min(max(duration, 1.0), 600.0)

    has_fade_in = any(
        phrase in text
        for phrase in ("fade in", "fade-in", "fading in")
    )
    has_fade_out = any(
        phrase in text
        for phrase in ("fade out", "fade-out", "fading out")
    )

    if "fade in and out" in text or "fades in and out" in text or "with fades" in text:
        has_fade_in = True
        has_fade_out = True

    settings["fade_in"] = has_fade_in
    settings["fade_out"] = has_fade_out

    if has_fade_in or has_fade_out:
        if "long fade" in text or "slow fade" in text:
            settings["fade_duration"] = 1.2
        elif "quick fade" in text or "short fade" in text:
            settings["fade_duration"] = 0.3

    speed_match = re.search(r"\b(\d(?:\.\d+)?)\s*x\s*speed\b", text)

    if speed_match:
        settings["speed"] = min(max(float(speed_match.group(1)), 0.5), 2.0)
    elif "slow motion" in text or "slo-mo" in text or "slo mo" in text:
        settings["speed"] = 0.5
    elif "slow down" in text:
        settings["speed"] = 0.75
    elif "speed up" in text or "speed it up" in text:
        settings["speed"] = 1.25

    if any(
        phrase in text
        for phrase in ("boost volume", "louder audio", "increase volume", "louder")
    ):
        settings["volume"] = 1.4
    elif any(
        phrase in text
        for phrase in (
            "quieter audio",
            "reduce volume",
            "lower volume",
            "quieter",
            "quiet audio",
        )
    ):
        settings["volume"] = 0.6

    ratio_match = re.search(r"\b([1-9]\d?):([1-9]\d?)\b", text)

    if ratio_match:
        ratio_width = int(ratio_match.group(1))
        ratio_height = int(ratio_match.group(2))

        if ratio_width == ratio_height:
            settings["width"] = 1080
            settings["height"] = 1080
        elif ratio_width < ratio_height:
            settings["height"] = 1920
            settings["width"] = int(
                round((1920 * ratio_width / ratio_height) / 2) * 2
            )
        else:
            settings["width"] = 1920
            settings["height"] = int(
                round((1920 * ratio_height / ratio_width) / 2) * 2
            )

    if any(
        phrase in text
        for phrase in (
            "high quality",
            "best quality",
            "better quality",
        )
    ):
        settings["preset"] = "medium"
        settings["crf"] = "20"
    elif any(
        phrase in text
        for phrase in (
            "quick render",
            "fast render",
            "render quickly",
        )
    ):
        settings["preset"] = "ultrafast"
        settings["crf"] = "26"

    return settings


def format_ass_time(seconds: float) -> str:
    total_centiseconds = max(0, int(round(seconds * 100)))
    hours = total_centiseconds // 360000
    remaining = total_centiseconds % 360000
    minutes = remaining // 6000
    remaining %= 6000
    whole_seconds = remaining // 100
    centiseconds = remaining % 100

    return (
        f"{hours}:{minutes:02d}:"
        f"{whole_seconds:02d}.{centiseconds:02d}"
    )


def apply_text_case(text: str, text_case: str) -> str:
    if text_case == "lower":
        return text.lower()

    if text_case == "title":
        return text.title()

    return text.upper()


def create_ass_captions(
    words: list[dict],
    subtitle_path: Path,
    settings: dict,
):
    width = settings["width"]
    height = settings["height"]
    font_size = settings["font_size"]
    active_color = ASS_COLORS[settings["caption_color"]]

    position = settings["caption_position"]

    if position == "top":
        alignment = 8
        margin_v = max(80, int(height * 0.12))
    elif position == "bottom":
        alignment = 2
        margin_v = max(100, int(height * 0.12))
    else:
        alignment = 5
        margin_v = 0

    header = f"""[Script Info]
Title: AI Video Editor Captions
ScriptType: v4.00+
PlayResX: {width}
PlayResY: {height}
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Caption,Arial,{font_size},&H00FFFFFF,&H00FFFFFF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,5,1,{alignment},80,80,{margin_v},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""

    groups = []
    current_group = []
    maximum_words = settings["words_per_caption"]

    for word in words:
        current_group.append(word)

        if (
            len(current_group) >= maximum_words
            or word["word"].endswith((".", "!", "?", ","))
        ):
            groups.append(current_group)
            current_group = []

    if current_group:
        groups.append(current_group)

    dialogue_lines = []

    for group in groups:
        for active_index, active_word in enumerate(group):
            start = float(active_word["start"])

            if active_index + 1 < len(group):
                end = max(
                    float(group[active_index + 1]["start"]),
                    start + 0.08,
                )
            else:
                end = max(float(active_word["end"]), start + 0.25)

            displayed_words = []

            for word_index, word_data in enumerate(group):
                clean_word = (
                    str(word_data["word"])
                    .replace("{", "(")
                    .replace("}", ")")
                    .replace("\\", "/")
                )
                clean_word = apply_text_case(
                    clean_word,
                    settings["text_case"],
                )

                if word_index == active_index:
                    clean_word = (
                        rf"{{\c{active_color}"
                        r"\fscx115\fscy115"
                        r"\t(0,120,\fscx100\fscy100)}"
                        + clean_word
                        + r"{\rCaption}"
                    )

                displayed_words.append(clean_word)

            dialogue_lines.append(
                "Dialogue: 0,"
                f"{format_ass_time(start)},"
                f"{format_ass_time(end)},"
                "Caption,,0,0,0,,"
                + " ".join(displayed_words)
            )

    subtitle_path.write_text(
        header + "\n".join(dialogue_lines),
        encoding="utf-8",
    )


def transcribe_words(voiceover_path: Path) -> tuple[list[dict], dict]:
    try:
        model = get_whisper_model()
        segments, information = model.transcribe(
            str(voiceover_path),
            beam_size=5,
            word_timestamps=True,
            vad_filter=True,
        )
        words = []
        segment_results = []
        complete_text = []

        for segment in segments:
            segment_text = segment.text.strip()

            if segment_text:
                complete_text.append(segment_text)

            segment_words = []

            if segment.words:
                for word in segment.words:
                    clean_word = word.word.strip()

                    if not clean_word:
                        continue

                    word_result = {
                        "word": clean_word,
                        "start": round(float(word.start), 2),
                        "end": round(float(word.end), 2),
                    }
                    words.append(word_result)
                    segment_words.append(word_result)

            segment_results.append(
                {
                    "start": round(float(segment.start), 2),
                    "end": round(float(segment.end), 2),
                    "text": segment_text,
                    "words": segment_words,
                }
            )

        result = {
            "language": information.language,
            "language_probability": round(
                float(information.language_probability),
                2,
            ),
            "text": " ".join(complete_text),
            "segments": segment_results,
        }

        return words, result

    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail={
                "message": "Voiceover transcription failed.",
                "error": str(error),
            },
        )


def select_zoom_times(words: list[dict], settings: dict) -> list[float]:
    if not settings["zoom_enabled"] or not words:
        return []

    zoom_times = []
    next_allowed_time = 0.8
    interval = float(settings["zoom_interval"])

    for word in words:
        start = float(word["start"])

        if start < next_allowed_time:
            continue

        zoom_times.append(round(start, 2))
        next_allowed_time = start + interval

    return zoom_times


def build_speech_intervals(
    words: list[dict],
    settings: dict,
) -> list[tuple[float, float]]:
    if not words:
        return []

    threshold = float(settings["silence_threshold"])
    padding = float(settings["silence_padding"])
    raw_intervals = []
    interval_start = float(words[0]["start"])
    previous_end = float(words[0]["end"])

    for word in words[1:]:
        word_start = float(word["start"])
        word_end = float(word["end"])

        if word_start - previous_end > threshold:
            raw_intervals.append(
                (
                    max(0.0, interval_start - padding),
                    previous_end + padding,
                )
            )
            interval_start = word_start

        previous_end = max(previous_end, word_end)

    raw_intervals.append(
        (
            max(0.0, interval_start - padding),
            previous_end + padding,
        )
    )

    merged_intervals = []

    for start, end in raw_intervals:
        if end - start < 0.12:
            continue

        if merged_intervals and start <= merged_intervals[-1][1] + 0.03:
            previous_start, previous_end = merged_intervals[-1]
            merged_intervals[-1] = (
                previous_start,
                max(previous_end, end),
            )
        else:
            merged_intervals.append((start, end))

    return merged_intervals


def retime_words_after_cuts(
    words: list[dict],
    intervals: list[tuple[float, float]],
) -> list[dict]:
    retimed_words = []
    output_cursor = 0.0
    word_index = 0

    for interval_start, interval_end in intervals:
        interval_duration = interval_end - interval_start

        while (
            word_index < len(words)
            and float(words[word_index]["end"]) < interval_start
        ):
            word_index += 1

        scan_index = word_index

        while scan_index < len(words):
            word = words[scan_index]
            word_start = float(word["start"])
            word_end = float(word["end"])

            if word_start > interval_end:
                break

            clipped_start = max(word_start, interval_start)
            clipped_end = min(word_end, interval_end)

            if clipped_end > clipped_start:
                retimed_words.append(
                    {
                        "word": word["word"],
                        "start": round(
                            output_cursor + clipped_start - interval_start,
                            3,
                        ),
                        "end": round(
                            output_cursor + clipped_end - interval_start,
                            3,
                        ),
                    }
                )

            scan_index += 1

        word_index = scan_index
        output_cursor += interval_duration

    return retimed_words


def scale_words_for_speed(words: list[dict], speed: float) -> list[dict]:
    if speed == 1.0:
        return words

    return [
        {
            "word": word["word"],
            "start": round(float(word["start"]) / speed, 3),
            "end": round(float(word["end"]) / speed, 3),
        }
        for word in words
    ]


def apply_trim(
    video_path: Path,
    voiceover_path: Path,
    trim_start: float,
    job_id: str,
) -> tuple[Path, Path]:
    verify_programs()

    trimmed_video_path = OUTPUTS_FOLDER / f"trimmed-video-{job_id}.mp4"
    trimmed_voiceover_path = (
        OUTPUTS_FOLDER / f"trimmed-voice-{job_id}{voiceover_path.suffix}"
    )

    for source, destination in (
        (video_path, trimmed_video_path),
        (voiceover_path, trimmed_voiceover_path),
    ):
        command = [
            "ffmpeg",
            "-y",
            "-hide_banner",
            "-loglevel",
            "error",
            "-ss",
            f"{trim_start:.3f}",
            "-i",
            str(source),
            "-c",
            "copy",
            str(destination),
        ]

        try:
            subprocess.run(
                command,
                check=True,
                capture_output=True,
                text=True,
                cwd=str(PROJECT_FOLDER),
            )
        except subprocess.CalledProcessError as error:
            remove_files(trimmed_video_path, trimmed_voiceover_path)
            raise RenderJobError(
                "Could not trim the uploaded media: "
                f"{(error.stderr or str(error))[-500:]}"
            )

    return trimmed_video_path, trimmed_voiceover_path


def create_jump_cut_media(
    video_path: Path,
    voiceover_path: Path,
    intervals: list[tuple[float, float]],
    output_path: Path,
):
    verify_programs()

    if not intervals:
        raise HTTPException(
            status_code=400,
            detail="No spoken sections were found for jump cuts.",
        )

    filter_lines = []
    concat_inputs = []

    for index, (start, end) in enumerate(intervals):
        filter_lines.append(
            f"[0:v]trim=start={start:.3f}:end={end:.3f},"
            f"setpts=PTS-STARTPTS[v{index}]"
        )
        filter_lines.append(
            f"[1:a]atrim=start={start:.3f}:end={end:.3f},"
            f"asetpts=PTS-STARTPTS[a{index}]"
        )
        concat_inputs.append(f"[v{index}][a{index}]")

    filter_lines.append(
        "".join(concat_inputs)
        + f"concat=n={len(intervals)}:v=1:a=1[cutvideo][cutaudio]"
    )

    script_path = OUTPUTS_FOLDER / f"jump-cuts-{uuid4()}.txt"
    script_path.write_text(";\n".join(filter_lines), encoding="utf-8")

    ffmpeg_command = [
        "ffmpeg",
        "-y",
        "-hide_banner",
        "-i",
        str(video_path),
        "-i",
        str(voiceover_path),
        "-filter_complex_script",
        str(script_path),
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
        str(output_path),
    ]

    try:
        subprocess.run(
            ffmpeg_command,
            check=True,
            capture_output=True,
            text=True,
            cwd=str(PROJECT_FOLDER),
        )
    except subprocess.CalledProcessError as error:
        remove_files(output_path)
        raise HTTPException(
            status_code=500,
            detail={
                "message": "Automatic jump-cut rendering failed.",
                "error": (error.stderr or str(error))[-4000:],
            },
        )
    finally:
        remove_files(script_path)

    if not output_path.exists() or output_path.stat().st_size == 0:
        raise HTTPException(
            status_code=500,
            detail="Jump-cut rendering did not produce a video.",
        )


def build_video_filter(
    settings: dict,
    subtitle_path: Path | None = None,
    estimated_output_duration: float | None = None,
) -> str:
    width = settings["width"]
    height = settings["height"]
    speed = float(settings.get("speed", 1.0))
    speed_prefix = f"setpts=PTS/{speed:.4f}," if speed != 1.0 else ""

    if settings["blur_background"]:
        filter_parts = (
            f"[0:v]{speed_prefix}split=2[background][foreground];"
            "[background]"
            f"scale={width}:{height}:force_original_aspect_ratio=increase,"
            f"crop={width}:{height},"
            "boxblur=20:10[blurred];"
            "[foreground]"
            f"scale={width}:{height}:force_original_aspect_ratio=decrease[main];"
            "[blurred][main]"
            "overlay=(W-w)/2:(H-h)/2[composed];"
        )
    else:
        filter_parts = (
            f"[0:v]{speed_prefix}"
            f"scale={width}:{height}:force_original_aspect_ratio=decrease,"
            f"pad={width}:{height}:(ow-iw)/2:(oh-ih)/2:color=black"
            "[composed];"
        )

    source_label = "composed"
    zoom_times = settings.get("zoom_times", [])

    if settings.get("zoom_enabled") and zoom_times:
        zoom_scale = float(settings["zoom_scale"])
        zoom_duration = float(settings["zoom_duration"])
        zoom_width = int(round((width * zoom_scale) / 2) * 2)
        zoom_height = int(round((height * zoom_scale) / 2) * 2)
        enable_expression = "+".join(
            f"between(t,{start:.2f},{start + zoom_duration:.2f})"
            for start in zoom_times
        )

        filter_parts += (
            "[composed]split=2[normal][zoomsource];"
            "[zoomsource]"
            f"scale={zoom_width}:{zoom_height},"
            f"crop={width}:{height}:(iw-ow)/2:(ih-oh)/2"
            "[zoomed];"
            "[normal][zoomed]"
            f"overlay=0:0:enable='{enable_expression}'"
            "[motion];"
        )
        source_label = "motion"

    tail_filters = []

    if subtitle_path is not None:
        relative_path = f"outputs/{subtitle_path.name}"
        tail_filters.append(f"ass='{relative_path}'")

    fade_expression = build_fade_expression(
        settings,
        estimated_output_duration,
        video=True,
    )

    if fade_expression:
        tail_filters.append(fade_expression)

    tail_filters.append("format=yuv420p")

    filter_parts += f"[{source_label}]" + ",".join(tail_filters) + "[final]"

    return filter_parts


def build_fade_expression(
    settings: dict,
    estimated_output_duration: float | None,
    video: bool,
) -> str:
    parts = []
    fade_duration = float(settings.get("fade_duration", 0.6))
    filter_name = "fade" if video else "afade"

    if settings.get("fade_in"):
        parts.append(f"{filter_name}=t=in:st=0:d={fade_duration:.2f}")

    if settings.get("fade_out") and estimated_output_duration:
        fade_out_start = max(0.0, estimated_output_duration - fade_duration)
        parts.append(
            f"{filter_name}=t=out:st={fade_out_start:.2f}:d={fade_duration:.2f}"
        )

    return ",".join(parts)


def build_audio_filter(
    settings: dict,
    estimated_output_duration: float | None,
) -> str | None:
    parts = []
    speed = float(settings.get("speed", 1.0))

    if speed != 1.0:
        parts.append(f"atempo={speed:.4f}")

    volume = float(settings.get("volume", 1.0))

    if volume != 1.0:
        parts.append(f"volume={volume:.3f}")

    fade_expression = build_fade_expression(
        settings,
        estimated_output_duration,
        video=False,
    )

    if fade_expression:
        parts.append(fade_expression)

    if not parts:
        return None

    return "[1:a]" + ",".join(parts) + "[aout];"


def run_ffmpeg_with_progress(
    command: list[str],
    output_path: Path,
    total_duration: float | None,
    progress_callback: Optional[Callable[[float], None]],
    job_id: str | None,
):
    process = subprocess.Popen(
        command,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        cwd=str(PROJECT_FOLDER),
    )

    if job_id is not None:
        set_job_process(job_id, process)

    stderr_lines: list[str] = []

    def drain_stderr():
        if process.stderr is None:
            return

        for line in process.stderr:
            stderr_lines.append(line)

    stderr_thread = threading.Thread(target=drain_stderr, daemon=True)
    stderr_thread.start()

    if process.stdout is not None:
        for line in process.stdout:
            line = line.strip()

            if (
                line.startswith("out_time_ms=")
                and total_duration
                and progress_callback
            ):
                try:
                    elapsed = int(line.split("=", 1)[1]) / 1_000_000
                    fraction = max(0.0, min(1.0, elapsed / total_duration))
                    progress_callback(fraction)
                except ValueError:
                    pass

    process.wait()
    stderr_thread.join(timeout=2)

    if job_id is not None:
        set_job_process(job_id, None)

    if process.returncode != 0:
        remove_files(output_path)

        if job_id is not None and is_job_cancelled(job_id):
            raise RenderJobError("Rendering was cancelled.")

        raise HTTPException(
            status_code=500,
            detail={
                "message": "FFmpeg could not render the video.",
                "error": "".join(stderr_lines)[-4000:],
            },
        )

    if progress_callback:
        progress_callback(1.0)

    if not output_path.exists() or output_path.stat().st_size == 0:
        raise HTTPException(
            status_code=500,
            detail="Rendering ended without producing a video.",
        )


def render_media(
    video_path: Path,
    voiceover_path: Path,
    output_path: Path,
    settings: dict,
    subtitle_path: Path | None = None,
    job_id: str | None = None,
    progress_callback: Optional[Callable[[float], None]] = None,
):
    verify_programs()

    speed = float(settings.get("speed", 1.0)) or 1.0
    estimated_output_duration = None

    try:
        estimated_output_duration = probe_duration(voiceover_path) / speed
    except HTTPException:
        estimated_output_duration = None

    if estimated_output_duration and settings["duration"] is not None:
        estimated_output_duration = min(
            estimated_output_duration,
            float(settings["duration"]),
        )

    video_filter = build_video_filter(
        settings,
        subtitle_path,
        estimated_output_duration,
    )
    audio_filter = build_audio_filter(settings, estimated_output_duration)
    filter_complex = f"{video_filter};{audio_filter}" if audio_filter else video_filter
    audio_map = "[aout]" if audio_filter else "1:a:0"

    ffmpeg_command = [
        "ffmpeg",
        "-y",
        "-hide_banner",
        "-loglevel",
        "error",
        "-progress",
        "pipe:1",
        "-nostats",
        "-i",
        str(video_path),
        "-i",
        str(voiceover_path),
        "-filter_complex",
        filter_complex,
        "-map",
        "[final]",
        "-map",
        audio_map,
        "-c:v",
        "libx264",
        "-preset",
        settings["preset"],
        "-crf",
        settings["crf"],
        "-c:a",
        "aac",
        "-b:a",
        "192k",
        "-shortest",
        "-movflags",
        "+faststart",
    ]

    if settings["duration"] is not None:
        ffmpeg_command.extend(["-t", str(settings["duration"])])

    ffmpeg_command.append(str(output_path))

    run_ffmpeg_with_progress(
        ffmpeg_command,
        output_path,
        estimated_output_duration,
        progress_callback,
        job_id,
    )


def run_render_job(job_id: str, video_path: Path, voiceover_path: Path, command_text: str):
    subtitle_path = OUTPUTS_FOLDER / f"captions-{job_id}.ass"
    jump_cut_path = OUTPUTS_FOLDER / f"jump-cut-source-{job_id}.mp4"
    output_path = OUTPUTS_FOLDER / f"captioned-{job_id}.mp4"
    trimmed_video_path: Path | None = None
    trimmed_voiceover_path: Path | None = None

    try:
        settings = parse_edit_command(command_text)
        active_video_path = video_path
        active_voiceover_path = voiceover_path

        if is_job_cancelled(job_id):
            raise RenderJobError("Rendering was cancelled.")

        if settings["trim_start"] > 0:
            update_job(
                job_id,
                status="trimming",
                progress=3,
                stage_label="Trimming clip",
                message="Cutting the requested start offset.",
            )
            trimmed_video_path, trimmed_voiceover_path = apply_trim(
                active_video_path,
                active_voiceover_path,
                settings["trim_start"],
                job_id,
            )
            active_video_path = trimmed_video_path
            active_voiceover_path = trimmed_voiceover_path

        words: list[dict] = []
        needs_words = (
            settings["captions"]
            or settings["zoom_enabled"]
            or settings["remove_silence"]
        )

        if is_job_cancelled(job_id):
            raise RenderJobError("Rendering was cancelled.")

        if needs_words:
            update_job(
                job_id,
                status="transcribing",
                progress=8,
                stage_label="Understanding voiceover",
                message="Whisper is transcribing the voiceover.",
            )
            words, _ = transcribe_words(active_voiceover_path)

            if not words:
                raise RenderJobError("No speech was detected in the voiceover.")

            update_job(job_id, progress=25)

        if is_job_cancelled(job_id):
            raise RenderJobError("Rendering was cancelled.")

        if settings["remove_silence"]:
            update_job(
                job_id,
                status="cutting",
                progress=28,
                stage_label="Applying jump cuts",
                message="Removing pauses and rebuilding the timeline.",
            )
            speech_intervals = build_speech_intervals(words, settings)
            usable_duration = min(
                probe_duration(active_video_path),
                probe_duration(active_voiceover_path),
            )
            speech_intervals = clamp_intervals_to_media(
                speech_intervals,
                usable_duration,
            )
            create_jump_cut_media(
                active_video_path,
                active_voiceover_path,
                speech_intervals,
                jump_cut_path,
            )
            words = retime_words_after_cuts(words, speech_intervals)
            active_video_path = jump_cut_path
            active_voiceover_path = jump_cut_path
            update_job(job_id, progress=36)

        speed = float(settings.get("speed", 1.0))

        if speed != 1.0 and words:
            words = scale_words_for_speed(words, speed)

        settings["zoom_times"] = select_zoom_times(words, settings)
        selected_subtitle_path = None

        if settings["captions"]:
            create_ass_captions(words, subtitle_path, settings)
            selected_subtitle_path = subtitle_path

        if is_job_cancelled(job_id):
            raise RenderJobError("Rendering was cancelled.")

        update_job(
            job_id,
            status="rendering",
            progress=38,
            stage_label="Rendering effects",
            message="Encoding the final video with ffmpeg.",
        )

        def on_progress(fraction: float):
            update_job(job_id, progress=38 + int(fraction * 57))

        render_media(
            active_video_path,
            active_voiceover_path,
            output_path,
            settings,
            selected_subtitle_path,
            job_id=job_id,
            progress_callback=on_progress,
        )

        update_job(
            job_id,
            status="finalizing",
            progress=97,
            stage_label="Finalizing output",
            message="Verifying the rendered file.",
        )

        update_job(
            job_id,
            status="done",
            progress=100,
            stage_label="Ready",
            message="Your video is ready to download.",
            output_path=output_path,
        )

    except RenderJobError as error:
        final_status = "cancelled" if is_job_cancelled(job_id) else "failed"
        update_job(
            job_id,
            status=final_status,
            progress=100,
            stage_label="Cancelled" if final_status == "cancelled" else "Failed",
            message=str(error),
            error=str(error),
        )
    except HTTPException as error:
        detail = error.detail

        if isinstance(detail, dict):
            error_message = detail.get("message", "Rendering failed.")
            error_detail = detail.get("error") or error_message
        else:
            error_message = str(detail)
            error_detail = error_message

        update_job(
            job_id,
            status="failed",
            progress=100,
            stage_label="Failed",
            message=error_message,
            error=error_detail,
        )
    except Exception as error:
        update_job(
            job_id,
            status="failed",
            progress=100,
            stage_label="Failed",
            message="Rendering failed unexpectedly.",
            error=str(error),
        )
    finally:
        remove_files(
            video_path,
            voiceover_path,
            subtitle_path,
            jump_cut_path,
            trimmed_video_path,
            trimmed_voiceover_path,
        )


@app.get("/")
def home():
    return {
        "message": "AI Video Editor backend is running!",
        "status": "success",
        "version": "2.0.0",
    }


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "ffmpeg": shutil.which("ffmpeg") is not None,
        "ffprobe": shutil.which("ffprobe") is not None,
    }


@app.get("/command-examples")
def command_examples():
    return {
        "examples": [
            "Use large yellow captions at the bottom",
            "Use small green captions with 3 words per caption",
            "Energetic editing with dynamic punch zooms",
            "High energy max editing with aggressive zooms",
            "Remove pauses and add automatic jump cuts",
            "Fast-paced edit with tight cuts and punch zooms",
            "Make a square video with pink lowercase captions",
            "Make a 30-second landscape video in high quality",
            "No captions, no blur, quick render",
            "Skip the first 3 seconds and fade in and out",
            "Speed up 1.5x speed with boosted volume",
            "Make a 4:5 portrait video in slow motion",
        ]
    }


@app.post("/upload")
async def upload_files(
    video: UploadFile = File(...),
    voiceover: UploadFile | None = File(default=None),
):
    video_path = save_upload(
        video,
        ALLOWED_VIDEO_EXTENSIONS,
        "video",
    )
    voiceover_path = None

    if voiceover is not None:
        voiceover_path = save_upload(
            voiceover,
            ALLOWED_AUDIO_EXTENSIONS,
            "voiceover",
        )

    return {
        "message": "Files uploaded successfully!",
        "video": video_path.name,
        "voiceover": voiceover_path.name if voiceover_path else None,
    }


@app.post("/transcribe")
async def transcribe_voiceover(
    voiceover: UploadFile = File(...),
):
    voiceover_path = save_upload(
        voiceover,
        ALLOWED_AUDIO_EXTENSIONS,
        "voiceover",
    )

    try:
        words, transcription = transcribe_words(voiceover_path)

        if not words:
            raise HTTPException(
                status_code=400,
                detail="No speech was detected in the voiceover.",
            )

        return {
            "message": "Voiceover transcribed successfully!",
            **transcription,
        }
    finally:
        remove_files(voiceover_path)


@app.post("/render")
async def render_video(
    video: UploadFile = File(...),
    voiceover: UploadFile = File(...),
    command: str = Form(default=""),
):
    video_path = save_upload(
        video,
        ALLOWED_VIDEO_EXTENSIONS,
        "video",
    )
    voiceover_path = save_upload(
        voiceover,
        ALLOWED_AUDIO_EXTENSIONS,
        "voiceover",
    )
    output_path = OUTPUTS_FOLDER / f"edited-{uuid4()}.mp4"
    settings = parse_edit_command(command)

    try:
        render_media(
            video_path,
            voiceover_path,
            output_path,
            settings,
        )
    finally:
        remove_files(video_path, voiceover_path)

    return FileResponse(
        path=output_path,
        media_type="video/mp4",
        filename=output_path.name,
    )


@app.post("/jobs", status_code=202)
async def create_render_job(
    background_tasks: BackgroundTasks,
    video: UploadFile = File(...),
    voiceover: UploadFile = File(...),
    command: str = Form(default=""),
):
    video_path = save_upload(
        video,
        ALLOWED_VIDEO_EXTENSIONS,
        "video",
    )
    voiceover_path = save_upload(
        voiceover,
        ALLOWED_AUDIO_EXTENSIONS,
        "voiceover",
    )
    job_id = str(uuid4())

    with JOBS_LOCK:
        JOBS[job_id] = {
            "status": "queued",
            "progress": 0,
            "stage_label": "Queued",
            "message": "Waiting to start.",
            "error": None,
            "created_at": time.time(),
            "output_path": None,
            "cancelled": False,
            "_process": None,
        }

    background_tasks.add_task(
        run_render_job,
        job_id,
        video_path,
        voiceover_path,
        command,
    )
    prune_old_jobs()

    return {"job_id": job_id}


@app.get("/jobs/{job_id}")
def get_render_job(job_id: str):
    with JOBS_LOCK:
        job = JOBS.get(job_id)

        if job is None:
            raise HTTPException(status_code=404, detail="Job not found.")

        return {
            "job_id": job_id,
            "status": job["status"],
            "progress": job["progress"],
            "stage_label": job["stage_label"],
            "message": job["message"],
            "error": job["error"],
        }


@app.get("/jobs/{job_id}/result")
def get_render_job_result(job_id: str):
    with JOBS_LOCK:
        job = JOBS.get(job_id)

        if job is None:
            raise HTTPException(status_code=404, detail="Job not found.")

        if job["status"] != "done" or not job["output_path"]:
            raise HTTPException(
                status_code=409,
                detail="The render job has not finished yet.",
            )

        output_path = job["output_path"]

    return FileResponse(
        path=output_path,
        media_type="video/mp4",
        filename=output_path.name,
    )


@app.delete("/jobs/{job_id}")
def cancel_render_job(job_id: str):
    with JOBS_LOCK:
        job = JOBS.get(job_id)

        if job is None:
            raise HTTPException(status_code=404, detail="Job not found.")

        job["cancelled"] = True
        process = job.get("_process")

    if process is not None:
        try:
            process.terminate()
        except OSError:
            pass

    return {"message": "Cancellation requested."}