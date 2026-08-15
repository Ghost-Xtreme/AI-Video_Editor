import {
  DEFAULT_LONG_SETTINGS,
  DEFAULT_SHORT_SETTINGS,
} from "../config/editorConfig";

function cloneSettings(settings) {
  return {
    captions: { ...settings.captions },
    cuts: { ...settings.cuts },
    motion: { ...settings.motion },
    canvas: { ...settings.canvas },
    output: { ...settings.output },
  };
}

export function settingsForMode(mode) {
  return cloneSettings(
    mode === "long" ? DEFAULT_LONG_SETTINGS : DEFAULT_SHORT_SETTINGS
  );
}

export const initialEditorState = {
  screen: "mode",
  mode: null,
  currentStep: "upload",
  files: {
    videos: [],
    voiceover: null,
    timelineAssets: [],
  },
  timeline: {
    playheadSeconds: 0,
    activeClipIndex: 0,
  },
  settings: settingsForMode("short"),
  selectedPresetId: null,
  customCommand: "",
  assistant: {
    messages: [],
  },
  reference: {
    id: null,
    filename: "",
    status: "none",
    error: "",
    profile: null,
    influence: 70,
    characteristics: {
      pacing: true,
      captions: true,
      cuts: true,
      zooms: true,
      transitions: true,
      color: true,
      broll: true,
    },
  },
  render: {
    status: "idle",
    elapsedSeconds: 0,
    error: "",
    resultUrl: "",
    resultSize: 0,
    startedAt: null,
    finishedAt: null,
    commandUsed: "",
  },
  history: [],
  ui: {
    activeSettingsTab: "captions",
    presetCategory: "All",
    presetSearch: "",
    commandPreviewOpen: false,
    settingsDrawerOpen: false,
    historyOpen: false,
    mobileSidebarOpen: false,
    toast: null,
  },
};

export const editorActionTypes = {
  SELECT_MODE: "SELECT_MODE",
  RETURN_TO_MODE: "RETURN_TO_MODE",
  ENTER_VOICEOVER_STUDIO: "ENTER_VOICEOVER_STUDIO",
  SET_STEP: "SET_STEP",
  SET_FILE: "SET_FILE",
  CLEAR_FILE: "CLEAR_FILE",
  ADD_VIDEOS: "ADD_VIDEOS",
  REMOVE_VIDEO: "REMOVE_VIDEO",
  MOVE_VIDEO: "MOVE_VIDEO",
  ADD_TIMELINE_ASSETS: "ADD_TIMELINE_ASSETS",
  UPDATE_TIMELINE_ASSET: "UPDATE_TIMELINE_ASSET",
  REMOVE_TIMELINE_ASSET: "REMOVE_TIMELINE_ASSET",
  SET_TIMELINE_PLAYHEAD: "SET_TIMELINE_PLAYHEAD",
  SET_ACTIVE_CLIP: "SET_ACTIVE_CLIP",
  SET_CAPTION_SETTING: "SET_CAPTION_SETTING",
  SET_CUT_SETTING: "SET_CUT_SETTING",
  SET_MOTION_SETTING: "SET_MOTION_SETTING",
  SET_CANVAS_SETTING: "SET_CANVAS_SETTING",
  SET_OUTPUT_SETTING: "SET_OUTPUT_SETTING",
  APPLY_PRESET: "APPLY_PRESET",
  CLEAR_PRESET: "CLEAR_PRESET",
  SET_CUSTOM_COMMAND: "SET_CUSTOM_COMMAND",
  ADD_ASSISTANT_MESSAGE: "ADD_ASSISTANT_MESSAGE",
  APPLY_ASSISTANT_SETTINGS_PATCH: "APPLY_ASSISTANT_SETTINGS_PATCH",
  CLEAR_ASSISTANT_CHAT: "CLEAR_ASSISTANT_CHAT",
  SET_REFERENCE_UPLOADING: "SET_REFERENCE_UPLOADING",
  SET_REFERENCE_ENTRY: "SET_REFERENCE_ENTRY",
  SET_REFERENCE_STATUS: "SET_REFERENCE_STATUS",
  SET_REFERENCE_INFLUENCE: "SET_REFERENCE_INFLUENCE",
  SET_REFERENCE_CHARACTERISTIC: "SET_REFERENCE_CHARACTERISTIC",
  CLEAR_REFERENCE: "CLEAR_REFERENCE",
  START_RENDER: "START_RENDER",
  TICK_RENDER: "TICK_RENDER",
  COMPLETE_RENDER: "COMPLETE_RENDER",
  FAIL_RENDER: "FAIL_RENDER",
  CANCEL_RENDER: "CANCEL_RENDER",
  CLEAR_RESULT: "CLEAR_RESULT",
  RESET_PROJECT: "RESET_PROJECT",
  REMOVE_HISTORY_ITEM: "REMOVE_HISTORY_ITEM",
  CLEAR_HISTORY: "CLEAR_HISTORY",
  SET_SETTINGS_TAB: "SET_SETTINGS_TAB",
  SET_PRESET_CATEGORY: "SET_PRESET_CATEGORY",
  SET_PRESET_SEARCH: "SET_PRESET_SEARCH",
  TOGGLE_COMMAND_PREVIEW: "TOGGLE_COMMAND_PREVIEW",
  TOGGLE_SETTINGS_DRAWER: "TOGGLE_SETTINGS_DRAWER",
  TOGGLE_HISTORY: "TOGGLE_HISTORY",
  TOGGLE_MOBILE_SIDEBAR: "TOGGLE_MOBILE_SIDEBAR",
  SHOW_TOAST: "SHOW_TOAST",
  HIDE_TOAST: "HIDE_TOAST",
};

function updateNestedSetting(state, group, key, value) {
  return {
    ...state,
    selectedPresetId: null,
    settings: {
      ...state.settings,
      [group]: {
        ...state.settings[group],
        [key]: value,
      },
    },
  };
}

function makeHistoryItem(state, payload) {
  return {
    id: payload.id,
    name: payload.name,
    mode: state.mode,
    presetId: state.selectedPresetId,
    sourceVideoName: state.files.videos[0]?.name || "Unknown video",
    sourceVideoCount: state.files.videos.length,
    timelineAssetCount: state.files.timelineAssets.length,
    sourceAudioName: state.files.voiceover?.name || "Unknown voiceover",
    resultUrl: payload.resultUrl,
    resultSize: payload.resultSize,
    command: payload.command,
    elapsedSeconds: state.render.elapsedSeconds,
    createdAt: payload.finishedAt,
    settings: cloneSettings(state.settings),
  };
}

export function editorReducer(state, action) {
  switch (action.type) {
    case editorActionTypes.SELECT_MODE:
      return {
        ...state,
        screen: "editor",
        mode: action.mode,
        currentStep: "upload",
        settings: settingsForMode(action.mode),
        selectedPresetId: null,
        customCommand: "",
        render: {
          ...initialEditorState.render,
        },
      };

    case editorActionTypes.RETURN_TO_MODE:
      return {
        ...initialEditorState,
        history: state.history,
      };

    case editorActionTypes.ENTER_VOICEOVER_STUDIO:
      return {
        ...state,
        screen: "voiceover-studio",
      };

    case editorActionTypes.SET_STEP:
      return {
        ...state,
        currentStep: action.step,
      };

    case editorActionTypes.SET_FILE:
      return {
        ...state,
        files: {
          ...state.files,
          [action.fileType]: action.file,
        },
        render: {
          ...state.render,
          error: "",
        },
      };

    case editorActionTypes.ADD_VIDEOS:
      return {
        ...state,
        files: {
          ...state.files,
          videos: [...state.files.videos, ...action.files].slice(0, 20),
        },
      };

    case editorActionTypes.REMOVE_VIDEO:
      return {
        ...state,
        files: {
          ...state.files,
          videos: state.files.videos.filter((_, index) => index !== action.index),
        },
        timeline: {
          ...state.timeline,
          activeClipIndex: Math.max(
            0,
            Math.min(state.timeline.activeClipIndex, state.files.videos.length - 2)
          ),
        },
      };

    case editorActionTypes.MOVE_VIDEO: {
      const videos = [...state.files.videos];
      if (
        action.from < 0 ||
        action.to < 0 ||
        action.from >= videos.length ||
        action.to >= videos.length
      ) return state;
      const [moved] = videos.splice(action.from, 1);
      videos.splice(action.to, 0, moved);
      return { ...state, files: { ...state.files, videos } };
    }

    case editorActionTypes.ADD_TIMELINE_ASSETS:
      return {
        ...state,
        files: {
          ...state.files,
          timelineAssets: [
            ...state.files.timelineAssets,
            ...action.assets,
          ].slice(0, 20),
        },
      };

    case editorActionTypes.UPDATE_TIMELINE_ASSET:
      return {
        ...state,
        files: {
          ...state.files,
          timelineAssets: state.files.timelineAssets.map((asset) =>
            asset.id === action.id ? { ...asset, ...action.patch } : asset
          ),
        },
      };

    case editorActionTypes.REMOVE_TIMELINE_ASSET:
      return {
        ...state,
        files: {
          ...state.files,
          timelineAssets: state.files.timelineAssets.filter(
            (asset) => asset.id !== action.id
          ),
        },
      };

    case editorActionTypes.SET_TIMELINE_PLAYHEAD:
      return {
        ...state,
        timeline: {
          ...state.timeline,
          playheadSeconds: Math.max(0, Number(action.seconds) || 0),
        },
      };

    case editorActionTypes.SET_ACTIVE_CLIP:
      return {
        ...state,
        timeline: {
          ...state.timeline,
          activeClipIndex: Math.max(0, Number(action.index) || 0),
        },
      };

    case editorActionTypes.CLEAR_FILE:
      return {
        ...state,
        files: {
          ...state.files,
          [action.fileType]: null,
        },
      };

    case editorActionTypes.SET_CAPTION_SETTING:
      return updateNestedSetting(
        state,
        "captions",
        action.key,
        action.value
      );

    case editorActionTypes.SET_CUT_SETTING:
      return updateNestedSetting(state, "cuts", action.key, action.value);

    case editorActionTypes.SET_MOTION_SETTING:
      return updateNestedSetting(state, "motion", action.key, action.value);

    case editorActionTypes.SET_CANVAS_SETTING:
      return updateNestedSetting(state, "canvas", action.key, action.value);

    case editorActionTypes.SET_OUTPUT_SETTING:
      return updateNestedSetting(state, "output", action.key, action.value);

    case editorActionTypes.APPLY_PRESET:
      return {
        ...state,
        selectedPresetId: action.preset.id,
        settings: cloneSettings(action.preset.settings),
        customCommand: action.preset.customCommand || "",
        currentStep: "customize",
        ui: {
          ...state.ui,
          toast: {
            type: "success",
            title: "Preset applied",
            message: `${action.preset.name} settings are ready to customize.`,
          },
        },
      };

    case editorActionTypes.CLEAR_PRESET:
      return {
        ...state,
        selectedPresetId: null,
      };

    case editorActionTypes.SET_CUSTOM_COMMAND:
      return {
        ...state,
        customCommand: action.value,
      };

    case editorActionTypes.ADD_ASSISTANT_MESSAGE:
      return {
        ...state,
        assistant: {
          ...state.assistant,
          messages: [...state.assistant.messages, action.message],
        },
      };

    case editorActionTypes.CLEAR_ASSISTANT_CHAT:
      return {
        ...state,
        assistant: {
          ...state.assistant,
          messages: [],
        },
      };

    case editorActionTypes.APPLY_ASSISTANT_SETTINGS_PATCH: {
      const patch = action.patch || {};
      const nextSettings = { ...state.settings };

      for (const group of ["captions", "cuts", "motion", "canvas", "output"]) {
        if (patch[group]) {
          nextSettings[group] = { ...nextSettings[group], ...patch[group] };
        }
      }

      return {
        ...state,
        selectedPresetId: null,
        settings: nextSettings,
      };
    }

    case editorActionTypes.SET_REFERENCE_UPLOADING:
      return {
        ...state,
        reference: {
          ...initialEditorState.reference,
          status: "uploading",
        },
      };

    case editorActionTypes.SET_REFERENCE_ENTRY:
      return {
        ...state,
        reference: {
          ...state.reference,
          id: action.id,
          filename: action.filename,
          status: action.status,
          profile: action.profile ?? state.reference.profile,
          error: "",
        },
      };

    case editorActionTypes.SET_REFERENCE_STATUS:
      return {
        ...state,
        reference: {
          ...state.reference,
          status: action.status,
          error: action.error || "",
        },
      };

    case editorActionTypes.SET_REFERENCE_INFLUENCE:
      return {
        ...state,
        reference: {
          ...state.reference,
          influence: action.value,
        },
      };

    case editorActionTypes.SET_REFERENCE_CHARACTERISTIC:
      return {
        ...state,
        reference: {
          ...state.reference,
          characteristics: {
            ...state.reference.characteristics,
            [action.key]: action.value,
          },
        },
      };

    case editorActionTypes.CLEAR_REFERENCE:
      return {
        ...state,
        reference: { ...initialEditorState.reference },
      };

    case editorActionTypes.START_RENDER:
      return {
        ...state,
        currentStep: "render",
        render: {
          ...state.render,
          status: "rendering",
          elapsedSeconds: 0,
          error: "",
          resultUrl: "",
          resultSize: 0,
          startedAt: action.startedAt,
          finishedAt: null,
          commandUsed: action.command,
        },
      };

    case editorActionTypes.TICK_RENDER:
      if (state.render.status !== "rendering") return state;

      return {
        ...state,
        render: {
          ...state.render,
          elapsedSeconds: state.render.elapsedSeconds + 1,
        },
      };

    case editorActionTypes.COMPLETE_RENDER: {
      const completedRender = {
        ...state.render,
        status: "completed",
        error: "",
        resultUrl: action.resultUrl,
        resultSize: action.resultSize,
        finishedAt: action.finishedAt,
      };
      const historyItem = makeHistoryItem(state, {
        id: action.id,
        name: action.name,
        resultUrl: action.resultUrl,
        resultSize: action.resultSize,
        command: state.render.commandUsed,
        finishedAt: action.finishedAt,
      });

      return {
        ...state,
        currentStep: "result",
        render: completedRender,
        history: [historyItem, ...state.history].slice(0, 20),
        ui: {
          ...state.ui,
          toast: {
            type: "success",
            title: "Video ready",
            message: "Your edited video is ready to preview and download.",
          },
        },
      };
    }

    case editorActionTypes.FAIL_RENDER:
      return {
        ...state,
        render: {
          ...state.render,
          status: "failed",
          error: action.error,
          finishedAt: action.finishedAt,
        },
        ui: {
          ...state.ui,
          toast: {
            type: "error",
            title: "Rendering failed",
            message: action.error,
          },
        },
      };

    case editorActionTypes.CANCEL_RENDER:
      return {
        ...state,
        currentStep: "customize",
        render: {
          ...state.render,
          status: "cancelled",
          error: "Rendering was cancelled.",
          finishedAt: action.finishedAt,
        },
      };

    case editorActionTypes.CLEAR_RESULT:
      return {
        ...state,
        currentStep: "upload",
        files: {
          videos: [],
          voiceover: null,
          timelineAssets: [],
        },
        timeline: { playheadSeconds: 0, activeClipIndex: 0 },
        render: {
          ...initialEditorState.render,
        },
      };

    case editorActionTypes.RESET_PROJECT:
      return {
        ...state,
        currentStep: "upload",
        files: {
          videos: [],
          voiceover: null,
          timelineAssets: [],
        },
        timeline: { playheadSeconds: 0, activeClipIndex: 0 },
        settings: settingsForMode(state.mode),
        selectedPresetId: null,
        customCommand: "",
        render: {
          ...initialEditorState.render,
        },
      };

    case editorActionTypes.REMOVE_HISTORY_ITEM:
      return {
        ...state,
        history: state.history.filter((item) => item.id !== action.id),
      };

    case editorActionTypes.CLEAR_HISTORY:
      return {
        ...state,
        history: [],
      };

    case editorActionTypes.SET_SETTINGS_TAB:
      return {
        ...state,
        ui: {
          ...state.ui,
          activeSettingsTab: action.tab,
        },
      };

    case editorActionTypes.SET_PRESET_CATEGORY:
      return {
        ...state,
        ui: {
          ...state.ui,
          presetCategory: action.category,
        },
      };

    case editorActionTypes.SET_PRESET_SEARCH:
      return {
        ...state,
        ui: {
          ...state.ui,
          presetSearch: action.value,
        },
      };

    case editorActionTypes.TOGGLE_COMMAND_PREVIEW:
      return {
        ...state,
        ui: {
          ...state.ui,
          commandPreviewOpen: !state.ui.commandPreviewOpen,
        },
      };

    case editorActionTypes.TOGGLE_SETTINGS_DRAWER:
      return {
        ...state,
        ui: {
          ...state.ui,
          settingsDrawerOpen: !state.ui.settingsDrawerOpen,
        },
      };

    case editorActionTypes.TOGGLE_HISTORY:
      return {
        ...state,
        ui: {
          ...state.ui,
          historyOpen: !state.ui.historyOpen,
        },
      };

    case editorActionTypes.TOGGLE_MOBILE_SIDEBAR:
      return {
        ...state,
        ui: {
          ...state.ui,
          mobileSidebarOpen: !state.ui.mobileSidebarOpen,
        },
      };

    case editorActionTypes.SHOW_TOAST:
      return {
        ...state,
        ui: {
          ...state.ui,
          toast: action.toast,
        },
      };

    case editorActionTypes.HIDE_TOAST:
      return {
        ...state,
        ui: {
          ...state.ui,
          toast: null,
        },
      };

    default:
      return state;
  }
}
