import { API_URL } from "../config/editorConfig";

async function parseErrorMessage(response) {
  const fallback = `Voice generation failed (${response.status}).`;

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

export async function checkKokoroHealth(signal) {
  const response = await fetch(`${API_URL}/voice/status`, { signal });
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  const payload = await response.json();
  if (!payload.available) {
    const missing = payload.missing?.length ? ` Missing: ${payload.missing.join(", ")}.` : "";
    throw new Error(`Local voice generation is unavailable.${missing}`);
  }
  return payload;
}

export async function synthesizeSpeech({ text, voice, speed, signal }) {
  let response;

  try {
    response = await fetch(`${API_URL}/voice/tts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, voice, speed }),
      signal,
    });
  } catch (networkError) {
    if (networkError.name === "AbortError") throw networkError;
    throw new Error("AYNX Voice is offline. Start the backend on port 8000.");
  }

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  return response.blob();
}
