import {
  CAPTION_POSITIONS,
  CAPTION_SIZES,
  CUT_INTENSITIES,
  OUTPUT_QUALITIES,
  TEXT_CASES,
  VIDEO_MODES,
  ZOOM_INTENSITIES,
} from "../config/editorConfig";

function getOptionCommand(collection, optionId) {
  return collection.find((option) => option.id === optionId)?.command || "";
}

function normalizeSentence(sentence) {
  const cleaned = String(sentence || "").trim().replace(/\s+/g, " ");

  if (!cleaned) return "";

  return /[.!?]$/.test(cleaned) ? cleaned : `${cleaned}.`;
}

function buildCaptionInstruction(captions) {
  if (!captions.enabled) {
    return "Do not add captions and render without captions.";
  }

  const size = getOptionCommand(CAPTION_SIZES, captions.size);
  const position = getOptionCommand(
    CAPTION_POSITIONS,
    captions.position
  );
  const textCase = getOptionCommand(TEXT_CASES, captions.textCase);
  const color = captions.color || "yellow";
  const wordCount = Math.min(
    6,
    Math.max(2, Number(captions.wordsPerCaption) || 4)
  );

  return normalizeSentence(
    `Add ${size} ${color} ${textCase} ${position} with ${wordCount} words per caption`
  );
}

function buildCutInstruction(cuts) {
  if (!cuts.enabled) {
    return "Keep pauses and do not add automatic jump cuts.";
  }

  return normalizeSentence(
    getOptionCommand(CUT_INTENSITIES, cuts.intensity)
  );
}

function buildMotionInstruction(motion) {
  if (!motion.zoomsEnabled) {
    return "Do not add automatic zooms.";
  }

  return normalizeSentence(
    getOptionCommand(ZOOM_INTENSITIES, motion.zoomIntensity)
  );
}

function buildCanvasInstruction(canvas) {
  return canvas.blurredBackground
    ? "Keep a blurred background around footage that does not fill the canvas."
    : "Use no blur and use a clean black background when padding is required.";
}

function buildQualityInstruction(output) {
  return normalizeSentence(
    getOptionCommand(OUTPUT_QUALITIES, output.quality)
  );
}

function buildDurationInstruction(output) {
  const duration = Number(output.duration);

  if (!Number.isFinite(duration) || duration <= 0) {
    return "";
  }

  return `Limit the final video to ${Math.min(600, duration)} seconds.`;
}

export function buildEditingCommand({
  mode,
  settings,
  customCommand,
  selectedPreset,
}) {
  const modeConfiguration = VIDEO_MODES[mode];

  if (!modeConfiguration) {
    throw new Error("A valid video mode must be selected.");
  }

  const instructions = [
    modeConfiguration.modeCommand,
    buildCaptionInstruction(settings.captions),
    buildCutInstruction(settings.cuts),
    buildMotionInstruction(settings.motion),
    buildCanvasInstruction(settings.canvas),
    buildQualityInstruction(settings.output),
    buildDurationInstruction(settings.output),
    selectedPreset?.customCommand || "",
    normalizeSentence(customCommand),
  ];

  return instructions.filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
}

export function buildCommandSummary({ mode, settings }) {
  const modeConfiguration = VIDEO_MODES[mode];
  const items = [];

  if (modeConfiguration) {
    items.push({
      label: "Format",
      value: `${modeConfiguration.name} (${modeConfiguration.ratio})`,
    });
  }

  items.push({
    label: "Captions",
    value: settings.captions.enabled
      ? `${settings.captions.size} ${settings.captions.color}, ${settings.captions.wordsPerCaption} words`
      : "Disabled",
  });

  items.push({
    label: "Cuts",
    value: settings.cuts.enabled
      ? `${settings.cuts.intensity} automatic cuts`
      : "No automatic cuts",
  });

  items.push({
    label: "Motion",
    value: settings.motion.zoomsEnabled
      ? `${settings.motion.zoomIntensity} punch zooms`
      : "No automatic zooms",
  });

  items.push({
    label: "Quality",
    value: settings.output.quality,
  });

  if (settings.output.duration) {
    items.push({
      label: "Duration",
      value: `${settings.output.duration} seconds maximum`,
    });
  }

  return items;
}

export function describeCommandCapabilities() {
  return [
    {
      title: "Canvas and format",
      examples: [
        "Vertical 9:16 Short",
        "Landscape 16:9 long video",
        "Square video",
        "Blurred or black background",
      ],
    },
    {
      title: "Captions",
      examples: [
        "Eight supported highlight colors",
        "Small, medium or large text",
        "Top, center or bottom position",
        "Two to six words per group",
      ],
    },
    {
      title: "Pacing",
      examples: [
        "Gentle silence cleanup",
        "Balanced automatic jump cuts",
        "Aggressive tight cuts",
        "Keep all natural pauses",
      ],
    },
    {
      title: "Motion",
      examples: [
        "No automatic zooms",
        "Gentle movement",
        "Balanced punch zooms",
        "Aggressive high-energy zooms",
      ],
    },
    {
      title: "Advanced (type in the box above)",
      examples: [
        `"skip the first 3 seconds"`,
        `"fade in and out"`,
        `"speed up 1.5x speed" / "slow motion"`,
        `"boost volume" / "quieter audio"`,
        `"9:16" / "4:5" / "1:1" aspect ratio`,
      ],
    },
  ];
}
