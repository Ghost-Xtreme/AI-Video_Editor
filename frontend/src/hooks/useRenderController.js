import { useCallback, useEffect, useRef } from "react";
import { getPresetById } from "../data/editingPresets";
import { renderVideo } from "../services/editorApi";
import { useEditor } from "../state/EditorContext";
import { buildEditingCommand } from "../utils/commandBuilder";
import { makeJobName } from "../utils/formatters";
import { validateEditorFiles } from "../utils/fileValidation";

function createJobId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return `job-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function useRenderController() {
  const { state, actions } = useEditor();
  const abortControllerRef = useRef(null);
  const timerRef = useRef(null);
  const resultUrlsRef = useRef(new Set());

  useEffect(() => {
    if (state.render.status === "rendering") {
      timerRef.current = window.setInterval(actions.tickRender, 1000);
    } else if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }

    return () => {
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [state.render.status, actions]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();

      for (const url of resultUrlsRef.current) {
        URL.revokeObjectURL(url);
      }

      resultUrlsRef.current.clear();
    };
  }, []);

  const start = useCallback(async () => {
    if (state.render.status === "rendering") return;

    const validation = validateEditorFiles(
      state.files.videos,
      state.files.voiceover
    );

    if (!validation.valid) {
      actions.showToast({
        type: "error",
        title: "Media required",
        message: validation.errors.join(" "),
      });
      return;
    }

    const selectedPreset = getPresetById(state.selectedPresetId);
    const command = buildEditingCommand({
      mode: state.mode,
      settings: state.settings,
      customCommand: state.customCommand,
      selectedPreset,
      timelineAssets: state.files.timelineAssets,
    });

    abortControllerRef.current?.abort();
    abortControllerRef.current = new AbortController();
    actions.startRender(command);

    try {
      const result = await renderVideo({
        videos: state.files.videos,
        voiceover: state.files.voiceover,
        timelineAssets: state.files.timelineAssets,
        command,
        signal: abortControllerRef.current.signal,
      });
      const resultUrl = URL.createObjectURL(result.blob);
      resultUrlsRef.current.add(resultUrl);

      actions.completeRender({
        id: createJobId(),
        name: makeJobName(state.mode, state.files.videos[0].name),
        resultUrl,
        resultSize: result.size,
      });
    } catch (error) {
      if (error?.name === "AbortError") {
        actions.cancelRender();
        return;
      }

      actions.failRender(error.message || "Unknown rendering error.");
    } finally {
      abortControllerRef.current = null;
    }
  }, [state, actions]);

  const cancel = useCallback(() => {
    abortControllerRef.current?.abort();
  }, []);

  const forgetResultUrl = useCallback((url) => {
    if (!url) return;

    URL.revokeObjectURL(url);
    resultUrlsRef.current.delete(url);
  }, []);

  return {
    start,
    cancel,
    forgetResultUrl,
    isRendering: state.render.status === "rendering",
  };
}
