"""In-memory registry of uploaded reference videos and their analysis.

AYNX doesn't persist projects server-side at all today (everything lives in
the browser's React state until render time), so this mirrors that: an
in-process cache keyed by a UUID, alive for as long as the backend process
runs. It survives tab switches within a session but not a backend restart -
same honesty tradeoff as the rest of the app.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from threading import Lock

from app.services.reference_analysis import ReferenceProfile


@dataclass(slots=True)
class ReferenceEntry:
    id: str
    filename: str
    path: Path
    status: str  # uploaded | analyzing | analyzed | failed
    profile: ReferenceProfile | None = None
    error: str | None = None
    uploaded_at: str = ""
    analyzed_at: str | None = None


class ReferenceRegistry:
    def __init__(self):
        self._entries: dict[str, ReferenceEntry] = {}
        self._lock = Lock()

    def create(self, reference_id: str, filename: str, path: Path) -> ReferenceEntry:
        entry = ReferenceEntry(
            id=reference_id,
            filename=filename,
            path=path,
            status="uploaded",
            uploaded_at=datetime.now(timezone.utc).isoformat(),
        )
        with self._lock:
            self._entries[reference_id] = entry
        return entry

    def get(self, reference_id: str) -> ReferenceEntry | None:
        return self._entries.get(reference_id)

    def set_status(self, reference_id: str, status: str, error: str | None = None) -> None:
        entry = self._entries.get(reference_id)
        if entry:
            entry.status = status
            entry.error = error

    def set_profile(self, reference_id: str, profile: ReferenceProfile) -> None:
        entry = self._entries.get(reference_id)
        if entry:
            entry.profile = profile
            entry.status = "analyzed"
            entry.error = None
            entry.analyzed_at = datetime.now(timezone.utc).isoformat()

    def delete(self, reference_id: str) -> None:
        with self._lock:
            self._entries.pop(reference_id, None)
