export const KOKORO_VOICES = [
  { id: "af_heart", label: "Heart" },
  { id: "af_bella", label: "Bella" },
  { id: "af_nicole", label: "Nicole" },
  { id: "af_sarah", label: "Sarah" },
  { id: "am_adam", label: "Adam" },
  { id: "am_michael", label: "Michael" },
];

export const TTS_STYLES = [
  { id: "neutral", label: "Neutral" },
  { id: "happy", label: "Happy" },
  { id: "excited", label: "Excited" },
  { id: "angry", label: "Angry" },
  { id: "sad", label: "Sad" },
  { id: "serious", label: "Serious" },
  { id: "calm", label: "Calm" },
  { id: "whisper", label: "Whisper" },
  { id: "fearful", label: "Fearful" },
  { id: "surprised", label: "Surprised" },
];

export const EMOTION_TAGS = [
  { id: "neutral", tag: "[neutral]", label: "Neutral" },
  { id: "emphasis", tag: "[emphasis]", label: "Emphasis" },
  { id: "happy", tag: "[happy]", label: "Happy" },
  { id: "excited", tag: "[excited]", label: "Excited" },
  { id: "angry", tag: "[angry]", label: "Angry" },
  { id: "sad", tag: "[sad]", label: "Sad" },
  { id: "serious", tag: "[serious]", label: "Serious" },
  { id: "calm", tag: "[calm]", label: "Calm" },
  { id: "whisper", tag: "[whisper]", label: "Whisper" },
  { id: "fearful", tag: "[fearful]", label: "Fearful" },
  { id: "surprised", tag: "[surprised]", label: "Surprised" },
];

export const PAUSE_TAGS = [
  { id: "pause", tag: "[pause]", label: "Short pause", ms: 400 },
  { id: "medium pause", tag: "[medium pause]", label: "Medium pause", ms: 1000 },
  { id: "long pause", tag: "[long pause]", label: "Long pause", ms: 2000 },
  { id: "very long pause", tag: "[very long pause]", label: "Very long pause", ms: 4000 },
];

export const PAUSE_OPTIONS = [
  { id: 0, label: "No pause" },
  { id: 400, label: "Short pause" },
  { id: 1000, label: "Medium pause" },
  { id: 2000, label: "Long pause" },
  { id: 4000, label: "Very long pause" },
];

export const SPEECH_LANGUAGES = [
  { code: "en-US", label: "English (US)" },
  { code: "en-GB", label: "English (UK)" },
  { code: "es-ES", label: "Spanish" },
  { code: "fr-FR", label: "French" },
  { code: "de-DE", label: "German" },
  { code: "it-IT", label: "Italian" },
  { code: "pt-BR", label: "Portuguese (Brazil)" },
  { code: "hi-IN", label: "Hindi" },
  { code: "ur-PK", label: "Urdu" },
  { code: "ar-SA", label: "Arabic" },
  { code: "ja-JP", label: "Japanese" },
  { code: "ko-KR", label: "Korean" },
  { code: "zh-CN", label: "Chinese (Mandarin)" },
  { code: "ru-RU", label: "Russian" },
  { code: "tr-TR", label: "Turkish" },
];
