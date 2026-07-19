import {
  CAPTION_COLORS,
  CAPTION_POSITIONS,
  CAPTION_SIZES,
  TEXT_CASES,
} from "../../config/editorConfig";
import { useEditor } from "../../state/EditorContext";
import SegmentedControl from "../common/SegmentedControl";
import Toggle from "../common/Toggle";
import SettingSection from "./SettingSection";

function CaptionPreview({ settings }) {
  const sampleWords = ["MAKE", "EVERY", "MOMENT", "COUNT"];
  const displayWords = sampleWords.slice(0, settings.wordsPerCaption);
  const transform = {
    upper: (word) => word.toUpperCase(),
    title: (word) => word.charAt(0) + word.slice(1).toLowerCase(),
    lower: (word) => word.toLowerCase(),
  }[settings.textCase];

  return (
    <div className={`caption-preview is-${settings.position}`}>
      <div className="caption-preview__frame">
        <span className="caption-preview__subject" />
        <span className="caption-preview__horizon" />
        {settings.enabled && (
          <span
            className={`caption-preview__text is-${settings.size}`}
            style={{ "--caption-color": CAPTION_COLORS.find((item) => item.id === settings.color)?.hex }}
          >
            {displayWords.map((word, index) => (
              <span key={word} className={index === 1 ? "is-highlight" : ""}>
                {transform ? transform(word) : word}
              </span>
            ))}
          </span>
        )}
      </div>
      <small>Live style preview</small>
    </div>
  );
}

export default function CaptionSettings() {
  const { state, actions } = useEditor();
  const captions = state.settings.captions;

  return (
    <div className="settings-layout">
      <div className="settings-layout__main">
        <SettingSection
          title="Automatic captions"
          description="Transcribe the voiceover and burn synchronized captions into the video."
          badge={captions.enabled ? "ENABLED" : "DISABLED"}
        >
          <Toggle
            checked={captions.enabled}
            label="Render captions"
            description="Uses Faster Whisper word timestamps for precise timing."
            onChange={(value) => actions.setCaptionSetting("enabled", value)}
          />
        </SettingSection>

        <SettingSection
          title="Caption color"
          description="Choose the main highlight color used by the backend caption renderer."
        >
          <div className={`color-options ${!captions.enabled ? "is-disabled" : ""}`}>
            {CAPTION_COLORS.map((color) => (
              <button
                className={captions.color === color.id ? "is-selected" : ""}
                type="button"
                key={color.id}
                disabled={!captions.enabled}
                title={color.description}
                onClick={() => actions.setCaptionSetting("color", color.id)}
              >
                <span style={{ backgroundColor: color.hex }} />
                <strong>{color.name}</strong>
                {captions.color === color.id && <small>Selected</small>}
              </button>
            ))}
          </div>
        </SettingSection>

        <SettingSection
          title="Typography"
          description="Control size, placement and capitalization."
        >
          <div className="control-stack">
            <div className="control-group">
              <label>Text size</label>
              <SegmentedControl
                options={CAPTION_SIZES}
                value={captions.size}
                disabled={!captions.enabled}
                ariaLabel="Caption text size"
                onChange={(value) => actions.setCaptionSetting("size", value)}
              />
            </div>

            <div className="control-group">
              <label>Screen position</label>
              <SegmentedControl
                options={CAPTION_POSITIONS}
                value={captions.position}
                disabled={!captions.enabled}
                ariaLabel="Caption screen position"
                onChange={(value) => actions.setCaptionSetting("position", value)}
              />
            </div>

            <div className="control-group">
              <label>Letter case</label>
              <SegmentedControl
                options={TEXT_CASES}
                value={captions.textCase}
                disabled={!captions.enabled}
                ariaLabel="Caption letter case"
                onChange={(value) => actions.setCaptionSetting("textCase", value)}
              />
            </div>
          </div>
        </SettingSection>

        <SettingSection
          title="Caption rhythm"
          description="Fewer words create faster, punchier captions; more words are calmer and easier to read."
        >
          <div className={`range-control ${!captions.enabled ? "is-disabled" : ""}`}>
            <div className="range-control__labels">
              <span>Fast</span>
              <strong>{captions.wordsPerCaption} words per caption</strong>
              <span>Readable</span>
            </div>
            <input
              type="range"
              min="2"
              max="6"
              step="1"
              value={captions.wordsPerCaption}
              disabled={!captions.enabled}
              onChange={(event) =>
                actions.setCaptionSetting("wordsPerCaption", Number(event.target.value))
              }
            />
            <div className="range-control__ticks">
              {[2, 3, 4, 5, 6].map((value) => (
                <button
                  type="button"
                  key={value}
                  disabled={!captions.enabled}
                  className={captions.wordsPerCaption === value ? "is-active" : ""}
                  onClick={() => actions.setCaptionSetting("wordsPerCaption", value)}
                >
                  {value}
                </button>
              ))}
            </div>
          </div>
        </SettingSection>
      </div>

      <aside className="settings-layout__preview">
        <CaptionPreview settings={captions} />
        <div className="preview-note">
          <strong>Caption-safe design</strong>
          <p>
            The final ASS subtitles use an outline and shadow so text stays readable over bright gameplay.
          </p>
        </div>
      </aside>
    </div>
  );
}
