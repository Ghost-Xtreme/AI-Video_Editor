const KOKORO_URL = "http://127.0.0.1:8001";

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
  const response = await fetch(`${KOKORO_URL}/`, { signal });
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }
  return response.json();
}

export async function synthesizeSpeech({ text, voice, speed, signal }) {
  let response;

  try {
    response = await fetch(`${KOKORO_URL}/tts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, voice, speed }),
      signal,
    });
  } catch (networkError) {
    if (networkError.name === "AbortError") throw networkError;
    throw new Error("AYNX Voice service is offline. Start Kokoro on port 8001.");
  }

  if (!response.ok) {
    throw new Error("Voice generation failed");
  }

  return response.blob();
}
