import os
import uuid
import soundfile as sf

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel

from kokoro_onnx import Kokoro


MODEL_PATH = "kokoro-v1.0.int8.onnx"
VOICES_PATH = "voices-v1.0.bin"

app = FastAPI(title="AYNX Kokoro Voice API")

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

print("Loading Kokoro...")

kokoro = Kokoro(
    MODEL_PATH,
    VOICES_PATH
)

print("AYNX Kokoro API ready!")


class TTSRequest(BaseModel):
    text: str
    voice: str = "af_heart"
    speed: float = 1.0


@app.get("/")
def home():
    return {
        "status": "online",
        "service": "AYNX Kokoro Voice API"
    }


@app.post("/tts")
async def tts(request: TTSRequest):

    os.makedirs("generated_audio", exist_ok=True)

    samples, sample_rate = kokoro.create(
        request.text,
        voice=request.voice,
        speed=request.speed,
        lang="en-us"
    )

    output = os.path.join(
        "generated_audio",
        f"{uuid.uuid4()}.wav"
    )

    sf.write(
        output,
        samples,
        sample_rate
    )

    return FileResponse(
        output,
        media_type="audio/wav",
        filename="aynx_voice.wav"
    )