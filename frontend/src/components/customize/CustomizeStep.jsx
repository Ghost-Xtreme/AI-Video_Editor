import { useEditor } from "../../state/EditorContext";
import Button from "../common/Button";
import Icon from "../common/Icon";
import AIAssistantChat from "./AIAssistantChat";
import CaptionSettings from "./CaptionSettings";
import CommandSettings from "./CommandSettings";
import OutputSettings from "./OutputSettings";
import PacingSettings from "./PacingSettings";
import ReferenceStyleSettings from "./ReferenceStyleSettings";
import TimelineMediaSettings from "./TimelineMediaSettings";

const TABS = [
  {
    id: "assistant",
    label: "AI chat",
    description: "Ask Gemini to make changes for you",
    icon: "sparkle",
  },
  {
    id: "media",
    label: "Timeline media",
    description: "Images, clips and exact time",
    icon: "film",
  },
  {
    id: "captions",
    label: "Captions",
    description: "Text style and timing",
    icon: "captions",
  },
  {
    id: "pacing",
    label: "Cuts & motion",
    description: "Pacing and punch zooms",
    icon: "cut",
  },
  {
    id: "output",
    label: "Canvas & output",
    description: "Format, blur and quality",
    icon: "output",
  },
  {
    id: "command",
    label: "AI direction",
    description: "Natural language command",
    icon: "command",
  },
  {
    id: "reference",
    label: "Reference style",
    description: "Match an uploaded example",
    icon: "search",
  },
];

const PANELS = {
  assistant: AIAssistantChat,
  media: TimelineMediaSettings,
  captions: CaptionSettings,
  pacing: PacingSettings,
  output: OutputSettings,
  command: CommandSettings,
  reference: ReferenceStyleSettings,
};

export default function CustomizeStep() {
  const { state, actions, selectedPreset } = useEditor();
  const ActivePanel = PANELS[state.ui.activeSettingsTab] || CaptionSettings;

  return (
    <div className="step-content customize-step">
      {selectedPreset && (
        <div className="active-preset-banner">
          <span><Icon name={selectedPreset.icon} size={21} /></span>
          <div>
            <small>STARTING FROM PRESET</small>
            <strong>{selectedPreset.name}</strong>
            <p>{selectedPreset.subtitle}</p>
          </div>
          <button type="button" onClick={() => actions.setStep("preset")}>
            Change preset
          </button>
        </div>
      )}

      <nav className="settings-tabs" aria-label="Editor settings">
        {TABS.map((tab) => (
          <button
            className={state.ui.activeSettingsTab === tab.id ? "is-active" : ""}
            type="button"
            key={tab.id}
            onClick={() => actions.setSettingsTab(tab.id)}
          >
            <span><Icon name={tab.icon} size={20} /></span>
            <span>
              <strong>{tab.label}</strong>
              <small>{tab.description}</small>
            </span>
          </button>
        ))}
      </nav>

      <div className="settings-panel" key={state.ui.activeSettingsTab}>
        <ActivePanel />
      </div>

      <footer className="step-footer step-footer--split">
        <Button type="button" variant="ghost" icon="refresh" onClick={actions.resetProject}>
          Reset project settings
        </Button>
        <div className="step-footer__actions">
          <span>All changes are included automatically</span>
          <Button
            type="button"
            icon="arrowRight"
            iconPosition="right"
            onClick={() => actions.setStep("render")}
          >
            Review and render
          </Button>
        </div>
      </footer>
    </div>
  );
}
