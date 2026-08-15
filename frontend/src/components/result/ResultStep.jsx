import { useMemo } from "react";
import { VIDEO_MODES } from "../../config/editorConfig";
import { useEditor } from "../../state/EditorContext";
import { formatBytes, formatClock, safeDownloadName } from "../../utils/formatters";
import Button from "../common/Button";
import Icon from "../common/Icon";

export default function ResultStep() {
  const { state, actions } = useEditor();
  const mode = VIDEO_MODES[state.mode];
  const downloadName = useMemo(
    () => safeDownloadName(state.mode, state.files.videos[0]?.name),
    [state.mode, state.files.videos]
  );

  return (
    <div className="step-content result-step">
      <section className="result-hero">
        <div className="result-hero__celebration">
          <span><Icon name="check" size={34} /></span>
          <i />
          <i />
          <i />
        </div>
        <span className="section-eyebrow">RENDER SUCCESSFUL</span>
        <h2>Your {mode.compactName.toLowerCase()} is complete</h2>
        <p>Preview the finished edit below, then download the MP4 to publish or review.</p>
      </section>

      <div className="result-layout">
        <section className={`result-player result-player--${state.mode}`}>
          <div className="result-player__frame">
            <video src={state.render.resultUrl} controls preload="metadata" />
          </div>
          <div className="result-player__actions">
            <a className="button button--primary button--medium" href={state.render.resultUrl} download={downloadName}>
              <Icon name="download" size={18} />
              <span>Download MP4</span>
            </a>
            <button className="button button--secondary button--medium" type="button" onClick={() => actions.setStep("customize")}>
              <Icon name="edit" size={18} />
              <span>Create another version</span>
            </button>
          </div>
        </section>

        <aside className="result-details">
          <header>
            <span className={`result-details__icon is-${mode.accent}`}><Icon name={mode.icon} size={23} /></span>
            <div>
              <small>OUTPUT DETAILS</small>
              <h2>{downloadName}</h2>
            </div>
          </header>

          <dl>
            <div><dt>Format</dt><dd>MP4</dd></div>
            <div><dt>Resolution</dt><dd>{mode.width} × {mode.height}</dd></div>
            <div><dt>Aspect ratio</dt><dd>{mode.ratio}</dd></div>
            <div><dt>File size</dt><dd>{formatBytes(state.render.resultSize)}</dd></div>
            <div><dt>Render time</dt><dd>{formatClock(state.render.elapsedSeconds)}</dd></div>
            <div><dt>Quality</dt><dd>{state.settings.output.quality}</dd></div>
          </dl>

          <div className="result-details__included">
            <strong>Included in this edit</strong>
            <p><Icon name={state.settings.captions.enabled ? "check" : "close"} size={14} /> Captions</p>
            <p><Icon name={state.settings.cuts.enabled ? "check" : "close"} size={14} /> Smart jump cuts</p>
            <p><Icon name={state.settings.motion.zoomsEnabled ? "check" : "close"} size={14} /> Punch zooms</p>
            <p><Icon name={state.settings.canvas.blurredBackground ? "check" : "close"} size={14} /> Blurred background</p>
            <p><Icon name={state.files.timelineAssets.length ? "check" : "close"} size={14} /> {state.files.timelineAssets.length} timed media asset{state.files.timelineAssets.length === 1 ? "" : "s"}</p>
          </div>
        </aside>
      </div>

      <section className="result-next-actions">
        <div>
          <Icon name="refresh" size={21} />
          <span>
            <strong>Start a new project</strong>
            <small>Keep this format and choose new source files.</small>
          </span>
          <Button type="button" variant="secondary" onClick={actions.clearResult}>New {state.mode} video</Button>
        </div>
        <div>
          <Icon name={state.mode === "short" ? "landscape" : "portrait"} size={21} />
          <span>
            <strong>Change video format</strong>
            <small>Return to the Short or Long selection screen.</small>
          </span>
          <Button type="button" variant="ghost" onClick={actions.returnToMode}>Choose format</Button>
        </div>
      </section>
    </div>
  );
}
