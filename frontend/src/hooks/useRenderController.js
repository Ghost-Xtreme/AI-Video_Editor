import { useCallback, useEffect, useRef } from "react";
import { getPresetById } from "../data/editingPresets";
import {
  cancelRenderJob,
  fetchRenderJobResult,
  getRenderJobStatus,
  submitRenderJob,
} from "../services/editorApi";
import { useEditor } from "../state/EditorContext";
import { buildEditingCommand } from "../utils/commandBuilder";
import { makeJobName } from "../utils/formatters";
import { validateEditorFiles } from "../utils/fileValidation";

const POLL_INTERVAL_MS = 800;

function createJobId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return `job-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    const timeoutId = setTimeout(resolve, ms);

    signal?.addEventListener("abort", () => {
      clearTimeout(timeoutId);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });
}

export function useRenderController() {
  const { state, actions } = useEditor();
  const abortControllerRef = useRef(null);
  const timerRef = useRef(null);
  const resultUrlsRef = useRef(new Set());
  const jobIdRef = useRef(null);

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
      state.files.video,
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
    });

    abortControllerRef.current?.abort();
    abortControllerRef.current = new AbortController();
    const signal = abortControllerRef.current.signal;
    actions.startRender(command);

    try {
      const { job_id: jobId } = await submitRenderJob({
        video: state.files.video,
        voiceover: state.files.voiceover,
        command,
        signal,
      });
      jobIdRef.current = jobId;

      let status = null;

      while (true) {
        status = await getRenderJobStatus(jobId, signal);

        actions.updateRenderProgress({
          progress: status.progress,
          stageId: status.status,
          message: status.message,
        });

        if (["done", "failed", "cancelled"].includes(status.status)) {
          break;
        }

        await sleep(POLL_INTERVAL_MS, signal);
      }

      if (status.status === "cancelled") {
        actions.cancelRender();
        return;
      }

      if (status.status === "failed") {
        actions.failRender(status.error || status.message || "Rendering failed.");
        return;
      }

      const result = await fetchRenderJobResult(jobId, signal);
      const resultUrl = URL.createObjectURL(result.blob);
      resultUrlsRef.current.add(resultUrl);

      actions.completeRender({
        id: createJobId(),
        name: makeJobName(state.mode, state.files.video.name),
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
      jobIdRef.current = null;
    }
  }, [state, actions]);

  const cancel = useCallback(() => {
    if (jobIdRef.current) {
      cancelRenderJob(jobIdRef.current);
    }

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
