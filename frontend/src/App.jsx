import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import AppHeader from "./components/layout/AppHeader";
import HelpModal from "./components/overlays/HelpModal";
import HistoryModal from "./components/overlays/HistoryModal";
import Toast from "./components/common/Toast";
import LandingPage from "./landing/LandingPage";
import { getCurrentUser } from "./services/authApi";
import { useKeyboardShortcuts } from "./hooks/useKeyboardShortcuts";
import { useRenderController } from "./hooks/useRenderController";
import { useEditor } from "./state/EditorContext";

const AuthPage = lazy(() => import("./auth/AuthPage"));
const EditorWorkspace = lazy(() => import("./components/layout/EditorWorkspace"));
const ModeSelectionScreen = lazy(() => import("./components/mode/ModeSelectionScreen"));
const VoiceoverStudio = lazy(() => import("./components/voiceover/VoiceoverStudio"));

function ScreenFallback() {
  return <div className="app-loading">Loading…</div>;
}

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
    return <ScreenFallback />;
  }

  if (!authUser) {
    return (
      <Suspense fallback={<ScreenFallback />}>
        <AuthPage onAuthenticated={(user) => setAuthUser(user)} />
      </Suspense>
    );
  }

  return (
    <div className={`app app--${state.screen} ${state.mode ? `app--${state.mode}` : ""}`}>
      <AppHeader
        onBackToLanding={() => setEntered(false)}
        authUser={authUser}
        onLoggedOut={() => setAuthUser(false)}
      />

      <Suspense fallback={<ScreenFallback />}>
        {state.screen === "mode" ? (
          <ModeSelectionScreen />
        ) : state.screen === "voiceover-studio" ? (
          <VoiceoverStudio />
        ) : (
          <EditorWorkspace onRender={renderController.start} onCancel={renderController.cancel} />
        )}
      </Suspense>

      <HistoryModal />
      <HelpModal />
      <Toast toast={state.ui.toast} onClose={actions.hideToast} />
    </div>
  );
}
