import { RENDER_STAGES } from "../../config/editorConfig";
import { formatClock } from "../../utils/formatters";
import Button from "../common/Button";
import Icon from "../common/Icon";

function stageIndexAt(elapsedSeconds) {
  let currentIndex = 0;

  RENDER_STAGES.forEach((stage, index) => {
    if (elapsedSeconds >= stage.startsAt) currentIndex = index;
  });

  return currentIndex;
}

export default function RenderProgress({ render, onCancel }) {
  const currentStageIndex = stageIndexAt(render.elapsedSeconds);
  const currentStage = RENDER_STAGES[currentStageIndex];
  const progress = Math.min(
    96,
    Math.round(5 + 92 * (1 - Math.exp(-render.elapsedSeconds / 85)))
  );

  return (
    <section className="render-progress">
      <div className="render-progress__visual">
        <span className="render-orbit render-orbit--one" />
        <span className="render-orbit render-orbit--two" />
        <span className="render-orbit render-orbit--three" />
        <span className="render-progress__core">
          <Icon name="sparkle" size={35} />
        </span>
      </div>

      <div className="render-progress__title">
        <span>RENDERING LOCALLY</span>
        <h2>{currentStage.label}</h2>
        <p>{currentStage.description}</p>
      </div>

      <div className="render-progress__bar">
        <span style={{ width: `${progress}%` }} />
      </div>

      <div className="render-progress__metrics">
        <div>
          <small>Estimated progress</small>
          <strong>{progress}%</strong>
        </div>
        <div>
          <small>Elapsed time</small>
          <strong>{formatClock(render.elapsedSeconds)}</strong>
        </div>
        <div>
          <small>Connection</small>
          <strong><span className="live-dot" /> FastAPI active</strong>
        </div>
      </div>

      <ol className="render-stage-list">
        {RENDER_STAGES.map((stage, index) => {
          const status =
            index < currentStageIndex
              ? "complete"
              : index === currentStageIndex
                ? "active"
                : "pending";

          return (
            <li className={`is-${status}`} key={stage.id}>
              <span>
                {status === "complete" ? (
                  <Icon name="check" size={15} />
                ) : status === "active" ? (
                  <i />
                ) : (
                  index + 1
                )}
              </span>
              <div>
                <strong>{stage.label}</strong>
                <small>{stage.description}</small>
              </div>
            </li>
          );
        })}
      </ol>

      <div className="render-progress__notice">
        <Icon name="warning" size={18} />
        <p>
          Keep the backend and frontend terminals open. Large videos, captions and high-quality encoding can take several minutes.
        </p>
      </div>

      <Button type="button" variant="danger" icon="stop" onClick={onCancel}>
        Cancel rendering
      </Button>
    </section>
  );
}
