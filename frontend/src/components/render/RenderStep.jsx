import { VIDEO_MODES } from "../../config/editorConfig";
import { useEditor } from "../../state/EditorContext";
import { formatBytes, truncateMiddle } from "../../utils/formatters";
import Button from "../common/Button";
import Icon from "../common/Icon";
import CommandPreview from "./CommandPreview";
import RenderProgress from "./RenderProgress";

export default function RenderStep({ onRender, onCancel }) {
  const { state } = useEditor();
  const mode = VIDEO_MODES[state.mode];

  if (state.render.status === "rendering") {
    return (
      <div className="step-content render-step render-step--active">
        <RenderProgress render={state.render} onCancel={onCancel} />
      </div>
    );
  }

  return (
    <div className="step-content render-step">
      {state.render.status === "failed" && (
        <section className="render-error" role="alert">
          <span><Icon name="error" size={24} /></span>
          <div>
            <strong>The previous render did not complete</strong>
            <p>{state.render.error}</p>
            <small>Check the backend terminal for the complete FFmpeg message, then try again.</small>
          </div>
        </section>
      )}

      <div className="render-review-grid">
        <CommandPreview />

        <aside className="render-source-card">
          <header>
            <span className={`render-source-card__mode is-${mode.accent}`}>
              <Icon name={mode.icon} size={22} />
            </span>
            <div>
              <span className="section-eyebrow">OUTPUT</span>
              <h2>{mode.compactName}</h2>
            </div>
          </header>

          <div className={`output-ratio-preview output-ratio-preview--${state.mode}`}>
            <span>
              <Icon name="play" size={24} />
              <small>{mode.width} × {mode.height}</small>
            </span>
          </div>

          <div className="render-source-card__files">
            <div>
              <Icon name="video" size={17} />
              <span>
                <small>VIDEO</small>
                <strong title={state.files.videos.map((file) => file.name).join(", ")}>
                  {state.files.videos.length
                    ? `${state.files.videos.length} clip${state.files.videos.length === 1 ? "" : "s"}: ${truncateMiddle(state.files.videos[0].name, 20)}`
                    : "Missing"}
                </strong>
              </span>
              <small>{formatBytes(state.files.videos.reduce((total, file) => total + file.size, 0))}</small>
            </div>
            <div>
              <Icon name="audio" size={17} />
              <span>
                <small>VOICEOVER</small>
                <strong title={state.files.voiceover?.name}>
                  {truncateMiddle(state.files.voiceover?.name || "Missing", 30)}
                </strong>
              </span>
              <small>{formatBytes(state.files.voiceover?.size)}</small>
            </div>
          </div>

          {state.files.timelineAssets.length > 0 && (
            <div className="render-source-card__timeline-count">
              <Icon name="camera" size={16} />
              {state.files.timelineAssets.length} timed image/video asset{state.files.timelineAssets.length === 1 ? "" : "s"}
            </div>
          )}

          <div className="render-source-card__checklist">
            <p><Icon name="check" size={15} /> Required media selected</p>
            <p><Icon name="check" size={15} /> Editing settings configured</p>
            <p><Icon name="check" size={15} /> Download-ready MP4 output</p>
          </div>
        </aside>
      </div>

      <section className="render-launch-card">
        <div>
          <span className="render-launch-card__icon"><Icon name="render" size={27} /></span>
          <span>
            <h2>Ready to create your video?</h2>
            <p>The browser will upload all source clips, voiceover and timed media to your local backend, then wait for the finished MP4.</p>
          </span>
        </div>
        <Button type="button" size="large" icon="sparkle" onClick={onRender}>
          Start AI render
        </Button>
      </section>

      <p className="keyboard-hint"><kbd>Ctrl</kbd> + <kbd>Enter</kbd> starts the render from anywhere in the editor.</p>
    </div>
  );
}
