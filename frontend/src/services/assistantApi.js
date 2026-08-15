import { API_URL } from "../config/editorConfig";
import { EditorApiError } from "./editorApi";

async function parseErrorMessage(response) {
  const fallback = `The assistant returned error ${response.status}.`;

  try {
    const payload = await response.json();

    if (typeof payload.detail === "string") return payload.detail;
    if (payload.detail?.message) return payload.detail.message;
    if (payload.message) return payload.message;
    return fallback;
  } catch {
    return fallback;
  }
}

export async function getAssistantStatus(signal) {
  const response = await fetch(`${API_URL}/assistant/status`, {
    method: "GET",
    signal,
  });

  if (!response.ok) {
    throw new EditorApiError(await parseErrorMessage(response), {
      status: response.status,
    });
  }

  return response.json();
}

export async function sendAssistantMessage({
  message,
  history,
  video,
  referenceId,
  concise = false,
  signal,
}) {
  const formData = new FormData();
  formData.append("message", message);
  formData.append("history", JSON.stringify(history || []));
  formData.append("concise", String(concise));

  if (video) {
    formData.append("video", video);
  }

  if (referenceId) {
    formData.append("reference_id", referenceId);
  }

  const response = await fetch(`${API_URL}/assistant/chat`, {
    method: "POST",
    body: formData,
    signal,
  });

  if (!response.ok) {
    throw new EditorApiError(await parseErrorMessage(response), {
      status: response.status,
    });
  }

  return response.json();
}
