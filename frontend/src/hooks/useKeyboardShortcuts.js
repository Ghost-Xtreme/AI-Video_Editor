import { useEffect } from "react";
import { useEditor } from "../state/EditorContext";

export function useKeyboardShortcuts({ onRender, onCancel }) {
  const { state, actions } = useEditor();

  useEffect(() => {
    function handleKeyDown(event) {
      const target = event.target;
      const isTyping =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable;

      if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
        event.preventDefault();

        if (state.render.status !== "rendering") {
          onRender?.();
        }

        return;
      }

      if (event.key === "Escape") {
        if (state.render.status === "rendering") {
          onCancel?.();
          return;
        }

        if (state.ui.commandPreviewOpen) {
          actions.toggleCommandPreview();
          return;
        }

        if (state.ui.historyOpen) {
          actions.toggleHistory();
          return;
        }

        if (state.ui.settingsDrawerOpen) {
          actions.toggleSettingsDrawer();
        }
      }

      if (isTyping) return;

      if (event.key === "1" && state.screen === "editor") {
        actions.setStep("upload");
      }

      if (event.key === "2" && state.screen === "editor") {
        actions.setStep("preset");
      }

      if (event.key === "3" && state.screen === "editor") {
        actions.setStep("customize");
      }

      if (event.key === "4" && state.screen === "editor") {
        actions.setStep("render");
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [state, actions, onRender, onCancel]);
}
