# AYNX Video Editing AI Backend

Version 3.1 is a complete modular replacement for the earlier single-file
FastAPI backend. It keeps the exact endpoints used by the professional React
frontend while giving Short and Long videos their own editing pipelines.

## What is included

- Dedicated vertical Short pipeline at 1080 × 1920
- Dedicated landscape Long pipeline at 1920 × 1080
- Square 1080 × 1080 compatibility pipeline
- Lazy faster-whisper transcription with word timestamps
- Word-highlighted animated ASS captions
- Caption colors, sizes, positions, case, and grouping
- Speech-aware silence removal and synchronized jump cuts
- Transcript retiming after every cut
- Speech-aware punch zoom planning
- Ordered concatenation of one to twenty source video clips
- Timed PNG, JPG, WEBP, BMP, MP4, MOV, MKV, WEBM, AVI, and M4V overlays
- Exact start, duration, position, width, and opacity controls per asset
- Overlay retiming after automatic silence removal
- Blurred or clean black canvas composition
- Quick, standard, and high-quality rendering modes
- Duration limits from one second through one hour
- Chunked upload validation and safe filenames
- Per-job isolated workspaces
- Cleanup after a download finishes
- Structured errors that the existing frontend understands
- Health, dependency, capability, and command-inspection endpoints
- Windows PowerShell and batch launchers
- Unit and real FFmpeg integration tests

## Safe replacement on Windows

Do not merge this folder with the old backend. Keep both temporarily with
different names, just as you did with the frontend.

Your final project layout should be:

```text
AI-Video-Editor
├── .venv312
├── backend                 ← new professional backend
├── backend-backup          ← old working backend
├── frontend                ← professional frontend
├── frontend-backup         ← optional old frontend
├── outputs
└── uploads
```

Follow these exact steps:

1. Stop the backend terminal with `Ctrl+C`.
2. Open `C:\Users\Admin\Desktop\AI-Video-Editor`.
3. Rename the current `backend` folder to `backend-backup`.
4. Extract the downloaded ZIP.
5. Rename the extracted `professional-backend` folder to `backend`.
6. Keep `uploads`, `outputs`, and `frontend` exactly where they are.
7. Open a terminal in the new backend folder.
8. Install or confirm its packages:

```powershell
cd C:\Users\Admin\Desktop\AI-Video-Editor\backend
..\.venv312\Scripts\python.exe -m pip install -r requirements.txt
```

The local Voiceover Studio also requires these model files inside `backend`:

```text
kokoro-v1.0.int8.onnx
voices-v1.0.bin
```

They are intentionally excluded from Git because they are large. Keep your
existing copies when replacing or updating the backend.

9. Start the backend:

```powershell
..\.venv312\Scripts\python.exe -m uvicorn main:app
```

You may alternatively double-click `start-backend.bat` or run:

```powershell
.\start-backend.ps1
```

10. Confirm these links:

- API: <http://127.0.0.1:8000/>
- Health: <http://127.0.0.1:8000/health>
- Interactive docs: <http://127.0.0.1:8000/docs>
- Frontend: <http://localhost:5173/>

Do not add `--reload` while rendering. Reload mode can restart the backend in
the middle of a long FFmpeg job.

## Frontend compatibility

The professional frontend requires these routes, all of which remain present:

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/` | Backend information |
| `GET` | `/health` | Frontend status indicator |
| `GET` | `/command-examples` | Supported command samples |
| `GET` | `/voice/status` | Local Kokoro availability |
| `POST` | `/voice/tts` | Local Kokoro WAV generation |
| `POST` | `/upload` | Optional direct media upload |
| `POST` | `/transcribe` | Voiceover transcription |
| `POST` | `/render-with-captions` | Main editor render route |
| `POST` | `/render` | Compatibility render without captions |

The version 3.1 frontend sends these multipart fields:

```text
videos (one or more fields with the same name)
voiceover
command
timeline_assets (zero or more images/videos)
timeline_plan (JSON timing and placement list)
```

The legacy single `video` field is still accepted for older frontends.

The backend reads the mode from the generated command:

```text
Create a vertical 9:16 short video.
```

or:

```text
Create a landscape horizontal 16:9 long video and keep the full duration.
```

## Short pipeline

The Short pipeline is built for fast, vertical, mobile-first content. Its mode
preparation stage enforces:

- 1080 × 1920 output
- 9:16 canvas
- 30 fps output
- Vertical blurred-background composition by default
- Bold centered caption defaults
- Balanced silence cleanup and zooms by default

The frontend sends explicit controls, so preset settings always override the
defaults. A maximum supported Short command looks like:

```text
Create a vertical 9:16 short video. Add large yellow uppercase captions at
center with 2 words per caption. Use aggressive tight jump cuts and remove all
long pauses. Use aggressive strong punch zooms. Keep a blurred background
around footage that does not fill the canvas. High quality. Limit the final
video to 30 seconds.
```

## Long pipeline

The Long pipeline preserves context and natural pacing for full YouTube videos,
tutorials, commentary, and landscape gameplay. Its mode preparation enforces:

- 1920 × 1080 output
- 16:9 canvas
- 30 fps output
- Clean black padding by default
- Smaller bottom captions by default
- Gentle pause cleanup by default
- No automatic zooms unless enabled
- Full duration unless a duration limit is explicitly provided

A typical Long command looks like:

```text
Create a landscape horizontal 16:9 long video and keep the full duration. Add
small white title case captions at bottom with 5 words per caption. Remove long
pauses. Do not add automatic zooms. Use no blur and use a clean black background
when padding is required. High quality.
```

## Editing flow

Every render follows a predictable pipeline:

1. The upload layer validates extensions, size, and empty files.
2. The command parser selects Short, Long, or Square mode.
3. Multiple source clips are normalized and joined in their chosen order.
4. FFprobe verifies the joined video and voiceover streams.
5. Whisper transcribes only when captions, cuts, or zooms need timestamps.
6. The timeline planner finds spoken sections.
7. FFmpeg removes qualifying silent gaps from both video and voiceover.
8. Word and uploaded-asset timestamps are rebuilt against the shortened timeline.
9. Zoom events are placed on meaningful narration moments.
10. The caption builder creates word-highlighted ASS captions.
11. Timed images and overlay videos are placed on the canvas.
12. The canvas, overlay, zoom, caption, audio, and quality filters are rendered.
13. The final MP4 is streamed to the frontend.
14. Temporary files are removed only after the browser receives the download.

## Supported command language

### Video modes

```text
vertical 9:16 short video
landscape horizontal 16:9 long video
square 1:1 video
```

### Captions

Colors:

```text
yellow, green, blue, red, pink, orange, purple, white
```

Sizes:

```text
small captions
medium captions
large captions
```

Positions:

```text
captions at top
captions at center
captions at bottom
```

Case:

```text
uppercase captions
title case captions
lowercase captions
```

Grouping:

```text
2 words per caption
3 words per caption
4 words per caption
5 words per caption
6 words per caption
```

Disable captions:

```text
no captions
render without captions
do not add captions
```

### Automatic cuts

Gentle:

```text
remove long pauses
gentle silence cleanup
```

Balanced:

```text
remove pauses and add automatic jump cuts
remove silence
```

Aggressive:

```text
use aggressive tight jump cuts
remove all long pauses
maximum editing
```

Disable cuts:

```text
keep pauses
no jump cuts
do not add automatic jump cuts
```

### Punch zooms

Gentle:

```text
use subtle dynamic zooms
use gentle movement
```

Balanced:

```text
use dynamic punch zooms
use automatic zooms
```

Aggressive:

```text
use aggressive strong punch zooms
high energy max editing
```

Disable zooms:

```text
no zooms
do not add automatic zooms
```

### Canvas and quality

```text
keep a blurred background
use no blur
use a clean black background
quick render
standard quality
high quality
```

### Duration

```text
limit the final video to 30 seconds
make a 2 minute video
keep the full duration
no duration limit
```

Explicit negative instructions have final priority. This is valid:

```text
Create maximum editing with aggressive cuts, but use no zooms and no captions.
```

It produces aggressive cuts while leaving captions and zooms disabled.

## Testing

Run the full test suite from the backend directory:

```powershell
..\.venv312\Scripts\python.exe -m pytest
```

Or use:

```powershell
.\run-tests.ps1
```

The suite includes parser, timeline, caption, storage, security, filter graph,
FFprobe, and real FFmpeg render tests. FFmpeg integration tests automatically
skip only when FFmpeg is unavailable.

Check the local installation:

```powershell
..\.venv312\Scripts\python.exe scripts\check_install.py
```

Preview how a command will be interpreted without rendering:

```powershell
..\.venv312\Scripts\python.exe -m scripts.parse_command "maximum editing but no zooms"
```

## Configuration

The default configuration needs no `.env` file. Environment variables are
available for advanced use:

| Variable | Default | Meaning |
| --- | --- | --- |
| `EDITOR_HOST` | `127.0.0.1` | Local API host |
| `EDITOR_PORT` | `8000` | Local API port |
| `EDITOR_LOG_LEVEL` | `INFO` | Python log level |
| `WHISPER_MODEL` | `base.en` | Faster-whisper model |
| `WHISPER_DEVICE` | `cpu` | Whisper inference device |
| `WHISPER_COMPUTE_TYPE` | `int8` | CPU-friendly computation |
| `WHISPER_BEAM_SIZE` | `5` | Transcription search width |
| `FFMPEG_TIMEOUT_SECONDS` | `7200` | Per-stage timeout |
| `MAX_VIDEO_BYTES` | `4294967296` | Four GB video limit |
| `MAX_AUDIO_BYTES` | `1073741824` | One GB audio limit |
| `KEEP_COMPLETED_JOBS` | `false` | Retain job working files |
| `KEEP_FAILED_JOBS` | `false` | Retain failures for debugging |

Copy `.env.example` only if you plan to set environment variables through your
terminal or a launcher that loads them. The backend itself deliberately avoids
an additional dotenv dependency.

## Temporary files and cleanup

Each render uses:

```text
outputs\jobs\<job-id>
```

That directory may contain uploaded media, captions, filter scripts,
intermediate jump-cut media, and the final MP4. Completed jobs are deleted after
the FileResponse finishes streaming. Failed jobs are deleted immediately unless
`KEEP_FAILED_JOBS=true`.

To inspect abandoned directories without deleting anything:

```powershell
..\.venv312\Scripts\python.exe -m scripts.clean_jobs --older-than-hours 24
```

To delete only the listed directories:

```powershell
..\.venv312\Scripts\python.exe -m scripts.clean_jobs --older-than-hours 24 --delete
```

## Troubleshooting

### Frontend says backend offline

Confirm the backend terminal remains open and visit:

```text
http://127.0.0.1:8000/health
```

If the page does not open, start Uvicorn from the new backend directory.

### Module not found

Install the requirements using the same Python executable that starts Uvicorn:

```powershell
..\.venv312\Scripts\python.exe -m pip install -r requirements.txt
```

Do not run `pip` from a different Python installation.

### FFmpeg or FFprobe is false

Open `/dependencies`. Both programs must be available on the Windows `PATH`.
They were already working in the previous version, so this normally means the
backend was started from a terminal with a different environment.

### First render is slow

The Whisper model loads during the first transcription. Later jobs reuse it.
High-quality 1080p output and long-form videos can take considerably longer on
CPU. Test the replacement first with a 10–20 second clip.

### Laptop runs out of memory

- Close browser tabs and other heavy programs.
- Test Quick preview quality first.
- Use a short source clip during setup.
- Keep only one render running at a time.
- Keep `WHISPER_DEVICE=cpu` and `WHISPER_COMPUTE_TYPE=int8`.

The transcription service serializes CPU Whisper jobs to reduce memory spikes.

### Captions show a bracket

The corrected ASS builder uses one closing formatting brace and sanitizes braces
inside transcript text. Newly rendered videos should not show the old `}` issue.
Previously rendered videos cannot be changed automatically.

### Render stops during development

Start Uvicorn without `--reload`. The reload watcher is useful while writing
code but unsafe during long local media renders.

### Keep the backup

Keep `backend-backup` until you have tested:

1. A Short render
2. A Long render
3. Captions
4. Jump cuts
5. Zooms
6. Preview and download

After all six work, the backup can be deleted.
