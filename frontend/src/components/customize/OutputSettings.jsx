import { OUTPUT_QUALITIES, VIDEO_MODES } from "../../config/editorConfig";
import { useEditor } from "../../state/EditorContext";
import Icon from "../common/Icon";
import Toggle from "../common/Toggle";
import SettingSection from "./SettingSection";

export default function OutputSettings() {
  const { state, actions } = useEditor();
  const { canvas, output } = state.settings;
  const mode = VIDEO_MODES[state.mode];

  return (
    <div className="output-settings-grid">
      <div>
        <SettingSection
          title="Canvas treatment"
          description="Choose what appears when source footage does not match the output ratio."
        >
          <Toggle
            checked={canvas.blurredBackground}
            label="Use blurred background fill"
            description="Creates a soft full-frame backdrop from the source video."
            onChange={(value) => actions.setCanvasSetting("blurredBackground", value)}
          />

          <div className="canvas-comparison">
            <button
              className={canvas.blurredBackground ? "is-selected" : ""}
              type="button"
              onClick={() => actions.setCanvasSetting("blurredBackground", true)}
            >
              <span className="canvas-demo canvas-demo--blur">
                <i />
              </span>
              <strong>Blurred fill</strong>
              <small>Immersive creator style</small>
            </button>
            <button
              className={!canvas.blurredBackground ? "is-selected" : ""}
              type="button"
              onClick={() => actions.setCanvasSetting("blurredBackground", false)}
            >
              <span className="canvas-demo canvas-demo--black">
                <i />
              </span>
              <strong>Clean black</strong>
              <small>Minimal letterboxing</small>
            </button>
          </div>
        </SettingSection>

        <SettingSection
          title="Maximum duration"
          description="Leave blank to render the complete voiceover, or set a safety limit."
        >
          <div className="duration-input">
            <Icon name="clock" size={19} />
            <input
              type="number"
              min="1"
              max="600"
              step="1"
              placeholder={state.mode === "short" ? "60" : "No limit"}
              value={output.duration}
              onChange={(event) => actions.setOutputSetting("duration", event.target.value)}
            />
            <span>seconds</span>
          </div>
          <div className="duration-presets">
            {[15, 30, 45, 60].map((seconds) => (
              <button
                type="button"
                key={seconds}
                className={Number(output.duration) === seconds ? "is-active" : ""}
                onClick={() => actions.setOutputSetting("duration", String(seconds))}
              >
                {seconds}s
              </button>
            ))}
            <button
              type="button"
              className={!output.duration ? "is-active" : ""}
              onClick={() => actions.setOutputSetting("duration", "")}
            >
              Full length
            </button>
          </div>
        </SettingSection>
      </div>

      <div>
        <SettingSection
          title="Render quality"
          description="Higher quality requires more encoding time and processing power."
        >
          <div className="quality-options">
            {OUTPUT_QUALITIES.map((quality) => (
              <button
                className={output.quality === quality.id ? "is-selected" : ""}
                type="button"
                key={quality.id}
                onClick={() => actions.setOutputSetting("quality", quality.id)}
              >
                <span className="quality-options__radio" />
                <span className="quality-options__copy">
                  <strong>{quality.name}</strong>
                  <small>{quality.description}</small>
                </span>
                <span className="quality-options__badge">{quality.badge}</span>
              </button>
            ))}
          </div>
        </SettingSection>

        <SettingSection
          title="Output specification"
          description="This is the file your backend will produce."
        >
          <dl className="output-specification">
            <div>
              <dt>Format</dt>
              <dd>MP4 · H.264 + AAC</dd>
            </div>
            <div>
              <dt>Resolution</dt>
              <dd>{mode.width} × {mode.height}</dd>
            </div>
            <div>
              <dt>Aspect ratio</dt>
              <dd>{mode.ratio}</dd>
            </div>
            <div>
              <dt>Frame layout</dt>
              <dd>{state.mode === "short" ? "Vertical" : "Landscape"}</dd>
            </div>
            <div>
              <dt>Audio</dt>
              <dd>Voiceover synchronized</dd>
            </div>
            <div>
              <dt>Streaming</dt>
              <dd>Fast-start optimized</dd>
            </div>
          </dl>
        </SettingSection>
      </div>
    </div>
  );
}
