import { useCallback, useEffect, useState } from "react";
import AppHeader from "./components/layout/AppHeader";
import EditorWorkspace from "./components/layout/EditorWorkspace";
import ModeSelectionScreen from "./components/mode/ModeSelectionScreen";
import VoiceoverStudio from "./components/voiceover/VoiceoverStudio";
import HelpModal from "./components/overlays/HelpModal";
import HistoryModal from "./components/overlays/HistoryModal";
import Toast from "./components/common/Toast";
import LandingPage from "./landing/LandingPage";
import AuthPage from "./auth/AuthPage";
import { getCurrentUser } from "./services/authApi";
import { useKeyboardShortcuts } from "./hooks/useKeyboardShortcuts";
import { useRenderController } from "./hooks/useRenderController";
import { useEditor } from "./state/EditorContext";

export default function App() {
  const { state, actions } = useEditor();
  const renderController = useRenderController();
  const [entered, setEntered] = useState(false);
  const [authUser, setAuthUser] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    getCurrentUser(controller.signal)
      .then((user) => setAuthUser(user || false))
      .catch(() => setAuthUser(false));
    return () => controller.abort();
  }, []);

  const startRender = useCallback(() => {
    if (state.screen === "editor" && state.currentStep === "render") {
      renderController.start();
    } else if (state.screen === "editor" && state.files.videos.length && state.files.voiceover) {
      actions.setStep("render");
    }
  }, [state, actions, renderController]);

  useKeyboardShortcuts({
    onRender: startRender,
    onCancel: renderController.cancel,
  });

  if (!entered) {
    return (
      <LandingPage
        onEnter={() => {
          setEntered(true);
          window.scrollTo(0, 0);
        }}
      />
    );
  }

  if (authUser === null) {
    return <div className="app-loading">Loading…</div>;
  }

  if (!authUser) {
    return <AuthPage onAuthenticated={(user) => setAuthUser(user)} />;
  }

  return (
    <div className={`app app--${state.screen} ${state.mode ? `app--${state.mode}` : ""}`}>
      <AppHeader
        onBackToLanding={() => setEntered(false)}
        authUser={authUser}
        onLoggedOut={() => setAuthUser(false)}
      />

      {state.screen === "mode" ? (
        <ModeSelectionScreen />
      ) : state.screen === "voiceover-studio" ? (
        <VoiceoverStudio />
      ) : (
        <EditorWorkspace onRender={renderController.start} onCancel={renderController.cancel} />
      )}

      <HistoryModal />
      <HelpModal />
      <Toast toast={state.ui.toast} onClose={actions.hideToast} />
    </div>
  );
}
