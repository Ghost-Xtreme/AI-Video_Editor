# API Reference

The interactive OpenAPI version is available at `http://127.0.0.1:8000/docs`
while the backend is running.

## GET /

Returns backend identity, version, pipelines, and documentation path.

Example response:

```json
{
  "message": "AYNX Video Editing AI backend is running!",
  "status": "success",
  "version": "3.1.0",
  "pipelines": ["short", "long", "square"],
  "docs": "/docs"
}
```

## GET /health

Used every 30 seconds by the professional frontend.

```json
{
  "status": "healthy",
  "version": "3.1.0",
  "ffmpeg": true,
  "ffprobe": true,
  "whisper_loaded": false
}
```

`whisper_loaded` becomes true after the first transcription. False at startup
does not indicate an error.

## GET /dependencies

Returns the discovered FFmpeg and FFprobe paths and their version lines. This is
useful when the frontend reports a backend warning.

## GET /capabilities

Returns supported modes, colors, caption positions, cases, word-count bounds,
cut intensities, zoom intensities, qualities, and duration limits.

## GET /command-examples

Returns an `examples` array compatible with the earlier frontend API.

## POST /parse-command

Request:

```json
{
  "command": "Create a landscape 16:9 long video with white captions."
}
```

Response contains the selected mode and all resolved settings. This endpoint
does not upload or render media.

## POST /upload

Multipart fields:

- `video`: required by the legacy route
- `voiceover`: optional

This compatibility route saves the uploads in the existing top-level `uploads`
folder. Main editor rendering does not need to call it first.

## POST /transcribe

Multipart fields:

- `voiceover`: required

The response contains language, language probability, full text, segments, and
word timestamps.

## POST /render-with-captions

Multipart fields:

- `videos`: one or more required source-video fields in sequence order
- `video`: optional legacy single-video field
- `voiceover`: required
- `command`: optional string
- `timeline_assets`: zero or more image/video files
- `timeline_plan`: JSON list with one entry per uploaded timeline asset

Example `timeline_plan`:

```json
[
  {
    "asset_index": 0,
    "start": 4.25,
    "duration": 2.5,
    "position": "top-right",
    "width_percent": 38,
    "opacity": 1,
    "instruction": "Show the screenshot when the invisible stage is revealed."
  }
]
```

The command determines whether captions are actually enabled. The route name is
kept for frontend compatibility.

Successful response:

- content type: `video/mp4`
- disposition: attachment with an `ai-edited-<mode>-<job>.mp4` filename
- `X-Editor-Job-Id`: render job identifier
- `X-Editor-Mode`: `short`, `long`, or `square`

## POST /render

Accepts the same fields but forces captions off. This preserves the behavior of
the older backend route.

## Error shape

Application errors use:

```json
{
  "detail": {
    "message": "Human-readable message",
    "code": "machine_readable_code",
    "details": {}
  }
}
```

The existing frontend first reads `detail.message`, so these responses display
correctly without a frontend update.

Typical codes include:

- `validation_error`
- `request_validation_error`
- `missing_dependency`
- `media_probe_failed`
- `transcription_failed`
- `no_speech_detected`
- `render_failed`
