import { formatBytes, formatClock, truncateMiddle } from "../../utils/formatters";
import { describeAspectRatio } from "../../utils/mediaMetadata";
import Icon from "../common/Icon";

export default function MediaFileCard({ type, file, metadata, loading, onRemove }) {
  if (!file) return null;

  const isVideo = type === "video";
  const details = [];

  details.push(formatBytes(file.size));

  if (metadata?.duration) {
    details.push(formatClock(metadata.duration));
  }

  if (isVideo && metadata?.width && metadata?.height) {
    details.push(`${metadata.width} × ${metadata.height}`);
    details.push(describeAspectRatio(metadata.width, metadata.height));
  }

  return (
    <article className={`media-file media-file--${type}`}>
      <span className="media-file__icon">
        <Icon name={isVideo ? "film" : "audio"} size={22} />
      </span>
      <span className="media-file__copy">
        <strong title={file.name}>{truncateMiddle(file.name, 48)}</strong>
        <small>
          {loading ? "Reading media information…" : details.join(" · ")}
        </small>
      </span>
      <span className="media-file__ready">
        <Icon name="check" size={14} /> Ready
      </span>
      <button
        className="icon-button icon-button--danger"
        type="button"
        title={`Remove ${type}`}
        onClick={onRemove}
      >
        <Icon name="trash" size={17} />
      </button>
    </article>
  );
}
