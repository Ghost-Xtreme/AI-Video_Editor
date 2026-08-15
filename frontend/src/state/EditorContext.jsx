import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useReducer,
} from "react";
import { getPresetById } from "../data/editingPresets";
import {
  editorActionTypes,
  editorReducer,
  initialEditorState,
} from "./editorReducer";

const EditorContext = createContext(null);

function makeId(prefix) {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function EditorProvider({ children }) {
  const [state, dispatch] = useReducer(editorReducer, initialEditorState);

  const actions = useMemo(
    () => ({
      selectMode(mode) {
        dispatch({
          type: editorActionTypes.SELECT_MODE,
          mode,
        });
      },
      returnToMode() {
        dispatch({ type: editorActionTypes.RETURN_TO_MODE });
      },
      enterVoiceoverStudio() {
        dispatch({ type: editorActionTypes.ENTER_VOICEOVER_STUDIO });
      },
      setStep(step) {
        dispatch({ type: editorActionTypes.SET_STEP, step });
      },
      setFile(fileType, file) {
        dispatch({
          type: editorActionTypes.SET_FILE,
          fileType,
          file,
        });
      },
      clearFile(fileType) {
        dispatch({
          type: editorActionTypes.CLEAR_FILE,
          fileType,
        });
      },
      addVideos(files) {
        dispatch({
          type: editorActionTypes.ADD_VIDEOS,
          files: Array.from(files || []),
        });
      },
      removeVideo(index) {
        dispatch({ type: editorActionTypes.REMOVE_VIDEO, index });
      },
      moveVideo(from, to) {
        dispatch({ type: editorActionTypes.MOVE_VIDEO, from, to });
      },
      addTimelineAssets(files) {
        const assets = Array.from(files || []).map((file) => ({
          id: makeId("asset"),
          file,
          kind: file.type.startsWith("image/") ? "image" : "video",
          start: 0,
          duration: 3,
          position: "center",
          widthPercent: 45,
          opacity: 1,
          instruction: "",
        }));
        dispatch({ type: editorActionTypes.ADD_TIMELINE_ASSETS, assets });
      },
      updateTimelineAsset(id, patch) {
        dispatch({ type: editorActionTypes.UPDATE_TIMELINE_ASSET, id, patch });
      },
      removeTimelineAsset(id) {
        dispatch({ type: editorActionTypes.REMOVE_TIMELINE_ASSET, id });
      },
      setTimelinePlayhead(seconds) {
        dispatch({ type: editorActionTypes.SET_TIMELINE_PLAYHEAD, seconds });
      },
      setActiveClip(index) {
        dispatch({ type: editorActionTypes.SET_ACTIVE_CLIP, index });
      },
      setCaptionSetting(key, value) {
        dispatch({
          type: editorActionTypes.SET_CAPTION_SETTING,
          key,
          value,
        });
      },
      setCutSetting(key, value) {
        dispatch({
          type: editorActionTypes.SET_CUT_SETTING,
          key,
          value,
        });
      },
      setMotionSetting(key, value) {
        dispatch({
          type: editorActionTypes.SET_MOTION_SETTING,
          key,
          value,
        });
      },
      setCanvasSetting(key, value) {
        dispatch({
          type: editorActionTypes.SET_CANVAS_SETTING,
          key,
          value,
        });
      },
      setOutputSetting(key, value) {
        dispatch({
          type: editorActionTypes.SET_OUTPUT_SETTING,
          key,
          value,
        });
      },
      applyPreset(preset) {
        dispatch({
          type: editorActionTypes.APPLY_PRESET,
          preset,
        });
      },
      applyPresetById(presetId) {
        const preset = getPresetById(presetId);

        if (preset) {
          dispatch({
            type: editorActionTypes.APPLY_PRESET,
            preset,
          });
        }
      },
      clearPreset() {
        dispatch({ type: editorActionTypes.CLEAR_PRESET });
      },
      setCustomCommand(value) {
        dispatch({
          type: editorActionTypes.SET_CUSTOM_COMMAND,
          value,
        });
      },
      addAssistantMessage(message) {
        dispatch({
          type: editorActionTypes.ADD_ASSISTANT_MESSAGE,
          message,
        });
      },
      clearAssistantChat() {
        dispatch({ type: editorActionTypes.CLEAR_ASSISTANT_CHAT });
      },
      applyAssistantSettingsPatch(patch) {
        dispatch({
          type: editorActionTypes.APPLY_ASSISTANT_SETTINGS_PATCH,
          patch,
        });
      },
      setReferenceUploading() {
        dispatch({ type: editorActionTypes.SET_REFERENCE_UPLOADING });
      },
      setReferenceEntry({ id, filename, status, profile }) {
        dispatch({
          type: editorActionTypes.SET_REFERENCE_ENTRY,
          id,
          filename,
          status,
          profile,
        });
      },
      setReferenceStatus(status, error) {
        dispatch({ type: editorActionTypes.SET_REFERENCE_STATUS, status, error });
      },
      setReferenceInfluence(value) {
        dispatch({ type: editorActionTypes.SET_REFERENCE_INFLUENCE, value });
      },
      setReferenceCharacteristic(key, value) {
        dispatch({ type: editorActionTypes.SET_REFERENCE_CHARACTERISTIC, key, value });
      },
      clearReference() {
        dispatch({ type: editorActionTypes.CLEAR_REFERENCE });
      },
      startRender(command) {
        dispatch({
          type: editorActionTypes.START_RENDER,
          command,
          startedAt: new Date().toISOString(),
        });
      },
      tickRender() {
        dispatch({ type: editorActionTypes.TICK_RENDER });
      },
      completeRender(payload) {
        dispatch({
          type: editorActionTypes.COMPLETE_RENDER,
          ...payload,
          finishedAt: new Date().toISOString(),
        });
      },
      failRender(error) {
        dispatch({
          type: editorActionTypes.FAIL_RENDER,
          error,
          finishedAt: new Date().toISOString(),
        });
      },
      cancelRender() {
        dispatch({
          type: editorActionTypes.CANCEL_RENDER,
          finishedAt: new Date().toISOString(),
        });
      },
      clearResult() {
        dispatch({ type: editorActionTypes.CLEAR_RESULT });
      },
      resetProject() {
        dispatch({ type: editorActionTypes.RESET_PROJECT });
      },
      removeHistoryItem(id) {
        dispatch({
          type: editorActionTypes.REMOVE_HISTORY_ITEM,
          id,
        });
      },
      clearHistory() {
        dispatch({ type: editorActionTypes.CLEAR_HISTORY });
      },
      setSettingsTab(tab) {
        dispatch({
          type: editorActionTypes.SET_SETTINGS_TAB,
          tab,
        });
      },
      setPresetCategory(category) {
        dispatch({
          type: editorActionTypes.SET_PRESET_CATEGORY,
          category,
        });
      },
      setPresetSearch(value) {
        dispatch({
          type: editorActionTypes.SET_PRESET_SEARCH,
          value,
        });
      },
      toggleCommandPreview() {
        dispatch({ type: editorActionTypes.TOGGLE_COMMAND_PREVIEW });
      },
      toggleSettingsDrawer() {
        dispatch({ type: editorActionTypes.TOGGLE_SETTINGS_DRAWER });
      },
      toggleHistory() {
        dispatch({ type: editorActionTypes.TOGGLE_HISTORY });
      },
      toggleMobileSidebar() {
        dispatch({ type: editorActionTypes.TOGGLE_MOBILE_SIDEBAR });
      },
      showToast(toast) {
        dispatch({
          type: editorActionTypes.SHOW_TOAST,
          toast,
        });
      },
      hideToast() {
        dispatch({ type: editorActionTypes.HIDE_TOAST });
      },
    }),
    []
  );

  const selectedPreset = useMemo(
    () => getPresetById(state.selectedPresetId),
    [state.selectedPresetId]
  );

  const getStateSnapshot = useCallback(() => state, [state]);

  const value = useMemo(
    () => ({
      state,
      actions,
      selectedPreset,
      getStateSnapshot,
    }),
    [state, actions, selectedPreset, getStateSnapshot]
  );

  return (
    <EditorContext.Provider value={value}>
      {children}
    </EditorContext.Provider>
  );
}

export function useEditor() {
  const context = useContext(EditorContext);

  if (!context) {
    throw new Error("useEditor must be used inside EditorProvider.");
  }

  return context;
}
