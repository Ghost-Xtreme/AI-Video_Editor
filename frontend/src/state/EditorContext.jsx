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
      updateRenderProgress(payload) {
        dispatch({
          type: editorActionTypes.UPDATE_RENDER_PROGRESS,
          ...payload,
        });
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
