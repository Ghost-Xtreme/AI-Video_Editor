"""Route modules."""

from .assistant import router as assistant_router
from .auth import router as auth_router
from .information import router as information_router
from .media import router as media_router
from .reference import router as reference_router
from .render import router as render_router
from .voice import router as voice_router

__all__ = [
    "assistant_router",
    "auth_router",
    "information_router",
    "media_router",
    "reference_router",
    "render_router",
    "voice_router",
]
