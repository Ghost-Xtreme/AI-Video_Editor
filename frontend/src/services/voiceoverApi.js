import { API_URL } from "../config/editorConfig";
import { EditorApiError } from "./editorApi";

async function parseErrorMessage(response) {
  const fallback = `The voice engine returned error ${response.status}.`;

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

export async function speakText({ text, voice = "Kore", style = "neutral", accent = "neutral", signal }) {
  const formData = new FormData();
  formData.append("text", text);
  formData.append("voice", voice);
  formData.append("style", style);
  formData.append("accent", accent);

  const response = await fetch(`${API_URL}/assistant/speak`, {
    method: "POST",
    body: formData,
    signal,
  });

  if (!response.ok) {
    throw new EditorApiError(await parseErrorMessage(response), {
      status: response.status,
    });
  }

  return response.blob();
}

export async function generateVoiceover({ segments, voice = "Kore", signal }) {
  const response = await fetch(`${API_URL}/assistant/voiceover`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      voice,
      segments: segments.map((segment) => ({
        text: segment.text,
        style: segment.style,
        accent: segment.accent,
        pause_after_ms: segment.pauseAfterMs,
      })),
    }),
    signal,
  });

  if (!response.ok) {
    throw new EditorApiError(await parseErrorMessage(response), {
      status: response.status,
    });
  }

  return response.blob();
}
