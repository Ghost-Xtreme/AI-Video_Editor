# Backend Architecture

## Package map

```text
main.py
└── app.factory
    ├── app.api.routes
    ├── app.editing
    ├── app.rendering
    └── app.services
```

`main.py` is intentionally tiny so the Windows start command remains
`python -m uvicorn main:app`.

## API layer

The API layer owns HTTP concerns only:

- multipart upload fields
- response shapes
- background cleanup after file streaming
- CORS for the Vite frontend
- translation of typed editor errors into JSON

It does not construct FFmpeg filters or modify timestamps.

## Editing layer

The editing layer is pure Python and easy to test:

- `profiles.py` defines Short, Long, and Square defaults.
- `command_parser.py` maps frontend language to typed settings.
- `timeline.py` creates cut intervals and zoom events.
- `captions.py` writes safe word-highlighted ASS files.

Negative command rules run after positive rules. This prevents an energetic
preset from accidentally re-enabling an effect that the user turned off.

## Rendering layer

The rendering layer contains:

- a filter graph builder
- FFmpeg process execution
- a mutable render context
- shared pipeline stages
- separate Short, Long, and Square mode classes
- the orchestrator that chooses the correct pipeline

Mode classes enforce output dimensions. Shared stages handle transcription,
cuts, retiming, zoom planning, captions, and final rendering.

## Service layer

Services isolate external systems:

- `dependencies.py` checks FFmpeg and FFprobe.
- `storage.py` handles safe job directories and uploads.
- `media_probe.py` parses FFprobe JSON.
- `transcription.py` lazily loads faster-whisper.
- `process.py` runs subprocesses with timeouts and concise errors.

## Job lifecycle

```text
created
→ uploads saved
→ media probed
→ command parsed
→ voiceover transcribed
→ cuts rendered (optional)
→ timestamps retimed
→ zooms planned (optional)
→ captions written (optional)
→ final MP4 rendered
→ MP4 streamed
→ workspace deleted
```

The output cannot be deleted before the browser receives it. A Starlette
background task performs cleanup only after `FileResponse` has completed.

## Short versus Long

| Property | Short | Long |
| --- | --- | --- |
| Canvas | 1080 × 1920 | 1920 × 1080 |
| Ratio | 9:16 | 16:9 |
| Default caption | Large centered yellow | Small bottom white |
| Default cuts | Balanced | Gentle |
| Default zooms | Balanced | Off |
| Default background | Blurred | Black padding |
| Duration | Full unless limited | Full unless limited |

The frontend explicitly generates most settings, so the table describes only
the fallback when a human sends an incomplete command directly to the API.

## Synchronization invariant

Jump cuts always trim video and voiceover with identical intervals. The concat
filter receives each video/audio pair in order. The timeline planner applies the
same intervals to every word timestamp. Captions and zooms are therefore built
against the shortened timeline rather than the original voiceover.

## Windows path strategy

ASS filter filenames and filter scripts are stored in the job workspace.
FFmpeg runs with that directory as its current working directory and receives
safe relative artifact names. This avoids the colon escaping required for a
Windows path such as `C:\Users\...` inside an FFmpeg filter expression.

Input media paths are ordinary subprocess arguments and may remain absolute.

## Resource strategy

Whisper is lazy-loaded because model initialization is expensive. CPU inference
uses a lock so two simultaneous browser requests do not load the laptop with
multiple large transcription jobs. FFmpeg stages have configurable timeouts.

Uploads are streamed to disk in chunks instead of being read fully into RAM.

## Extending the editor

A new command setting should be added in this order:

1. Add a typed domain field.
2. Add its mode default.
3. Add parser rules and precedence.
4. Add timeline or filter behavior.
5. Add parser and render tests.
6. Update `/capabilities` and documentation.

A new mode should implement `BaseVideoPipeline.prepare_mode`, register itself in
the orchestrator, and add profile defaults and parser phrases.

