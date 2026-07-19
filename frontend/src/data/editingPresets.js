export const EDITING_PRESETS = [
  {
    id: "viral-gaming-short",
    mode: "short",
    category: "Gaming",
    name: "Viral Gaming",
    subtitle: "Fast, loud and retention-focused",
    description:
      "A high-energy Roblox and gameplay preset with aggressive jump cuts, frequent punch zooms and large highlighted captions.",
    icon: "gamepad",
    accent: "violet",
    recommended: true,
    tags: ["Gaming", "Fast cuts", "Punch zooms", "Bold captions"],
    features: [
      "Aggressive silence removal",
      "Strong punch zooms every few seconds",
      "Two-word yellow caption groups",
      "High-visibility centered typography",
    ],
    settings: {
      captions: {
        enabled: true,
        color: "yellow",
        size: "large",
        position: "center",
        textCase: "upper",
        wordsPerCaption: 2,
      },
      cuts: {
        enabled: true,
        intensity: "aggressive",
      },
      motion: {
        zoomsEnabled: true,
        zoomIntensity: "aggressive",
      },
      canvas: {
        blurredBackground: true,
      },
      output: {
        quality: "standard",
        duration: "",
      },
    },
    customCommand:
      "Create high energy maximum editing for Roblox gameplay and emphasize exciting moments.",
  },
  {
    id: "story-gaming-short",
    mode: "short",
    category: "Gaming",
    name: "Gameplay Story",
    subtitle: "Narrative pacing connected to gameplay",
    description:
      "A story-first gaming edit that keeps the narration understandable while using controlled motion to maintain attention.",
    icon: "story",
    accent: "blue",
    recommended: true,
    tags: ["Storytelling", "Gaming", "Balanced", "YouTube Short"],
    features: [
      "Balanced jump cuts",
      "Regular but controlled punch zooms",
      "Three-word animated captions",
      "Blurred vertical canvas for landscape gameplay",
    ],
    settings: {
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
        quality: "high",
        duration: "",
      },
    },
    customCommand:
      "Keep the story easy to follow and connect visual emphasis to important narration moments.",
  },
  {
    id: "challenge-short",
    mode: "short",
    category: "Gaming",
    name: "Challenge Video",
    subtitle: "Dramatic pacing for wins, fails and reveals",
    description:
      "Designed for challenges, obbies and progress videos where tension increases before the final result.",
    icon: "trophy",
    accent: "orange",
    recommended: false,
    tags: ["Challenge", "Tension", "Gaming", "Dramatic"],
    features: [
      "Tight dead-space removal",
      "Strong zoom emphasis",
      "Orange two-word captions",
      "High-quality vertical output",
    ],
    settings: {
      captions: {
        enabled: true,
        color: "orange",
        size: "large",
        position: "center",
        textCase: "upper",
        wordsPerCaption: 2,
      },
      cuts: {
        enabled: true,
        intensity: "aggressive",
      },
      motion: {
        zoomsEnabled: true,
        zoomIntensity: "aggressive",
      },
      canvas: {
        blurredBackground: true,
      },
      output: {
        quality: "high",
        duration: "",
      },
    },
    customCommand:
      "Make the challenge feel increasingly difficult and emphasize the ending as the payoff.",
  },
  {
    id: "clean-tutorial-short",
    mode: "short",
    category: "Education",
    name: "Clean Tutorial",
    subtitle: "Clear instruction with modern pacing",
    description:
      "A readable tutorial style that removes long pauses but avoids distracting motion during important explanations.",
    icon: "book",
    accent: "cyan",
    recommended: true,
    tags: ["Tutorial", "Educational", "Clean", "Readable"],
    features: [
      "Balanced pause removal",
      "Gentle dynamic zooms",
      "White title-case captions",
      "Three-word caption groups",
    ],
    settings: {
      captions: {
        enabled: true,
        color: "white",
        size: "large",
        position: "center",
        textCase: "title",
        wordsPerCaption: 3,
      },
      cuts: {
        enabled: true,
        intensity: "balanced",
      },
      motion: {
        zoomsEnabled: true,
        zoomIntensity: "gentle",
      },
      canvas: {
        blurredBackground: true,
      },
      output: {
        quality: "high",
        duration: "",
      },
    },
    customCommand:
      "Prioritize clarity and keep every instructional sentence easy to understand.",
  },
  {
    id: "quick-tips-short",
    mode: "short",
    category: "Education",
    name: "Quick Tips",
    subtitle: "Compact information with rapid delivery",
    description:
      "Built for lists, tips and short explainers where each sentence should arrive quickly and clearly.",
    icon: "lightning",
    accent: "yellow",
    recommended: false,
    tags: ["Tips", "List", "Educational", "Fast"],
    features: [
      "Aggressive pause removal",
      "Balanced punch zooms",
      "Yellow three-word captions",
      "Quick preview rendering",
    ],
    settings: {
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
        intensity: "aggressive",
      },
      motion: {
        zoomsEnabled: true,
        zoomIntensity: "balanced",
      },
      canvas: {
        blurredBackground: true,
      },
      output: {
        quality: "quick",
        duration: "",
      },
    },
    customCommand:
      "Make every tip feel separate, direct and immediately useful.",
  },
  {
    id: "cinematic-story-short",
    mode: "short",
    category: "Story",
    name: "Cinematic Story",
    subtitle: "Controlled pacing with premium typography",
    description:
      "A calmer story preset for emotional narration, personal stories and cinematic vertical clips.",
    icon: "film",
    accent: "pink",
    recommended: false,
    tags: ["Cinematic", "Story", "Emotional", "Premium"],
    features: [
      "Gentle pause cleanup",
      "Subtle movement",
      "White title-case captions",
      "High-quality encoding",
    ],
    settings: {
      captions: {
        enabled: true,
        color: "white",
        size: "large",
        position: "bottom",
        textCase: "title",
        wordsPerCaption: 4,
      },
      cuts: {
        enabled: true,
        intensity: "gentle",
      },
      motion: {
        zoomsEnabled: true,
        zoomIntensity: "gentle",
      },
      canvas: {
        blurredBackground: true,
      },
      output: {
        quality: "high",
        duration: "",
      },
    },
    customCommand:
      "Use calm premium pacing and preserve emotional pauses that support the story.",
  },
  {
    id: "reaction-short",
    mode: "short",
    category: "Entertainment",
    name: "Reaction Energy",
    subtitle: "Immediate reactions and bold emphasis",
    description:
      "A strong reaction-video preset with energetic cuts and colorful captions for expressive moments.",
    icon: "reaction",
    accent: "pink",
    recommended: false,
    tags: ["Reaction", "Entertainment", "Expressive", "Fast"],
    features: [
      "Aggressive jump cuts",
      "Aggressive punch zooms",
      "Pink uppercase captions",
      "Two words per caption",
    ],
    settings: {
      captions: {
        enabled: true,
        color: "pink",
        size: "large",
        position: "center",
        textCase: "upper",
        wordsPerCaption: 2,
      },
      cuts: {
        enabled: true,
        intensity: "aggressive",
      },
      motion: {
        zoomsEnabled: true,
        zoomIntensity: "aggressive",
      },
      canvas: {
        blurredBackground: true,
      },
      output: {
        quality: "standard",
        duration: "",
      },
    },
    customCommand:
      "Emphasize reactions, surprises and emotionally expressive words.",
  },
  {
    id: "motivational-short",
    mode: "short",
    category: "Story",
    name: "Motivational",
    subtitle: "Strong statements with uplifting momentum",
    description:
      "Designed for motivational voiceovers where important phrases should feel direct and memorable.",
    icon: "spark",
    accent: "green",
    recommended: false,
    tags: ["Motivation", "Story", "Powerful", "Clean"],
    features: [
      "Balanced silence removal",
      "Strong but controlled zooms",
      "Green uppercase captions",
      "High-quality output",
    ],
    settings: {
      captions: {
        enabled: true,
        color: "green",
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
        zoomIntensity: "aggressive",
      },
      canvas: {
        blurredBackground: true,
      },
      output: {
        quality: "high",
        duration: "",
      },
    },
    customCommand:
      "Make the strongest motivational statements feel powerful and memorable.",
  },
  {
    id: "minimal-short",
    mode: "short",
    category: "Professional",
    name: "Minimal Creator",
    subtitle: "Simple typography and restrained motion",
    description:
      "A clean creator style for professional messages that should feel modern without excessive movement.",
    icon: "minimal",
    accent: "slate",
    recommended: false,
    tags: ["Minimal", "Professional", "Clean", "Creator"],
    features: [
      "Gentle pause cleanup",
      "No punch zooms",
      "White title-case captions",
      "No blurred background",
    ],
    settings: {
      captions: {
        enabled: true,
        color: "white",
        size: "large",
        position: "bottom",
        textCase: "title",
        wordsPerCaption: 4,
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
        quality: "high",
        duration: "",
      },
    },
    customCommand:
      "Keep the design restrained, clean and suitable for a professional creator.",
  },
  {
    id: "social-announcement-short",
    mode: "short",
    category: "Professional",
    name: "Social Announcement",
    subtitle: "Clear and energetic promotional update",
    description:
      "Useful for product updates, game launches, announcements and calls to action.",
    icon: "megaphone",
    accent: "blue",
    recommended: false,
    tags: ["Announcement", "Launch", "Promotion", "CTA"],
    features: [
      "Balanced pacing",
      "Dynamic punch zooms",
      "Blue uppercase captions",
      "Three-word groups",
    ],
    settings: {
      captions: {
        enabled: true,
        color: "blue",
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
    },
    customCommand:
      "Present the announcement clearly and make the call to action feel important.",
  },
  {
    id: "youtube-gaming-long",
    mode: "long",
    category: "Gaming",
    name: "YouTube Gaming",
    subtitle: "Natural gameplay pacing with clean narration",
    description:
      "A full YouTube gaming preset that removes distracting pauses while preserving gameplay context and story flow.",
    icon: "gamepad",
    accent: "violet",
    recommended: true,
    tags: ["Gaming", "YouTube", "Long form", "Story"],
    features: [
      "Gentle silence cleanup",
      "Subtle dynamic zooms",
      "Small white bottom captions",
      "High-quality landscape output",
    ],
    settings: {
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
        zoomsEnabled: true,
        zoomIntensity: "gentle",
      },
      canvas: {
        blurredBackground: false,
      },
      output: {
        quality: "high",
        duration: "",
      },
    },
    customCommand:
      "Preserve gameplay continuity and keep the long-form story comfortable to watch.",
  },
  {
    id: "gaming-commentary-long",
    mode: "long",
    category: "Gaming",
    name: "Gaming Commentary",
    subtitle: "Commentary-led video with balanced energy",
    description:
      "For narrated gameplay where the voiceover is the main story and the visuals support each point.",
    icon: "microphone",
    accent: "orange",
    recommended: false,
    tags: ["Commentary", "Gaming", "Narrated", "Balanced"],
    features: [
      "Balanced pause removal",
      "Balanced punch zooms",
      "Yellow bottom captions",
      "Four-word caption groups",
    ],
    settings: {
      captions: {
        enabled: true,
        color: "yellow",
        size: "small",
        position: "bottom",
        textCase: "title",
        wordsPerCaption: 4,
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
        blurredBackground: false,
      },
      output: {
        quality: "high",
        duration: "",
      },
    },
    customCommand:
      "Let the commentary lead the edit while keeping gameplay movement interesting.",
  },
  {
    id: "documentary-long",
    mode: "long",
    category: "Story",
    name: "Documentary",
    subtitle: "Patient storytelling and readable subtitles",
    description:
      "A restrained landscape preset for documentary narration, case studies and informative storytelling.",
    icon: "documentary",
    accent: "slate",
    recommended: false,
    tags: ["Documentary", "Story", "Informative", "Calm"],
    features: [
      "Gentle pause cleanup",
      "No automatic punch zooms",
      "Small white bottom captions",
      "High-quality encoding",
    ],
    settings: {
      captions: {
        enabled: true,
        color: "white",
        size: "small",
        position: "bottom",
        textCase: "title",
        wordsPerCaption: 6,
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
        quality: "high",
        duration: "",
      },
    },
    customCommand:
      "Maintain a patient documentary rhythm and preserve meaningful pauses.",
  },
  {
    id: "explainer-long",
    mode: "long",
    category: "Education",
    name: "Detailed Explainer",
    subtitle: "Structured education with clean pacing",
    description:
      "A long-form educational preset for lessons, technical explanations and detailed walkthroughs.",
    icon: "book",
    accent: "cyan",
    recommended: true,
    tags: ["Education", "Explainer", "Tutorial", "Structured"],
    features: [
      "Balanced silence removal",
      "Gentle visual movement",
      "Small blue bottom captions",
      "Five-word groups for readability",
    ],
    settings: {
      captions: {
        enabled: true,
        color: "blue",
        size: "small",
        position: "bottom",
        textCase: "title",
        wordsPerCaption: 5,
      },
      cuts: {
        enabled: true,
        intensity: "balanced",
      },
      motion: {
        zoomsEnabled: true,
        zoomIntensity: "gentle",
      },
      canvas: {
        blurredBackground: false,
      },
      output: {
        quality: "high",
        duration: "",
      },
    },
    customCommand:
      "Keep technical explanations structured, clear and easy to follow from start to finish.",
  },
  {
    id: "software-tutorial-long",
    mode: "long",
    category: "Education",
    name: "Software Tutorial",
    subtitle: "Clear screen recording with minimal obstruction",
    description:
      "Designed for coding, software and screen-recorded tutorials where interface details must remain visible.",
    icon: "monitor",
    accent: "green",
    recommended: false,
    tags: ["Software", "Tutorial", "Screen recording", "Clean"],
    features: [
      "Balanced pause removal",
      "No automatic zooms",
      "Small green bottom captions",
      "No blurred canvas",
    ],
    settings: {
      captions: {
        enabled: true,
        color: "green",
        size: "small",
        position: "bottom",
        textCase: "title",
        wordsPerCaption: 5,
      },
      cuts: {
        enabled: true,
        intensity: "balanced",
      },
      motion: {
        zoomsEnabled: false,
        zoomIntensity: "gentle",
      },
      canvas: {
        blurredBackground: false,
      },
      output: {
        quality: "high",
        duration: "",
      },
    },
    customCommand:
      "Keep screen details readable and avoid movement that hides interface elements.",
  },
  {
    id: "podcast-long",
    mode: "long",
    category: "Professional",
    name: "Video Podcast",
    subtitle: "Natural conversation with polished cleanup",
    description:
      "A comfortable long-form preset for podcasts, interviews and spoken discussions.",
    icon: "podcast",
    accent: "pink",
    recommended: false,
    tags: ["Podcast", "Interview", "Conversation", "Long form"],
    features: [
      "Gentle pause cleanup",
      "No distracting zooms",
      "Small white bottom captions",
      "Full-duration landscape output",
    ],
    settings: {
      captions: {
        enabled: true,
        color: "white",
        size: "small",
        position: "bottom",
        textCase: "title",
        wordsPerCaption: 6,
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
    },
    customCommand:
      "Preserve conversational timing while removing only uncomfortable dead space.",
  },
  {
    id: "business-presentation-long",
    mode: "long",
    category: "Professional",
    name: "Business Presentation",
    subtitle: "Corporate clarity with restrained styling",
    description:
      "A professional preset for startup presentations, product demos and business updates.",
    icon: "briefcase",
    accent: "blue",
    recommended: false,
    tags: ["Business", "Presentation", "Professional", "Product"],
    features: [
      "Balanced pause cleanup",
      "Subtle motion emphasis",
      "Small blue bottom captions",
      "High-quality output",
    ],
    settings: {
      captions: {
        enabled: true,
        color: "blue",
        size: "small",
        position: "bottom",
        textCase: "title",
        wordsPerCaption: 5,
      },
      cuts: {
        enabled: true,
        intensity: "balanced",
      },
      motion: {
        zoomsEnabled: true,
        zoomIntensity: "gentle",
      },
      canvas: {
        blurredBackground: false,
      },
      output: {
        quality: "high",
        duration: "",
      },
    },
    customCommand:
      "Use restrained professional pacing suitable for a business audience.",
  },
  {
    id: "clean-vlog-long",
    mode: "long",
    category: "Story",
    name: "Clean Vlog",
    subtitle: "Personal storytelling with gentle energy",
    description:
      "A polished vlog preset that keeps natural personality while removing awkward pauses.",
    icon: "camera",
    accent: "orange",
    recommended: false,
    tags: ["Vlog", "Personal", "Story", "Lifestyle"],
    features: [
      "Balanced silence removal",
      "Gentle punch zooms",
      "Small orange bottom captions",
      "High-quality landscape video",
    ],
    settings: {
      captions: {
        enabled: true,
        color: "orange",
        size: "small",
        position: "bottom",
        textCase: "title",
        wordsPerCaption: 5,
      },
      cuts: {
        enabled: true,
        intensity: "balanced",
      },
      motion: {
        zoomsEnabled: true,
        zoomIntensity: "gentle",
      },
      canvas: {
        blurredBackground: false,
      },
      output: {
        quality: "high",
        duration: "",
      },
    },
    customCommand:
      "Keep the personality natural while making the vlog feel polished and intentional.",
  },
  {
    id: "no-captions-long",
    mode: "long",
    category: "Minimal",
    name: "Clean Footage",
    subtitle: "No captions and minimal automated effects",
    description:
      "A simple long-form render for footage that already contains graphics or should remain visually untouched.",
    icon: "film",
    accent: "slate",
    recommended: false,
    tags: ["No captions", "Minimal", "Clean", "Landscape"],
    features: [
      "Gentle silence cleanup",
      "No automatic zooms",
      "No generated captions",
      "High-quality landscape output",
    ],
    settings: {
      captions: {
        enabled: false,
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
        quality: "high",
        duration: "",
      },
    },
    customCommand:
      "Keep the source image clean and avoid adding generated text or strong motion effects.",
  },
];

export const PRESET_CATEGORIES = [
  "All",
  "Recommended",
  "Gaming",
  "Education",
  "Story",
  "Entertainment",
  "Professional",
  "Minimal",
];

export function getPresetsForMode(mode) {
  return EDITING_PRESETS.filter((preset) => preset.mode === mode);
}

export function getRecommendedPresets(mode) {
  return EDITING_PRESETS.filter(
    (preset) => preset.mode === mode && preset.recommended
  );
}

export function getPresetById(presetId) {
  return EDITING_PRESETS.find((preset) => preset.id === presetId) || null;
}

export function filterPresets({ mode, category, search }) {
  const normalizedSearch = search.trim().toLowerCase();

  return EDITING_PRESETS.filter((preset) => {
    if (preset.mode !== mode) return false;

    if (category === "Recommended" && !preset.recommended) {
      return false;
    }

    if (
      category !== "All" &&
      category !== "Recommended" &&
      preset.category !== category
    ) {
      return false;
    }

    if (!normalizedSearch) return true;

    const searchableText = [
      preset.name,
      preset.subtitle,
      preset.description,
      preset.category,
      ...preset.tags,
      ...preset.features,
    ]
      .join(" ")
      .toLowerCase();

    return searchableText.includes(normalizedSearch);
  });
}
