import { VIDEO_MODES } from "../../config/editorConfig";
import { useEditor } from "../../state/EditorContext";
import Icon from "../common/Icon";

const STEPS = [
  {
    id: "upload",
    number: 1,
    label: "Upload media",
    description: "Videos and voiceover",
    icon: "upload",
  },
  {
    id: "preset",
    number: 2,
    label: "Choose style",
    description: "Editing preset",
    icon: "sparkle",
  },
  {
    id: "customize",
    number: 3,
    label: "Customize",
    description: "Media, captions and pacing",
    icon: "settings",
  },
  {
    id: "render",
    number: 4,
    label: "Review & render",
    description: "Command and output",
    icon: "render",
  },
];

function getStepStatus(stepId, state) {
  if (stepId === state.currentStep) return "active";

  const currentIndex = STEPS.findIndex(
    (step) => step.id === state.currentStep
  );
  const itemIndex = STEPS.findIndex((step) => step.id === stepId);

  if (state.currentStep === "result") return "complete";
  if (itemIndex < currentIndex) return "complete";
  return "upcoming";
}

export default function EditorSidebar() {
  const { state, actions, selectedPreset } = useEditor();
  const mode = VIDEO_MODES[state.mode];

  return (
    <>
      {state.ui.mobileSidebarOpen && (
        <button
          className="sidebar-backdrop"
          type="button"
          aria-label="Close navigation"
          onClick={actions.toggleMobileSidebar}
        />
      )}

      <aside
        className={`editor-sidebar ${
          state.ui.mobileSidebarOpen ? "is-open" : ""
        }`}
      >
        <div className="editor-sidebar__mode">
          <span className={`editor-sidebar__mode-icon is-${mode.accent}`}>
            <Icon name={mode.icon} size={23} />
          </span>
          <span>
            <strong>{mode.name}</strong>
            <small>{mode.ratio} output workspace</small>
          </span>
          <button
            type="button"
            title="Change video type"
            onClick={actions.returnToMode}
          >
            <Icon name="edit" size={16} />
          </button>
        </div>

        <nav className="workflow-nav" aria-label="Editing workflow">
          <span className="workflow-nav__label">WORKFLOW</span>

          {STEPS.map((step) => {
            const status = getStepStatus(step.id, state);

            return (
              <button
                className={`workflow-step workflow-step--${status}`}
                type="button"
                key={step.id}
                disabled={state.render.status === "rendering"}
                onClick={() => {
                  actions.setStep(step.id);
                  if (state.ui.mobileSidebarOpen) {
                    actions.toggleMobileSidebar();
                  }
                }}
              >
                <span className="workflow-step__icon">
                  {status === "complete" ? (
                    <Icon name="check" size={17} />
                  ) : (
                    <Icon name={step.icon} size={18} />
                  )}
                </span>
                <span className="workflow-step__copy">
                  <strong>{step.label}</strong>
                  <small>{step.description}</small>
                </span>
                <span className="workflow-step__number">{step.number}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-summary">
          <span className="sidebar-summary__label">CURRENT PROJECT</span>

          <div className="sidebar-summary__row">
            <Icon name="video" size={16} />
            <span>
              <small>Video</small>
              <strong>
                {state.files.videos.length
                  ? `${state.files.videos.length} clip${state.files.videos.length === 1 ? "" : "s"}`
                  : "Not selected"}
              </strong>
            </span>
          </div>

          <div className="sidebar-summary__row">
            <Icon name="camera" size={16} />
            <span>
              <small>Timeline media</small>
              <strong>{state.files.timelineAssets.length} timed asset{state.files.timelineAssets.length === 1 ? "" : "s"}</strong>
            </span>
          </div>

          <div className="sidebar-summary__row">
            <Icon name="audio" size={16} />
            <span>
              <small>Voiceover</small>
              <strong>
                {state.files.voiceover?.name || "Not selected"}
              </strong>
            </span>
          </div>

          <div className="sidebar-summary__row">
            <Icon name="sparkle" size={16} />
            <span>
              <small>Preset</small>
              <strong>{selectedPreset?.name || "Custom settings"}</strong>
            </span>
          </div>
        </div>

        <div className="sidebar-shortcuts">
          <span>Keyboard shortcuts</span>
          <p>
            <kbd>1</kbd>–<kbd>4</kbd> steps
          </p>
          <p>
            <kbd>Ctrl</kbd> + <kbd>Enter</kbd> render
          </p>
        </div>
      </aside>
    </>
  );
}
