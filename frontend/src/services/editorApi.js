import { API_URL } from "../config/editorConfig";
import { getStoredAppPassword } from "./appPassword";

export class EditorApiError extends Error {
  constructor(message, options = {}) {
    super(message);
    this.name = "EditorApiError";
    this.status = options.status || 0;
    this.details = options.details || null;
    this.cause = options.cause;
  }
}

function extractErrorMessage(payload, fallback) {
  if (!payload) return fallback;

  if (typeof payload === "string") return payload;

  if (typeof payload.detail === "string") {
    return payload.detail;
  }

  if (payload.detail?.message) {
    return payload.detail.message;
  }

  if (payload.message) return payload.message;
  return fallback;
}

async function parseErrorResponse(response) {
  const fallback = `The backend returned error ${response.status}.`;

  try {
    const payload = await response.json();
    return {
      message: extractErrorMessage(payload, fallback),
      details: payload,
    };
  } catch {
    try {
      const text = await response.text();
      return {
        message: text.trim() || fallback,
        details: text,
      };
    } catch {
      return {
        message: fallback,
        details: null,
      };
    }
  }
}

function withPasswordHeader(options) {
  const password = getStoredAppPassword();

  if (!password) return options;

  return {
    ...options,
    headers: {
      ...(options?.headers || {}),
      "X-App-Password": password,
    },
  };
}

async function fetchWithConnectionMessage(url, options) {
  try {
    return await fetch(url, withPasswordHeader(options));
  } catch (error) {
    if (error?.name === "AbortError") throw error;

    throw new EditorApiError(
      "Could not connect to the backend. Make sure Uvicorn is running on port 8000.",
      { cause: error }
    );
  }
}

export async function checkBackendHealth(signal) {
  const response = await fetchWithConnectionMessage(`${API_URL}/health`, {
    method: "GET",
    signal,
  });

  if (!response.ok) {
    const error = await parseErrorResponse(response);
    throw new EditorApiError(error.message, {
      status: response.status,
      details: error.details,
    });
  }

  return response.json();
}

export async function getBackendInformation(signal) {
  const response = await fetchWithConnectionMessage(`${API_URL}/`, {
    method: "GET",
    signal,
  });

  if (!response.ok) {
    const error = await parseErrorResponse(response);
    throw new EditorApiError(error.message, {
      status: response.status,
      details: error.details,
    });
  }

  return response.json();
}

export async function getCommandExamples(signal) {
  const response = await fetchWithConnectionMessage(
    `${API_URL}/command-examples`,
    {
      method: "GET",
      signal,
    }
  );

  if (!response.ok) {
    const error = await parseErrorResponse(response);
    throw new EditorApiError(error.message, {
      status: response.status,
      details: error.details,
    });
  }

  return response.json();
}

export async function submitRenderJob({ video, voiceover, command, signal }) {
  const formData = new FormData();
  formData.append("video", video);
  formData.append("voiceover", voiceover);
  formData.append("command", command);

  const response = await fetchWithConnectionMessage(`${API_URL}/jobs`, {
    method: "POST",
    body: formData,
    signal,
  });

  if (!response.ok) {
    const error = await parseErrorResponse(response);
    throw new EditorApiError(error.message, {
      status: response.status,
      details: error.details,
    });
  }

  return response.json();
}

export async function getRenderJobStatus(jobId, signal) {
  const response = await fetchWithConnectionMessage(
    `${API_URL}/jobs/${jobId}`,
    {
      method: "GET",
      signal,
    }
  );

  if (!response.ok) {
    const error = await parseErrorResponse(response);
    throw new EditorApiError(error.message, {
      status: response.status,
      details: error.details,
    });
  }

  return response.json();
}

export async function fetchRenderJobResult(jobId, signal) {
  const response = await fetchWithConnectionMessage(
    `${API_URL}/jobs/${jobId}/result`,
    {
      method: "GET",
      signal,
    }
  );

  if (!response.ok) {
    const error = await parseErrorResponse(response);
    throw new EditorApiError(error.message, {
      status: response.status,
      details: error.details,
    });
  }

  const blob = await response.blob();

  if (!blob.type.includes("video")) {
    throw new EditorApiError(
      "Rendering finished, but the backend did not return a video file."
    );
  }

  if (blob.size === 0) {
    throw new EditorApiError(
      "Rendering finished, but the returned video file is empty."
    );
  }

  return {
    blob,
    contentType: blob.type,
    size: blob.size,
    contentDisposition: response.headers.get("content-disposition"),
  };
}

export async function cancelRenderJob(jobId) {
  try {
    await fetch(`${API_URL}/jobs/${jobId}`, withPasswordHeader({ method: "DELETE" }));
  } catch {
    // Best-effort: the job may already be finished or the backend unreachable.
  }
}

export async function transcribeVoiceover({ voiceover, signal }) {
  const formData = new FormData();
  formData.append("voiceover", voiceover);

  const response = await fetchWithConnectionMessage(
    `${API_URL}/transcribe`,
    {
      method: "POST",
      body: formData,
      signal,
    }
  );

  if (!response.ok) {
    const error = await parseErrorResponse(response);
    throw new EditorApiError(error.message, {
      status: response.status,
      details: error.details,
    });
  }

  return response.json();
}

export async function uploadMedia({ video, voiceover, signal }) {
  const formData = new FormData();
  formData.append("video", video);

  if (voiceover) {
    formData.append("voiceover", voiceover);
  }

  const response = await fetchWithConnectionMessage(`${API_URL}/upload`, {
    method: "POST",
    body: formData,
    signal,
  });

  if (!response.ok) {
    const error = await parseErrorResponse(response);
    throw new EditorApiError(error.message, {
      status: response.status,
      details: error.details,
    });
  }

  return response.json();
}
