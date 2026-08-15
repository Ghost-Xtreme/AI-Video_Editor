import { API_URL } from "../config/editorConfig";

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

async function fetchWithConnectionMessage(url, options) {
  try {
    return await fetch(url, options);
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

export async function renderVideo({
  videos,
  voiceover,
  timelineAssets = [],
  command,
  signal,
}) {
  const formData = new FormData();
  for (const video of videos) {
    formData.append("videos", video);
  }
  formData.append("voiceover", voiceover);
  formData.append("command", command);
  for (const asset of timelineAssets) {
    formData.append("timeline_assets", asset.file);
  }
  formData.append(
    "timeline_plan",
    JSON.stringify(
      timelineAssets.map((asset, assetIndex) => ({
        asset_index: assetIndex,
        start: Number(asset.start) || 0,
        duration: Number(asset.duration) || 3,
        position: asset.position || "center",
        width_percent: Number(asset.widthPercent) || 45,
        opacity: Number(asset.opacity) || 1,
        instruction: String(asset.instruction || ""),
      }))
    )
  );

  const response = await fetchWithConnectionMessage(
    `${API_URL}/render-with-captions`,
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
