import { useCallback } from "react";
import AppHeader from "./components/layout/AppHeader";
import EditorWorkspace from "./components/layout/EditorWorkspace";
import ModeSelectionScreen from "./components/mode/ModeSelectionScreen";
import HelpModal from "./components/overlays/HelpModal";
import HistoryModal from "./components/overlays/HistoryModal";
import Toast from "./components/common/Toast";
import { useKeyboardShortcuts } from "./hooks/useKeyboardShortcuts";
import { useRenderController } from "./hooks/useRenderController";
import { useEditor } from "./state/EditorContext";

export default function App() {
  const { state, actions } = useEditor();
  const renderController = useRenderController();
  const startRender = useCallback(() => {
    if (state.screen === "editor" && state.currentStep === "render") {
      renderController.start();
    } else if (state.screen === "editor" && state.files.video && state.files.voiceover) {
      actions.setStep("render");
    }
  }, [state, actions, renderController]);

  useKeyboardShortcuts({
    onRender: startRender,
    onCancel: renderController.cancel,
  });

  return (
    <div className={`app app--${state.screen} ${state.mode ? `app--${state.mode}` : ""}`}>
      <AppHeader />

      {state.screen === "mode" ? (
        <ModeSelectionScreen />
      ) : (
        <EditorWorkspace onRender={renderController.start} onCancel={renderController.cancel} />
      )}

      <HistoryModal />
      <HelpModal />
      <Toast toast={state.ui.toast} onClose={actions.hideToast} />
    </div>
  );
}
