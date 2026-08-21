"""Print a concise local installation report without starting the API."""

from __future__ import annotations

import importlib
import shutil
import sys
from pathlib import Path

MODULES = (
    ("fastapi", "FastAPI"),
    ("uvicorn", "Uvicorn"),
    ("multipart", "python-multipart"),
    ("faster_whisper", "faster-whisper"),
    ("kokoro_onnx", "kokoro-onnx"),
    ("soundfile", "SoundFile"),
    ("pydantic", "Pydantic"),
)


def status(ok: bool) -> str:
    return "OK" if ok else "MISSING"


def main() -> int:
    backend_root = Path(__file__).resolve().parent.parent
    print("AYNX Video Editing AI backend installation check")
    print(f"Python: {sys.version.split()[0]}")
    print(f"Backend: {backend_root}")
    print()

    all_ok = True
    for module_name, display_name in MODULES:
        try:
            module = importlib.import_module(module_name)
            version = getattr(module, "__version__", "installed")
            print(f"{display_name}: OK ({version})")
        except Exception as error:
            all_ok = False
            print(f"{display_name}: MISSING ({error})")

    for binary in ("ffmpeg", "ffprobe"):
        path = shutil.which(binary)
        if path:
            print(f"{binary}: OK ({path})")
        else:
            all_ok = False
            print(f"{binary}: MISSING")

    for filename in ("kokoro-v1.0.int8.onnx", "voices-v1.0.bin"):
        model_path = backend_root / filename
        if model_path.is_file():
            print(f"{filename}: OK")
        else:
            all_ok = False
            print(f"{filename}: MISSING")

    print()
    if all_ok:
        print("Installation is ready.")
        return 0

    print("Install Python packages with: python -m pip install -r requirements.txt")
    print("Install FFmpeg and ensure ffmpeg and ffprobe are on PATH.")
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
