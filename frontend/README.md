# AYNX Video Editing AI — Frontend

A complete React and Vite interface for the local FastAPI AI video editor. The first screen asks whether the project is a vertical Short or a landscape long video, then provides a guided four-step editing workspace.

## Included

- Short vertical video workspace (9:16, 1080 × 1920)
- Long landscape video workspace (16:9, 1920 × 1080)
- Drag-and-drop source video and voiceover upload
- Upload, order, and automatically concatenate one to twenty source videos
- Upload up to twenty timed images or silent overlay videos
- Source-sequence player with a precise global playhead
- One-click “Use current time” placement for every visual asset
- Per-asset duration, position, width, opacity, and AI instruction
- Automatic asset retiming after silence removal and jump cuts
- Browser-side file validation and media metadata
- Preset search, categories and detailed editing presets
- Caption color, size, position, capitalization and grouping controls
- Silence removal and automatic jump-cut intensity
- Transcript-timed punch zoom controls
- Canvas blur, duration and output-quality controls
- Natural-language creative direction
- Generated backend-command preview
- Local render progress, cancellation and error handling
- Finished-video preview and MP4 download
- Session render history
- Backend health checks, help, shortcuts and responsive mobile layout

## Requirements

- Node.js and npm
- The AYNX Video Editing AI FastAPI backend running at `http://127.0.0.1:8000`
- A backend endpoint named `POST /render-with-captions`
- The endpoint must accept `videos`, `voiceover`, `command`, `timeline_assets`, and `timeline_plan`

## Install on Windows

1. Stop the existing frontend with `Ctrl+C`.
2. Back up the current `frontend` folder if it contains work you want to keep.
3. Copy this project's files into:

   `C:\Users\Admin\Desktop\AI-Video-Editor\frontend`

4. Open a PowerShell terminal in that folder.
5. Install packages:

   ```powershell
   npm install
   ```

6. Start the frontend:

   ```powershell
   npm run dev
   ```

7. Open [http://localhost:5173](http://localhost:5173).

## Start the backend

In a separate PowerShell terminal:

```powershell
cd C:\Users\Admin\Desktop\AI-Video-Editor\backend
& C:\Users\Admin\Desktop\AI-Video-Editor\.venv312\Scripts\python.exe -m uvicorn main:app --reload
```

If your Python environment is located inside `backend`, use its actual `python.exe` path instead.

## Project structure

```text
frontend/
├── index.html
├── package.json
├── package-lock.json
├── vite.config.js
└── src/
    ├── App.jsx
    ├── main.jsx
    ├── components/
    │   ├── common/
    │   ├── customize/
    │   ├── layout/
    │   ├── mode/
    │   ├── overlays/
    │   ├── presets/
    │   ├── render/
    │   ├── result/
    │   └── upload/
    ├── config/
    ├── data/
    ├── hooks/
    ├── services/
    ├── state/
    ├── styles/
    └── utils/
```

## Backend URL

The local API address is defined in `src/config/editorConfig.js`:

```js
export const API_URL = "http://127.0.0.1:8000";
```

Change it only if the backend is running at another address.

## Multiple clips and timed images

1. In **Upload media**, choose one or more source videos.
2. Use the arrow controls to set the order in which the clips are joined.
3. Choose a preset and open **Timeline media** under Customize.
4. Play or scrub a source clip. The player shows its global time across the whole sequence.
5. Upload an image or extra overlay video.
6. Click **Use current time** on that asset.
7. Set its display duration, position, size, opacity, and optional AI instruction.
8. Render normally. The structured timeline plan is sent with the creative command.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `1` | Upload step |
| `2` | Preset step |
| `3` | Customize step |
| `4` | Review and render step |
| `Ctrl + Enter` | Open render review or start rendering |
| `Esc` | Cancel an active render or close a dialog |

## Production build

```powershell
npm run build
```

The generated production files appear in `dist`.
