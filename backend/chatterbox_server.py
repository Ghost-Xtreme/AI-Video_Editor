"""Standalone Chatterbox TTS server - runs independently from the AYNX backend.

The AYNX backend (app.factory.create_app, with /assistant, /auth, /media,
/render) runs on port 8000 via main.py. This file is a separate app and
runs on port 8001 so the two never conflict:

    python chatterbox_server.py

or equivalently:

    python -m uvicorn chatterbox_server:app --host 127.0.0.1 --port 8001

Note: on this machine (no CUDA GPU, Intel UHD 620 + i5-8265U), loading the
model at import time like this will be slow and memory-heavy - expect a long
startup and multi-GB RAM usage.
"""

import os
import uuid
import torch
import torchaudio as ta

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel

from chatterbox.tts import ChatterboxTTS


app = FastAPI(title="AYNX Voice API")


# Allow your Vite frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Device
if torch.cuda.is_available():
    device = "cuda"
elif hasattr(torch.backends, "mps") and torch.backends.mps.is_available():
    device = "mps"
else:
    device = "cpu"

print("Using device:", device)
print("Loading Chatterbox...")

model = ChatterboxTTS.from_pretrained(device=device)

print("AYNX Voice API ready!")


class TTSRequest(BaseModel):
    text: str
    exaggeration: float = 0.7
    cfg_weight: float = 0.3


@app.get("/")
def home():
    return {
        "status": "online",
        "service": "AYNX Voice API",
        "device": device
    }


@app.post("/tts")
def generate_voice(request: TTSRequest):

    os.makedirs("generated_audio", exist_ok=True)

    wav = model.generate(
        request.text,
        exaggeration=request.exaggeration,
        cfg_weight=request.cfg_weight
    )

    filename = os.path.join(
        "generated_audio",
        f"{uuid.uuid4()}.wav"
    )

    ta.save(
        filename,
        wav,
        model.sr
    )

    return FileResponse(
        filename,
        media_type="audio/wav",
        filename="aynx_voice.wav"
    )


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="127.0.0.1", port=8001)
