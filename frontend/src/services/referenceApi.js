import { API_URL } from "../config/editorConfig";
import { EditorApiError } from "./editorApi";

async function parseErrorMessage(response) {
  const fallback = `The reference service returned error ${response.status}.`;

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

async function request(path, options) {
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, options);
  } catch (networkError) {
    if (networkError.name === "AbortError") throw networkError;
    throw new EditorApiError("Could not reach the backend.", { status: 0 });
  }

  if (!response.ok) {
    throw new EditorApiError(await parseErrorMessage(response), {
      status: response.status,
    });
  }

  return response.json();
}

export function uploadReferenceVideo(file, signal) {
  const formData = new FormData();
  formData.append("video", file);
  return request("/reference/upload", { method: "POST", body: formData, signal });
}

export function analyzeReference(referenceId, { force = false, signal } = {}) {
  const query = force ? "?force=true" : "";
  return request(`/reference/${referenceId}/analyze${query}`, {
    method: "POST",
    signal,
  });
}

export function getReference(referenceId, signal) {
  return request(`/reference/${referenceId}`, { signal });
}

export function deleteReference(referenceId, signal) {
  return request(`/reference/${referenceId}`, { method: "DELETE", signal });
}

export function applyReferenceStyle(referenceId, { influence, characteristics, signal }) {
  return request(`/reference/${referenceId}/apply`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ influence, characteristics }),
    signal,
  });
}

export function getReferenceCharacteristics(signal) {
  return request("/reference/characteristics", { signal });
}
