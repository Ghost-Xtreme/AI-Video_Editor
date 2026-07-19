const STORAGE_KEY = "ai-video-editor:app-password";

export function getStoredAppPassword() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) || "";
  } catch {
    return "";
  }
}

export function setStoredAppPassword(password) {
  try {
    if (password) {
      window.localStorage.setItem(STORAGE_KEY, password);
    } else {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Storage may be unavailable (private browsing, etc.) - safe to ignore.
  }
}
