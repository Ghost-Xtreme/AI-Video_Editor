"""Application service container for route dependencies."""

from __future__ import annotations

from dataclasses import dataclass

from authlib.integrations.starlette_client import OAuth

from app.config import AppSettings, settings
from app.editing.command_parser import CommandParser
from app.rendering.orchestrator import RenderOrchestrator
from app.services.ai_assistant import AIAssistantService
from app.services.auth_store import AuthStore
from app.services.local_voice import LocalVoiceService
from app.services.media_probe import MediaProbeService
from app.services.oauth_registry import build_oauth
from app.services.reference_analysis import ReferenceAnalysisService
from app.services.reference_store import ReferenceRegistry
from app.services.storage import StorageService
from app.services.transcription import TranscriptionService
from app.services.voice_synthesis import VoiceSynthesisService


@dataclass(slots=True)
class ServiceContainer:
    config: AppSettings
    storage: StorageService
    parser: CommandParser
    probe: MediaProbeService
    transcription: TranscriptionService
    orchestrator: RenderOrchestrator
    assistant: AIAssistantService
    voice: VoiceSynthesisService
    local_voice: LocalVoiceService
    auth: AuthStore
    oauth: OAuth
    reference_analysis: ReferenceAnalysisService
    reference_store: ReferenceRegistry


def build_container(config: AppSettings = settings) -> ServiceContainer:
    storage = StorageService(config)
    parser = CommandParser()
    probe = MediaProbeService(config)
    transcription = TranscriptionService(config)
    orchestrator = RenderOrchestrator(
        config=config,
        parser=parser,
        probe=probe,
        transcription=transcription,
    )
    assistant = AIAssistantService(config=config, probe=probe)
    voice = VoiceSynthesisService(config=config)
    local_voice = LocalVoiceService(config=config)
    auth = AuthStore(config.auth_db_path)
    auth.init_schema()
    oauth = build_oauth(config)
    reference_analysis = ReferenceAnalysisService(config=config, probe=probe)
    reference_store = ReferenceRegistry()
    return ServiceContainer(
        config=config,
        storage=storage,
        parser=parser,
        probe=probe,
        transcription=transcription,
        orchestrator=orchestrator,
        assistant=assistant,
        voice=voice,
        local_voice=local_voice,
        auth=auth,
        oauth=oauth,
        reference_analysis=reference_analysis,
        reference_store=reference_store,
    )


container = build_container()


def get_container() -> ServiceContainer:
    return container
