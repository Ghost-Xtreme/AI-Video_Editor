import { useMemo, useState } from "react";
import { useEditor } from "../../state/EditorContext";
import { buildEditingCommand, buildCommandSummary } from "../../utils/commandBuilder";
import Button from "../common/Button";
import Icon from "../common/Icon";

export default function CommandPreview() {
  const { state, actions, selectedPreset } = useEditor();
  const [copied, setCopied] = useState(false);
  const command = useMemo(
    () =>
      buildEditingCommand({
        mode: state.mode,
        settings: state.settings,
        customCommand: state.customCommand,
        selectedPreset,
      }),
    [state.mode, state.settings, state.customCommand, selectedPreset]
  );
  const summary = useMemo(
    () => buildCommandSummary({ mode: state.mode, settings: state.settings }),
    [state.mode, state.settings]
  );

  async function copy() {
    await navigator.clipboard.writeText(command);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <section className="review-command-card">
      <header>
        <div>
          <span className="section-eyebrow">EDIT PLAN</span>
          <h2>Generated editing command</h2>
          <p>This complete instruction will be sent with your two media files.</p>
        </div>
        <Button type="button" size="small" variant="ghost" icon={copied ? "check" : "copy"} onClick={copy}>
          {copied ? "Copied" : "Copy command"}
        </Button>
      </header>

      <div className="review-command-card__code">
        <span><Icon name="command" size={16} /> multipart/form-data</span>
        <p>{command}</p>
      </div>

      <dl className="command-summary-grid">
        {summary.map((item) => (
          <div key={item.label}>
            <dt>{item.label}</dt>
            <dd>{item.value}</dd>
          </div>
        ))}
      </dl>

      <button
        className="review-command-card__edit"
        type="button"
        onClick={() => {
          actions.setSettingsTab("command");
          actions.setStep("customize");
        }}
      >
        <Icon name="edit" size={16} /> Edit command or settings
      </button>
    </section>
  );
}
