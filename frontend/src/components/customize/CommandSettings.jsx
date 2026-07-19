import { useMemo } from "react";
import { useEditor } from "../../state/EditorContext";
import { buildEditingCommand, describeCommandCapabilities } from "../../utils/commandBuilder";
import Button from "../common/Button";
import Icon from "../common/Icon";
import SettingSection from "./SettingSection";

const EXAMPLE_COMMANDS = [
  "Make the first 3 seconds especially fast and attention-grabbing.",
  "Keep the story easy to follow and emphasize exciting narration moments.",
  "Use a clean professional style and avoid overly strong movement.",
  "Create maximum retention editing for gaming with dramatic pacing.",
  "Skip the first 4 seconds, fade in and out, and boost the volume.",
  "Speed up 1.5x speed and make it a 4:5 portrait video.",
];

export default function CommandSettings() {
  const { state, actions, selectedPreset } = useEditor();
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
  const capabilities = describeCommandCapabilities();

  async function copyCommand() {
    await navigator.clipboard.writeText(command);
    actions.showToast({
      type: "success",
      title: "Command copied",
      message: "The generated backend instruction is now on your clipboard.",
    });
  }

  return (
    <div className="command-settings-grid">
      <div>
        <SettingSection
          title="Creative direction"
          description="Add a natural-language instruction that complements the structured controls."
        >
          <div className="command-textarea">
            <textarea
              rows="7"
              maxLength="1200"
              placeholder="Example: Make the edit feel energetic, emphasize surprising moments, and keep the story easy to follow."
              value={state.customCommand}
              onChange={(event) => actions.setCustomCommand(event.target.value)}
            />
            <span>{state.customCommand.length} / 1200</span>
          </div>

          <div className="command-examples">
            <label>Try an example</label>
            {EXAMPLE_COMMANDS.map((example) => (
              <button type="button" key={example} onClick={() => actions.setCustomCommand(example)}>
                <Icon name="sparkle" size={14} />
                {example}
              </button>
            ))}
          </div>
        </SettingSection>

        <SettingSection
          title="Generated backend command"
          description="The editor converts every visible setting into one instruction for FastAPI."
          badge="LIVE"
        >
          <div className="generated-command">
            <header>
              <span><Icon name="command" size={16} /> POST /jobs</span>
              <Button type="button" size="small" variant="ghost" icon="copy" onClick={copyCommand}>
                Copy
              </Button>
            </header>
            <p>{command}</p>
          </div>
        </SettingSection>
      </div>

      <aside className="capability-panel">
        <header>
          <span><Icon name="sparkle" size={21} /></span>
          <div>
            <h2>What this editor understands</h2>
            <p>Available controls supported by the current backend parser.</p>
          </div>
        </header>

        {capabilities.map((capability) => (
          <section key={capability.title}>
            <h3>{capability.title}</h3>
            <ul>
              {capability.examples.map((example) => (
                <li key={example}><Icon name="check" size={13} /> {example}</li>
              ))}
            </ul>
          </section>
        ))}

        <div className="capability-panel__note">
          <Icon name="info" size={17} />
          <p>
            Commands guide the existing FFmpeg pipeline. They do not yet create arbitrary movie effects outside the backend’s supported features.
          </p>
        </div>
      </aside>
    </div>
  );
}
