import {
  MAX_AUDIO_FILE_SIZE,
  MAX_VIDEO_FILE_SIZE,
  SUPPORTED_AUDIO_EXTENSIONS,
  SUPPORTED_VIDEO_EXTENSIONS,
} from "../config/editorConfig";

function getExtension(filename) {
  const parts = String(filename || "").toLowerCase().split(".");
  return parts.length > 1 ? parts.pop() : "";
}

function makeValidationResult(valid, error = "") {
  return { valid, error };
}

export function validateVideoFile(file) {
  if (!file) {
    return makeValidationResult(false, "Select a video file.");
  }

  const extension = getExtension(file.name);

  if (!SUPPORTED_VIDEO_EXTENSIONS.includes(extension)) {
    return makeValidationResult(
      false,
      `Unsupported video format. Use ${SUPPORTED_VIDEO_EXTENSIONS.join(", ")}.`
    );
  }

  if (file.size === 0) {
    return makeValidationResult(false, "The selected video is empty.");
  }

  if (file.size > MAX_VIDEO_FILE_SIZE) {
    return makeValidationResult(
      false,
      "The video exceeds the current 4 GB safety limit."
    );
  }

  return makeValidationResult(true);
}

export function validateAudioFile(file) {
  if (!file) {
    return makeValidationResult(false, "Select a voiceover file.");
  }

  const extension = getExtension(file.name);

  if (!SUPPORTED_AUDIO_EXTENSIONS.includes(extension)) {
    return makeValidationResult(
      false,
      `Unsupported voiceover format. Use ${SUPPORTED_AUDIO_EXTENSIONS.join(", ")}.`
    );
  }

  if (file.size === 0) {
    return makeValidationResult(false, "The selected voiceover is empty.");
  }

  if (file.size > MAX_AUDIO_FILE_SIZE) {
    return makeValidationResult(
      false,
      "The voiceover exceeds the current 1 GB safety limit."
    );
  }

  return makeValidationResult(true);
}

export function validateEditorFiles(video, voiceover) {
  const videoResult = validateVideoFile(video);
  const audioResult = validateAudioFile(voiceover);
  const errors = [];

  if (!videoResult.valid) errors.push(videoResult.error);
  if (!audioResult.valid) errors.push(audioResult.error);

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function acceptStringForType(type) {
  const extensions =
    type === "video"
      ? SUPPORTED_VIDEO_EXTENSIONS
      : SUPPORTED_AUDIO_EXTENSIONS;

  return extensions.map((extension) => `.${extension}`).join(",");
}

export function isLikelyVideo(file) {
  if (!file) return false;
  return file.type.startsWith("video/") ||
    SUPPORTED_VIDEO_EXTENSIONS.includes(getExtension(file.name));
}

export function isLikelyAudio(file) {
  if (!file) return false;
  return file.type.startsWith("audio/") ||
    SUPPORTED_AUDIO_EXTENSIONS.includes(getExtension(file.name));
}
