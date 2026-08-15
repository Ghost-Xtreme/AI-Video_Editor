export const API_URL = "http://127.0.0.1:8000";

export const APP_VERSION = "3.1.0";

export const SUPPORTED_IMAGE_EXTENSIONS = ["jpg", "jpeg", "png", "webp", "bmp"];

export const MAX_SOURCE_VIDEOS = 20;
export const MAX_TIMELINE_ASSETS = 20;

export const VIDEO_MODES = {
  short: {
    id: "short",
    name: "Short vertical video",
    compactName: "Vertical Short",
    ratio: "9:16",
    width: 1080,
    height: 1920,
    description:
      "High-retention vertical videos for YouTube Shorts, TikTok and Instagram Reels.",
    audience: "Mobile-first viewers",
    recommendedDuration: "15–60 seconds",
    workflow: "Fast pacing, bold captions and frequent visual movement",
    icon: "portrait",
    accent: "violet",
    modeCommand: "Create a vertical 9:16 short video.",
  },
  long: {
    id: "long",
    name: "Long landscape video",
    compactName: "Landscape Video",
    ratio: "16:9",
    width: 1920,
    height: 1080,
    description:
      "Structured landscape videos for full YouTube uploads, tutorials and desktop viewing.",
    audience: "YouTube and desktop viewers",
    recommendedDuration: "2–30 minutes",
    workflow: "Natural pacing, readable captions and controlled visual movement",
    icon: "landscape",
    accent: "cyan",
    modeCommand:
      "Create a landscape horizontal 16:9 long video and keep the full duration.",
  },
};

export const CAPTION_COLORS = [
  {
    id: "yellow",
    name: "Yellow",
    hex: "#ffd700",
    description: "High visibility for energetic gaming content",
  },
  {
    id: "white",
    name: "White",
    hex: "#ffffff",
    description: "Clean and neutral for professional videos",
  },
  {
    id: "green",
    name: "Green",
    hex: "#00ff66",
    description: "Bright, playful and easy to identify",
  },
  {
    id: "blue",
    name: "Blue",
    hex: "#3b82f6",
    description: "Calm and polished for tutorials",
  },
  {
    id: "red",
    name: "Red",
    hex: "#ff3b30",
    description: "Urgent emphasis for dramatic moments",
  },
  {
    id: "pink",
    name: "Pink",
    hex: "#ff4fd8",
    description: "Expressive and modern creator style",
  },
  {
    id: "orange",
    name: "Orange",
    hex: "#ff8c00",
    description: "Warm attention color for highlights",
  },
  {
    id: "purple",
    name: "Purple",
    hex: "#8a2be2",
    description: "Distinctive color for branded edits",
  },
];

export const CAPTION_SIZES = [
  {
    id: "small",
    name: "Small",
    command: "small captions",
    description: "Best for landscape videos with detailed visuals",
  },
  {
    id: "medium",
    name: "Medium",
    command: "medium captions",
    description: "Balanced size for most videos",
  },
  {
    id: "large",
    name: "Large",
    command: "large captions",
    description: "High-retention size for vertical Shorts",
  },
];

export const CAPTION_POSITIONS = [
  {
    id: "top",
    name: "Top",
    command: "captions at top",
    description: "Keeps captions away from central action",
  },
  {
    id: "center",
    name: "Center",
    command: "captions at center",
    description: "Maximum readability and attention",
  },
  {
    id: "bottom",
    name: "Bottom",
    command: "captions at bottom",
    description: "Classic subtitle placement",
  },
];

export const TEXT_CASES = [
  {
    id: "upper",
    name: "UPPERCASE",
    command: "uppercase captions",
  },
  {
    id: "title",
    name: "Title Case",
    command: "title case captions",
  },
  {
    id: "lower",
    name: "lowercase",
    command: "lowercase captions",
  },
];

export const CUT_INTENSITIES = [
  {
    id: "gentle",
    name: "Gentle",
    command: "remove long pauses",
    description: "Removes only obvious dead space",
  },
  {
    id: "balanced",
    name: "Balanced",
    command: "remove pauses and add automatic jump cuts",
    description: "Good pacing while preserving natural speech",
  },
  {
    id: "aggressive",
    name: "Aggressive",
    command: "use aggressive tight jump cuts and remove all long pauses",
    description: "Maximum retention for high-energy content",
  },
];

export const ZOOM_INTENSITIES = [
  {
    id: "gentle",
    name: "Gentle",
    command: "use subtle dynamic zooms",
    description: "Occasional movement without distraction",
  },
  {
    id: "balanced",
    name: "Balanced",
    command: "use dynamic punch zooms",
    description: "Regular punch-ins on important moments",
  },
  {
    id: "aggressive",
    name: "Aggressive",
    command: "use aggressive strong punch zooms",
    description: "Frequent high-energy visual emphasis",
  },
];

export const OUTPUT_QUALITIES = [
  {
    id: "quick",
    name: "Quick preview",
    command: "quick render",
    description: "Faster processing with a larger file",
    badge: "FASTEST",
  },
  {
    id: "standard",
    name: "Standard",
    command: "standard quality",
    description: "Balanced quality and rendering time",
    badge: "RECOMMENDED",
  },
  {
    id: "high",
    name: "High quality",
    command: "high quality",
    description: "Best image quality with slower rendering",
    badge: "BEST QUALITY",
  },
];

export const RENDER_STAGES = [
  {
    id: "uploading",
    label: "Uploading media",
    description: "Sending the selected files to the local backend",
    startsAt: 0,
  },
  {
    id: "transcribing",
    label: "Understanding voiceover",
    description: "Whisper is generating text and word timestamps",
    startsAt: 4,
  },
  {
    id: "planning",
    label: "Building edit timeline",
    description: "Converting instructions into cuts, captions and motion",
    startsAt: 15,
  },
  {
    id: "cutting",
    label: "Applying cuts",
    description: "Removing pauses and rebuilding synchronized media",
    startsAt: 25,
  },
  {
    id: "rendering",
    label: "Rendering effects",
    description: "Applying formatting, zooms, captions and encoding",
    startsAt: 40,
  },
  {
    id: "finalizing",
    label: "Finalizing output",
    description: "Preparing the downloadable MP4 file",
    startsAt: 90,
  },
];

export const SUPPORTED_VIDEO_EXTENSIONS = [
  "mp4",
  "mov",
  "mkv",
  "webm",
  "avi",
  "m4v",
];

export const SUPPORTED_AUDIO_EXTENSIONS = [
  "mp3",
  "wav",
  "m4a",
  "aac",
  "ogg",
  "flac",
  "opus",
];

export const MAX_VIDEO_FILE_SIZE = 4 * 1024 * 1024 * 1024;
export const MAX_AUDIO_FILE_SIZE = 1024 * 1024 * 1024;

export const DEFAULT_SHORT_SETTINGS = {
  captions: {
    enabled: true,
    color: "yellow",
    size: "large",
    position: "center",
    textCase: "upper",
    wordsPerCaption: 3,
  },
  cuts: {
    enabled: true,
    intensity: "balanced",
  },
  motion: {
    zoomsEnabled: true,
    zoomIntensity: "balanced",
  },
  canvas: {
    blurredBackground: true,
  },
  output: {
    quality: "standard",
    duration: "",
  },
};

export const DEFAULT_LONG_SETTINGS = {
  captions: {
    enabled: true,
    color: "white",
    size: "small",
    position: "bottom",
    textCase: "title",
    wordsPerCaption: 5,
  },
  cuts: {
    enabled: true,
    intensity: "gentle",
  },
  motion: {
    zoomsEnabled: false,
    zoomIntensity: "gentle",
  },
  canvas: {
    blurredBackground: false,
  },
  output: {
    quality: "standard",
    duration: "",
  },
};
