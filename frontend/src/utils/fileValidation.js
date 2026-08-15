import {
  MAX_AUDIO_FILE_SIZE,
  MAX_VIDEO_FILE_SIZE,
  SUPPORTED_AUDIO_EXTENSIONS,
  SUPPORTED_IMAGE_EXTENSIONS,
  SUPPORTED_VIDEO_EXTENSIONS,
  MAX_SOURCE_VIDEOS,
  MAX_TIMELINE_ASSETS,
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
  const videos = Array.isArray(video) ? video : video ? [video] : [];
  const audioResult = validateAudioFile(voiceover);
  const errors = [];

  if (!videos.length) {
    errors.push("Select at least one source video.");
  }
  if (videos.length > MAX_SOURCE_VIDEOS) {
    errors.push(`Select no more than ${MAX_SOURCE_VIDEOS} source videos.`);
  }
  for (const item of videos) {
    const result = validateVideoFile(item);
    if (!result.valid) errors.push(`${item?.name || "Video"}: ${result.error}`);
  }
  if (!audioResult.valid) errors.push(audioResult.error);

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function validateTimelineAsset(file) {
  if (!file) return makeValidationResult(false, "Select an image or video.");
  const extension = getExtension(file.name);
  const supported = [
    ...SUPPORTED_IMAGE_EXTENSIONS,
    ...SUPPORTED_VIDEO_EXTENSIONS,
  ];
  if (!supported.includes(extension)) {
    return makeValidationResult(
      false,
      `Unsupported timeline media. Use ${supported.join(", ")}.`
    );
  }
  if (file.size === 0) return makeValidationResult(false, "The file is empty.");
  if (file.size > MAX_VIDEO_FILE_SIZE) {
    return makeValidationResult(false, "The file exceeds the 4 GB safety limit.");
  }
  return makeValidationResult(true);
}

export function validateTimelineAssets(files) {
  const items = Array.from(files || []);
  if (items.length > MAX_TIMELINE_ASSETS) {
    return makeValidationResult(
      false,
      `A project can contain at most ${MAX_TIMELINE_ASSETS} timeline assets.`
    );
  }
  for (const file of items) {
    const result = validateTimelineAsset(file);
    if (!result.valid) return result;
  }
  return makeValidationResult(true);
}

export function acceptTimelineAssetString() {
  return [...SUPPORTED_IMAGE_EXTENSIONS, ...SUPPORTED_VIDEO_EXTENSIONS]
    .map((extension) => `.${extension}`)
    .join(",");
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
