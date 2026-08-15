"""Reference-video upload and style analysis endpoints."""

from __future__ import annotations

import logging
from uuid import uuid4

from fastapi import APIRouter, Depends, File, UploadFile
from pydantic import BaseModel, Field

from app.api.dependencies import ServiceContainer, get_container
from app.core.errors import AIAssistantNotConfiguredError, NotFoundError
from app.services.reference_analysis import (
    CHARACTERISTIC_LABELS,
    DEFAULT_ENABLED_CHARACTERISTICS,
    EstimatedStyle,
    ReferenceProfile,
    build_reference_context,
    build_settings_patch,
)

logger = logging.getLogger(__name__)
router = APIRouter(tags=["Reference"])


class ApplyReferenceRequest(BaseModel):
    influence: int = Field(default=70, ge=0, le=100)
    characteristics: dict[str, bool] = Field(default_factory=dict)


def _entry_or_404(container: ServiceContainer, reference_id: str):
    entry = container.reference_store.get(reference_id)
    if not entry:
        raise NotFoundError("That reference video wasn't found. Try uploading it again.")
    return entry


def _serialize(entry) -> dict:
    return {
        "id": entry.id,
        "filename": entry.filename,
        "status": entry.status,
        "error": entry.error,
        "uploadedAt": entry.uploaded_at,
        "analyzedAt": entry.analyzed_at,
        "profile": entry.profile.to_dict() if entry.profile else None,
    }


@router.get("/reference/characteristics")
def reference_characteristics() -> dict:
    return {
        "labels": CHARACTERISTIC_LABELS,
        "defaults": DEFAULT_ENABLED_CHARACTERISTICS,
    }


@router.post("/reference/upload")
async def upload_reference(
    video: UploadFile = File(...),
    container: ServiceContainer = Depends(get_container),
) -> dict:
    reference_id = str(uuid4())
    path = await container.storage.save_reference_video(video, reference_id)
    entry = container.reference_store.create(reference_id, video.filename or "reference", path)

    try:
        measured = container.reference_analysis.measure(path)
    except Exception:
        container.storage.delete_reference_video(reference_id)
        container.reference_store.delete(reference_id)
        raise

    entry.profile = ReferenceProfile(measured=measured, estimated=EstimatedStyle())
    return _serialize(entry)


@router.post("/reference/{reference_id}/analyze")
def analyze_reference(
    reference_id: str,
    force: bool = False,
    container: ServiceContainer = Depends(get_container),
) -> dict:
    entry = _entry_or_404(container, reference_id)

    if not container.reference_analysis.configured:
        raise AIAssistantNotConfiguredError()

    if entry.status == "analyzed" and not force:
        return _serialize(entry)

    container.reference_store.set_status(reference_id, "analyzing")

    try:
        profile = container.reference_analysis.analyze(entry.path)
    except Exception as error:
        container.reference_store.set_status(reference_id, "failed", str(error))
        raise

    container.reference_store.set_profile(reference_id, profile)
    return _serialize(entry)


@router.get("/reference/{reference_id}")
def get_reference(
    reference_id: str,
    container: ServiceContainer = Depends(get_container),
) -> dict:
    return _serialize(_entry_or_404(container, reference_id))


@router.delete("/reference/{reference_id}")
def delete_reference(
    reference_id: str,
    container: ServiceContainer = Depends(get_container),
) -> dict:
    container.storage.delete_reference_video(reference_id)
    container.reference_store.delete(reference_id)
    return {"deleted": True}


@router.post("/reference/{reference_id}/apply")
def apply_reference(
    reference_id: str,
    payload: ApplyReferenceRequest,
    container: ServiceContainer = Depends(get_container),
) -> dict:
    entry = _entry_or_404(container, reference_id)
    if not entry.profile or entry.status != "analyzed":
        raise NotFoundError("Analyze the reference video before applying its style.")

    characteristics = {**DEFAULT_ENABLED_CHARACTERISTICS, **payload.characteristics}
    settings_patch = build_settings_patch(entry.profile, payload.influence, characteristics)
    reference_context = build_reference_context(entry.profile)

    return {"settings_patch": settings_patch, "reference_context": reference_context}
