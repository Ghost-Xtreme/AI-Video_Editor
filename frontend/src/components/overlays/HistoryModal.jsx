import { useEditor } from "../../state/EditorContext";
import { formatBytes, formatClock, formatDateTime } from "../../utils/formatters";
import Button from "../common/Button";
import Icon from "../common/Icon";
import Modal from "../common/Modal";

export default function HistoryModal() {
  const { state, actions } = useEditor();

  return (
    <Modal
      open={state.ui.historyOpen}
      onClose={actions.toggleHistory}
      title="Render history"
      subtitle="Completed videos from this browser session."
      size="large"
    >
      {state.history.length === 0 ? (
        <section className="empty-state empty-state--compact">
          <span><Icon name="history" size={29} /></span>
          <h2>No completed renders yet</h2>
          <p>Your finished videos will appear here until the page is refreshed.</p>
        </section>
      ) : (
        <>
          <div className="history-list">
            {state.history.map((item) => (
              <article className="history-item" key={item.id}>
                <div className={`history-item__preview is-${item.mode}`}>
                  <video src={item.resultUrl} preload="metadata" />
                  <Icon name="play" size={18} />
                </div>
                <div className="history-item__copy">
                  <span className={`history-item__mode is-${item.mode}`}>{item.mode === "short" ? "9:16 SHORT" : "16:9 LONG"}</span>
                  <h3>{item.name}</h3>
                  <p>{item.sourceVideoName}</p>
                  <small>{formatDateTime(item.createdAt)} · {formatBytes(item.resultSize)} · {formatClock(item.elapsedSeconds)}</small>
                </div>
                <div className="history-item__actions">
                  <a className="icon-button" href={item.resultUrl} download title="Download video"><Icon name="download" size={18} /></a>
                  <button className="icon-button icon-button--danger" type="button" title="Remove from history" onClick={() => actions.removeHistoryItem(item.id)}><Icon name="trash" size={17} /></button>
                </div>
              </article>
            ))}
          </div>
          <footer className="modal-footer">
            <span>{state.history.length} completed render{state.history.length === 1 ? "" : "s"}</span>
            <Button type="button" variant="danger" size="small" icon="trash" onClick={actions.clearHistory}>Clear history</Button>
          </footer>
        </>
      )}
    </Modal>
  );
}
