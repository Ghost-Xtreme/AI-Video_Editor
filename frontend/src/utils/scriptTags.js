import { EMOTION_TAGS, PAUSE_TAGS } from "../config/voiceConfig";

const STYLE_TAG_MAP = Object.fromEntries(EMOTION_TAGS.map((item) => [item.id, item.id]));
const PAUSE_TAG_MAP = Object.fromEntries(PAUSE_TAGS.map((item) => [item.id, item.ms]));

export const TAG_PATTERN = /\[([a-zA-Z ]+)\]/g;

function normalizeWhitespace(text) {
  return text.replace(/\s+/g, " ").trim();
}

export function parseScriptToSegments(script) {
  const segments = [];
  let currentStyle = "neutral";
  let lastIndex = 0;
  let match;

  const pattern = new RegExp(TAG_PATTERN.source, "g");

  function pushText(text) {
    const trimmed = normalizeWhitespace(text);
    if (!trimmed) return;
    segments.push({ text: trimmed, style: currentStyle, pauseAfterMs: 0 });
  }

  while ((match = pattern.exec(script)) !== null) {
    pushText(script.slice(lastIndex, match.index));

    const key = match[1].trim().toLowerCase();

    if (STYLE_TAG_MAP[key]) {
      currentStyle = STYLE_TAG_MAP[key];
    } else if (PAUSE_TAG_MAP[key] !== undefined && segments.length) {
      const last = segments[segments.length - 1];
      last.pauseAfterMs = Math.max(last.pauseAfterMs, PAUSE_TAG_MAP[key]);
    }

    lastIndex = pattern.lastIndex;
  }

  pushText(script.slice(lastIndex));

  return segments;
}

const PAUSE_PUNCTUATION = {
  pause: ",",
  "medium pause": "...",
  "long pause": "......",
  "very long pause": ".........",
};

/**
 * Kokoro has no concept of AYNX's bracket tags - sending them literally would
 * get read aloud as garbled text. Pause tags become punctuation (a real,
 * working way to affect prosody); every other tag is dropped, keeping the
 * surrounding words intact.
 */
export function stripTagsForSpeech(script) {
  const pattern = new RegExp(TAG_PATTERN.source, "g");
  let result = "";
  let lastIndex = 0;
  let match;

  while ((match = pattern.exec(script)) !== null) {
    result += script.slice(lastIndex, match.index);

    const key = match[1].trim().toLowerCase();
    if (PAUSE_PUNCTUATION[key]) {
      result += PAUSE_PUNCTUATION[key];
    }
    // any other recognized/unrecognized tag is simply dropped

    lastIndex = pattern.lastIndex;
  }

  result += script.slice(lastIndex);

  return result.replace(/[ \t]{2,}/g, " ").trim();
}

function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function buildHighlightHtml(script) {
  const pattern = new RegExp(TAG_PATTERN.source, "g");
  let html = "";
  let lastIndex = 0;
  let match;

  while ((match = pattern.exec(script)) !== null) {
    const key = match[1].trim().toLowerCase();
    const isKnownTag = STYLE_TAG_MAP[key] !== undefined || PAUSE_TAG_MAP[key] !== undefined;

    html += escapeHtml(script.slice(lastIndex, match.index));
    html += isKnownTag
      ? `<span class="tts-tag-chip">${escapeHtml(match[0])}</span>`
      : escapeHtml(match[0]);

    lastIndex = pattern.lastIndex;
  }

  html += escapeHtml(script.slice(lastIndex));
  return `${html}\n`;
}
