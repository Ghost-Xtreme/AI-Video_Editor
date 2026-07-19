export function formatBytes(bytes, decimals = 1) {
  const numericBytes = Number(bytes);

  if (!Number.isFinite(numericBytes) || numericBytes <= 0) {
    return "0 B";
  }

  const units = ["B", "KB", "MB", "GB", "TB"];
  const unitIndex = Math.min(
    units.length - 1,
    Math.floor(Math.log(numericBytes) / Math.log(1024))
  );
  const value = numericBytes / 1024 ** unitIndex;

  return `${value.toFixed(unitIndex === 0 ? 0 : decimals)} ${units[unitIndex]}`;
}

export function formatClock(totalSeconds) {
  const safeSeconds = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;

  if (hours > 0) {
    return [hours, minutes, seconds]
      .map((part) => String(part).padStart(2, "0"))
      .join(":");
  }

  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function formatDateTime(value) {
  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) return "Unknown time";

  return new Intl.DateTimeFormat(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function formatRelativeTime(value) {
  const date = value instanceof Date ? value : new Date(value);
  const difference = Date.now() - date.getTime();

  if (!Number.isFinite(difference)) return "Unknown time";

  const seconds = Math.floor(difference / 1000);

  if (seconds < 10) return "Just now";
  if (seconds < 60) return `${seconds} seconds ago`;

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;

  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

export function truncateMiddle(text, maximumLength = 34) {
  const value = String(text || "");

  if (value.length <= maximumLength) return value;

  const sideLength = Math.floor((maximumLength - 3) / 2);
  return `${value.slice(0, sideLength)}...${value.slice(-sideLength)}`;
}

export function toTitleCase(value) {
  return String(value || "")
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

export function makeJobName(mode, sourceName) {
  const cleanedSource = String(sourceName || "video")
    .replace(/\.[^/.]+$/, "")
    .replace(/[^a-z0-9]+/gi, " ")
    .trim();
  const prefix = mode === "short" ? "Short" : "Long Video";

  return `${prefix} — ${cleanedSource || "Untitled"}`;
}

export function safeDownloadName(mode, sourceName) {
  const base = String(sourceName || "ai-edited-video")
    .replace(/\.[^/.]+$/, "")
    .replace(/[^a-z0-9-_]+/gi, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();

  return `${base || "ai-edited-video"}-${mode}.mp4`;
}
