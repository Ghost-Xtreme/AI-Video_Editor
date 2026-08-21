from __future__ import annotations

import tempfile
import threading
import time
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from app.api.routes.voice import (
    LocalVoiceRequest,
    local_voice_status,
    local_voice_tts,
)
from app.config import AppSettings
from app.core.errors import (
    LocalVoiceSynthesisError,
    LocalVoiceUnavailableError,
    ValidationError,
)
from app.services.local_voice import LocalVoiceService

VALID_WAV = b"RIFF" + (b"\x00" * 44)


class FakeKokoro:
    def __init__(self) -> None:
        self.calls: list[dict[str, object]] = []

    def create(self, text: str, **options: object) -> tuple[list[float], int]:
        self.calls.append({"text": text, **options})
        return [0.0, 0.1], 24_000


class SerializedKokoro(FakeKokoro):
    def __init__(self) -> None:
        super().__init__()
        self._state_lock = threading.Lock()
        self.active = 0
        self.max_active = 0

    def create(self, text: str, **options: object) -> tuple[list[float], int]:
        with self._state_lock:
            self.active += 1
            self.max_active = max(self.max_active, self.active)
        time.sleep(0.01)
        result = super().create(text, **options)
        with self._state_lock:
            self.active -= 1
        return result


class LocalVoiceServiceTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temporary = tempfile.TemporaryDirectory()
        self.backend_root = Path(self.temporary.name) / "backend"
        self.backend_root.mkdir()
        self.config = AppSettings(backend_root=self.backend_root)

    def tearDown(self) -> None:
        self.temporary.cleanup()

    def create_model_files(self) -> None:
        (self.backend_root / "kokoro-v1.0.int8.onnx").touch()
        (self.backend_root / "voices-v1.0.bin").touch()

    def test_status_reports_missing_model_files_without_loading(self) -> None:
        service = LocalVoiceService(self.config)

        status = service.status()

        self.assertFalse(status["available"])
        self.assertFalse(status["loaded"])
        self.assertIn("kokoro-v1.0.int8.onnx", status["missing"])
        self.assertIn("voices-v1.0.bin", status["missing"])

    def test_synthesize_loads_once_and_returns_in_memory_wav(self) -> None:
        self.create_model_files()
        service = LocalVoiceService(self.config)
        model = FakeKokoro()

        with (
            patch("app.services.local_voice.importlib.util.find_spec", return_value=object()),
            patch("app.services.local_voice._load_kokoro_model", return_value=model) as loader,
            patch("app.services.local_voice._encode_wav", return_value=VALID_WAV),
        ):
            first = service.synthesize(text=" First line. ", voice="af_heart", speed=1.0)
            second = service.synthesize(text="Second line.", voice="am_adam", speed=1.2)

        self.assertEqual(first, VALID_WAV)
        self.assertEqual(second, VALID_WAV)
        loader.assert_called_once()
        self.assertTrue(service.loaded)
        self.assertEqual(model.calls[0]["text"], "First line.")
        self.assertEqual(model.calls[0]["lang"], "en-us")
        self.assertEqual(model.calls[1]["voice"], "am_adam")

    def test_concurrent_requests_are_serialized(self) -> None:
        self.create_model_files()
        service = LocalVoiceService(self.config)
        model = SerializedKokoro()

        with (
            patch("app.services.local_voice.importlib.util.find_spec", return_value=object()),
            patch("app.services.local_voice._load_kokoro_model", return_value=model),
            patch("app.services.local_voice._encode_wav", return_value=VALID_WAV),
            ThreadPoolExecutor(max_workers=4) as executor,
        ):
            results = list(
                executor.map(
                    lambda index: service.synthesize(
                        text=f"Line {index}.",
                        voice="af_heart",
                        speed=1.0,
                    ),
                    range(4),
                )
            )

        self.assertEqual(results, [VALID_WAV] * 4)
        self.assertEqual(model.max_active, 1)

    def test_synthesize_rejects_invalid_input_before_loading(self) -> None:
        service = LocalVoiceService(self.config)

        with self.assertRaises(ValidationError):
            service.synthesize(text="   ", voice="af_heart", speed=1.0)
        with self.assertRaises(ValidationError):
            service.synthesize(text="Hello", voice="not-a-voice", speed=1.0)
        with self.assertRaises(ValidationError):
            service.synthesize(text="Hello", voice="af_heart", speed=3.0)
        self.assertFalse(service.loaded)

    def test_synthesize_reports_unavailable_model(self) -> None:
        service = LocalVoiceService(self.config)

        with self.assertRaises(LocalVoiceUnavailableError):
            service.synthesize(text="Hello", voice="af_heart", speed=1.0)

    def test_synthesize_rejects_invalid_encoded_audio(self) -> None:
        self.create_model_files()
        service = LocalVoiceService(self.config)

        with (
            patch("app.services.local_voice.importlib.util.find_spec", return_value=object()),
            patch("app.services.local_voice._load_kokoro_model", return_value=FakeKokoro()),
            patch("app.services.local_voice._encode_wav", return_value=b"not wav"),
            self.assertRaises(LocalVoiceSynthesisError),
        ):
            service.synthesize(text="Hello", voice="af_heart", speed=1.0)


class LocalVoiceRouteTests(unittest.TestCase):
    def test_status_and_tts_delegate_to_container_service(self) -> None:
        class StubService:
            def status(self) -> dict[str, object]:
                return {"available": True, "loaded": False}

            def synthesize(self, **request: object) -> bytes:
                self.request = request
                return VALID_WAV

        service = StubService()
        container = SimpleNamespace(local_voice=service)

        status = local_voice_status(container=container)
        response = local_voice_tts(
            LocalVoiceRequest(text="Hello", voice="af_bella", speed=0.9),
            container=container,
        )

        self.assertTrue(status["available"])
        self.assertEqual(response.body, VALID_WAV)
        self.assertEqual(response.media_type, "audio/wav")
        self.assertEqual(
            service.request,
            {"text": "Hello", "voice": "af_bella", "speed": 0.9},
        )


if __name__ == "__main__":
    unittest.main()
