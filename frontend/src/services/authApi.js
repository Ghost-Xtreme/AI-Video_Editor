import { API_URL } from "../config/editorConfig";
import { EditorApiError } from "./editorApi";

async function parseErrorMessage(response) {
  const fallback = `The server returned error ${response.status}.`;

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

async function postJson(path, body, signal) {
  const response = await fetch(`${API_URL}${path}`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });

  if (!response.ok) {
    throw new EditorApiError(await parseErrorMessage(response), {
      status: response.status,
    });
  }

  return response.json();
}

export async function getAuthProviders(signal) {
  const response = await fetch(`${API_URL}/auth/providers`, { signal });
  if (!response.ok) {
    throw new EditorApiError(await parseErrorMessage(response), {
      status: response.status,
    });
  }
  return response.json();
}

export async function getCurrentUser(signal) {
  const response = await fetch(`${API_URL}/auth/me`, {
    credentials: "include",
    signal,
  });

  if (response.status === 401) return null;
  if (!response.ok) {
    throw new EditorApiError(await parseErrorMessage(response), {
      status: response.status,
    });
  }

  return response.json();
}

export function signup({ email, password, displayName }, signal) {
  return postJson("/auth/signup", { email, password, display_name: displayName }, signal);
}

export function login({ email, password }, signal) {
  return postJson("/auth/login", { email, password }, signal);
}

export async function logout(signal) {
  const response = await fetch(`${API_URL}/auth/logout`, {
    method: "POST",
    credentials: "include",
    signal,
  });

  if (!response.ok) {
    throw new EditorApiError(await parseErrorMessage(response), {
      status: response.status,
    });
  }

  return response.json();
}

export function oauthStartUrl(provider) {
  return `${API_URL}/auth/${provider}/start`;
}
