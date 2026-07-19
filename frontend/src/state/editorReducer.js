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
    video: null,
    voiceover: null,
  },
  settings: settingsForMode("short"),
  selectedPresetId: null,
  customCommand: "",
  render: {
    status: "idle",
    elapsedSeconds: 0,
    progress: 0,
    stageId: "uploading",
    message: "",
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
  SET_STEP: "SET_STEP",
  SET_FILE: "SET_FILE",
  CLEAR_FILE: "CLEAR_FILE",
  SET_CAPTION_SETTING: "SET_CAPTION_SETTING",
  SET_CUT_SETTING: "SET_CUT_SETTING",
  SET_MOTION_SETTING: "SET_MOTION_SETTING",
  SET_CANVAS_SETTING: "SET_CANVAS_SETTING",
  SET_OUTPUT_SETTING: "SET_OUTPUT_SETTING",
  APPLY_PRESET: "APPLY_PRESET",
  CLEAR_PRESET: "CLEAR_PRESET",
  SET_CUSTOM_COMMAND: "SET_CUSTOM_COMMAND",
  START_RENDER: "START_RENDER",
  TICK_RENDER: "TICK_RENDER",
  UPDATE_RENDER_PROGRESS: "UPDATE_RENDER_PROGRESS",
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
    sourceVideoName: state.files.video?.name || "Unknown video",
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

    case editorActionTypes.START_RENDER:
      return {
        ...state,
        currentStep: "render",
        render: {
          ...state.render,
          status: "rendering",
          elapsedSeconds: 0,
          progress: 0,
          stageId: "uploading",
          message: "",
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

    case editorActionTypes.UPDATE_RENDER_PROGRESS:
      if (state.render.status !== "rendering") return state;

      return {
        ...state,
        render: {
          ...state.render,
          progress: action.progress,
          stageId: action.stageId,
          message: action.message || "",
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
          video: null,
          voiceover: null,
        },
        render: {
          ...initialEditorState.render,
        },
      };

    case editorActionTypes.RESET_PROJECT:
      return {
        ...state,
        currentStep: "upload",
        files: {
          video: null,
          voiceover: null,
        },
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
