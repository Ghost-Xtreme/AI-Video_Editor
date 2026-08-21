"""FastAPI application factory."""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.middleware.sessions import SessionMiddleware

from app import __version__
from app.api.routes import (
    assistant_router,
    auth_router,
    information_router,
    media_router,
    reference_router,
    render_router,
    voice_router,
)
from app.config import settings
from app.core.errors import EditorError
from app.core.logging import configure_logging

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings.ensure_directories()
    logger.info("AYNX Video Editing AI backend %s started", __version__)
    yield
    logger.info("AYNX Video Editing AI backend stopped")


def create_app() -> FastAPI:
    configure_logging(settings.log_level)
    application = FastAPI(
        title=settings.app_name,
        description=(
            "Local transcription and command-controlled video editing with "
            "dedicated Short and Long rendering pipelines."
        ),
        version=__version__,
        lifespan=lifespan,
    )
    application.add_middleware(
        CORSMiddleware,
        allow_origins=list(settings.cors_origins),
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=["Content-Disposition", "X-Editor-Job-Id", "X-Editor-Mode"],
    )
    application.add_middleware(
        SessionMiddleware,
        secret_key=settings.session_secret,
        same_site="lax",
        https_only=False,
    )

    @application.exception_handler(EditorError)
    async def editor_error_handler(
        request: Request,
        error: EditorError,
    ) -> JSONResponse:
        payload = {
            "detail": {
                "message": error.message,
                "code": error.code,
            }
        }
        if error.details is not None:
            payload["detail"]["details"] = error.details
        return JSONResponse(status_code=error.status_code, content=payload)

    @application.exception_handler(RequestValidationError)
    async def validation_error_handler(
        request: Request,
        error: RequestValidationError,
    ) -> JSONResponse:
        return JSONResponse(
            status_code=422,
            content={
                "detail": {
                    "message": "The request is missing required media or contains invalid fields.",
                    "code": "request_validation_error",
                    "errors": error.errors(),
                }
            },
        )

    application.include_router(information_router)
    application.include_router(media_router)
    application.include_router(render_router)
    application.include_router(assistant_router)
    application.include_router(auth_router)
    application.include_router(reference_router)
    application.include_router(voice_router)
    return application
