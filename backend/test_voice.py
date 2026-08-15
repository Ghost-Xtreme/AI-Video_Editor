import torch
import torchaudio as ta

from chatterbox.tts import ChatterboxTTS


if torch.cuda.is_available():
    device = "cuda"
elif torch.backends.mps.is_available():
    device = "mps"
else:
    device = "cpu"

print("Using:", device)

print("Loading Chatterbox...")
model = ChatterboxTTS.from_pretrained(device=device)

print("Generating voice...")

wav = model.generate(
    "Hello! Welcome to AYNX, your AI powered video editor.",
    exaggeration=0.7,
    cfg_weight=0.3
)

ta.save(
    "aynx_voice.wav",
    wav,
    model.sr
)

print("DONE! Created aynx_voice.wav")