import { API_URL } from "../../config/editorConfig";
import { useEditor } from "../../state/EditorContext";
import Icon from "../common/Icon";
import Modal from "../common/Modal";

const CHECKLIST = [
  "Keep the FastAPI terminal running on port 8000.",
  "Keep the Vite frontend terminal running on port 5173.",
  "Use a clear voiceover for accurate captions and edit timing.",
  "Start with short source files while testing new settings.",
];

const SHORTCUTS = [
  ["1", "Open upload step"],
  ["2", "Open preset step"],
  ["3", "Open customization step"],
  ["4", "Open render review"],
  ["Ctrl + Enter", "Start rendering"],
  ["Esc", "Cancel render or close a dialog"],
];

export default function HelpModal() {
  const { state, actions } = useEditor();

  return (
    <Modal
      open={state.ui.settingsDrawerOpen}
      onClose={actions.toggleSettingsDrawer}
      title="Studio help"
      subtitle="Local setup, workflow guidance and keyboard shortcuts."
      size="large"
    >
      <div className="help-grid">
        <section className="help-card help-card--accent">
          <span><Icon name="monitor" size={23} /></span>
          <h3>Local services</h3>
          <dl>
            <div><dt>Frontend</dt><dd>http://localhost:5173</dd></div>
            <div><dt>Backend</dt><dd>{API_URL}</dd></div>
            <div><dt>API documentation</dt><dd>{API_URL}/docs</dd></div>
          </dl>
        </section>

        <section className="help-card">
          <span><Icon name="check" size={23} /></span>
          <h3>Before you render</h3>
          <ul>
            {CHECKLIST.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </section>

        <section className="help-card">
          <span><Icon name="command" size={23} /></span>
          <h3>Keyboard shortcuts</h3>
          <div className="shortcut-list">
            {SHORTCUTS.map(([keys, action]) => (
              <div key={keys}><kbd>{keys}</kbd><span>{action}</span></div>
            ))}
          </div>
        </section>

        <section className="help-card">
          <span><Icon name="warning" size={23} /></span>
          <h3>If rendering fails</h3>
          <ol>
            <li>Read the red message in this app.</li>
            <li>Check the complete backend terminal output.</li>
            <li>Confirm FFmpeg is available with <code>ffmpeg -version</code>.</li>
            <li>Try a short MP4 and WAV file using standard quality.</li>
          </ol>
        </section>
      </div>
    </Modal>
  );
}
