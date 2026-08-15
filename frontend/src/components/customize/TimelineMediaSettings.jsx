import { useEffect, useRef, useState } from "react";
import { useVideoSequenceMetadata } from "../../hooks/useVideoSequenceMetadata";
import { useEditor } from "../../state/EditorContext";
import {
  acceptTimelineAssetString,
  validateTimelineAssets,
} from "../../utils/fileValidation";
import { formatBytes, formatClock } from "../../utils/formatters";
import Button from "../common/Button";
import Icon from "../common/Icon";
import SettingSection from "./SettingSection";

const POSITIONS = [
  ["top-left", "Top left"],
  ["top", "Top center"],
  ["top-right", "Top right"],
  ["left", "Center left"],
  ["center", "Center"],
  ["right", "Center right"],
  ["bottom-left", "Bottom left"],
  ["bottom", "Bottom center"],
  ["bottom-right", "Bottom right"],
  ["fullscreen", "Full screen"],
];

function preciseTime(seconds) {
  const value = Math.max(0, Number(seconds) || 0);
  const minutes = Math.floor(value / 60);
  const remainder = (value % 60).toFixed(2).padStart(5, "0");
  return `${minutes}:${remainder}`;
}

function useObjectUrl(file) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!file) {
      setUrl("");
      return undefined;
    }
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);
  return url;
}

function TimelinePlayer({ clips, activeIndex, onActiveIndex, onTime }) {
  const videoRef = useRef(null);
  const clip = clips[activeIndex];
  const url = useObjectUrl(clip?.file);

  useEffect(() => {
    if (videoRef.current) videoRef.current.currentTime = 0;
  }, [activeIndex, url]);

  if (!clip) {
    return <div className="timeline-player timeline-player--empty">Select source videos first.</div>;
  }

  function updateTime() {
    const local = Number(videoRef.current?.currentTime) || 0;
    onTime(clip.offset + local);
  }

  return (
    <div className="timeline-player">
      <video
        ref={videoRef}
        src={url}
        controls
        playsInline
        preload="metadata"
        onTimeUpdate={updateTime}
        onSeeked={updateTime}
        onEnded={() => {
          if (activeIndex < clips.length - 1) onActiveIndex(activeIndex + 1);
        }}
      />
      <footer>
        <span>
          <Icon name="clock" size={15} /> Global playhead: <strong>{preciseTime((clip.offset || 0) + (videoRef.current?.currentTime || 0))}</strong>
        </span>
        <small>Clip starts at {preciseTime(clip.offset)}</small>
      </footer>
    </div>
  );
}

function AssetPreview({ asset }) {
  const url = useObjectUrl(asset.file);
  if (asset.kind === "image") {
    return <img src={url} alt="" />;
  }
  return <video src={url} muted playsInline preload="metadata" />;
}

function TimelineAssetCard({ asset, index, playhead, onUpdate, onRemove }) {
  return (
    <article className="timeline-asset-card">
      <div className="timeline-asset-card__preview">
        <AssetPreview asset={asset} />
        <span>{asset.kind === "image" ? "IMAGE" : "VIDEO"}</span>
      </div>

      <div className="timeline-asset-card__body">
        <header>
          <div>
            <small>ASSET {String(index + 1).padStart(2, "0")}</small>
            <strong title={asset.file.name}>{asset.file.name}</strong>
            <span>{formatBytes(asset.file.size)}</span>
          </div>
          <button type="button" title="Remove asset" onClick={onRemove}>
            <Icon name="trash" size={16} />
          </button>
        </header>

        <div className="timeline-asset-card__timing">
          <label>
            <span>Start time (seconds)</span>
            <input
              type="number"
              min="0"
              max="36000"
              step="0.01"
              value={asset.start}
              onChange={(event) => onUpdate({ start: Math.max(0, Number(event.target.value) || 0) })}
            />
          </label>
          <button
            type="button"
            className="capture-time-button"
            onClick={() => onUpdate({ start: Number(playhead.toFixed(2)) })}
          >
            <Icon name="clock" size={16} />
            Use current time ({preciseTime(playhead)})
          </button>
          <label>
            <span>Show for (seconds)</span>
            <input
              type="number"
              min="0.1"
              max="3600"
              step="0.1"
              value={asset.duration}
              onChange={(event) => onUpdate({ duration: Math.max(0.1, Number(event.target.value) || 0.1) })}
            />
          </label>
        </div>

        <div className="timeline-asset-card__layout">
          <label>
            <span>Position</span>
            <select value={asset.position} onChange={(event) => onUpdate({ position: event.target.value })}>
              {POSITIONS.map(([value, label]) => <option value={value} key={value}>{label}</option>)}
            </select>
          </label>
          <label>
            <span>Width: {asset.widthPercent}%</span>
            <input
              type="range"
              min="5"
              max="100"
              step="1"
              disabled={asset.position === "fullscreen"}
              value={asset.position === "fullscreen" ? 100 : asset.widthPercent}
              onChange={(event) => onUpdate({ widthPercent: Number(event.target.value) })}
            />
          </label>
          <label>
            <span>Opacity: {Math.round(asset.opacity * 100)}%</span>
            <input
              type="range"
              min="0.05"
              max="1"
              step="0.05"
              value={asset.opacity}
              onChange={(event) => onUpdate({ opacity: Number(event.target.value) })}
            />
          </label>
        </div>

        <label className="timeline-asset-card__instruction">
          <span>AI instruction for this asset</span>
          <textarea
            rows="2"
            maxLength="500"
            value={asset.instruction}
            placeholder="Example: Show this screenshot when I mention the invisible stage."
            onChange={(event) => onUpdate({ instruction: event.target.value })}
          />
          <small>The timing controls are exact; this text explains the creative purpose.</small>
        </label>
      </div>
    </article>
  );
}

export default function TimelineMediaSettings() {
  const { state, actions } = useEditor();
  const inputRef = useRef(null);
  const sequence = useVideoSequenceMetadata(state.files.videos);
  const activeIndex = Math.min(
    state.timeline.activeClipIndex,
    Math.max(0, sequence.clips.length - 1)
  );

  function addAssets(files) {
    const incoming = Array.from(files || []);
    const validation = validateTimelineAssets([
      ...state.files.timelineAssets.map((asset) => asset.file),
      ...incoming,
    ]);
    if (!validation.valid) {
      actions.showToast({ type: "error", title: "Invalid timeline media", message: validation.error });
      return;
    }
    actions.addTimelineAssets(incoming);
  }

  return (
    <div className="timeline-media-settings">
      <SettingSection
        title="Timeline playhead"
        description="Play or scrub your source clips, then capture the exact global time for an image or overlay video."
        badge={`${state.files.videos.length} SOURCE CLIP${state.files.videos.length === 1 ? "" : "S"}`}
      >
        <div className="timeline-workbench">
          <TimelinePlayer
            clips={sequence.clips}
            activeIndex={activeIndex}
            onActiveIndex={actions.setActiveClip}
            onTime={actions.setTimelinePlayhead}
          />
          <aside className="timeline-clip-selector">
            <header>
              <span>Source sequence</span>
              <strong>{formatClock(sequence.totalDuration)}</strong>
            </header>
            {sequence.clips.map((clip, index) => (
              <button
                type="button"
                key={`${clip.file.name}-${index}`}
                className={index === activeIndex ? "is-active" : ""}
                onClick={() => {
                  actions.setActiveClip(index);
                  actions.setTimelinePlayhead(clip.offset);
                }}
              >
                <span>{index + 1}</span>
                <span><strong>{clip.file.name}</strong><small>{preciseTime(clip.offset)} – {preciseTime(clip.offset + clip.duration)}</small></span>
                <Icon name="play" size={14} />
              </button>
            ))}
          </aside>
        </div>
      </SettingSection>

      <SettingSection
        title="Images and overlay videos"
        description="Upload visual assets, set their exact time, and tell the editor what each one means."
        badge={`${state.files.timelineAssets.length} / 20`}
      >
        <input
          ref={inputRef}
          className="visually-hidden"
          type="file"
          multiple
          accept={acceptTimelineAssetString()}
          onChange={(event) => {
            addAssets(event.target.files);
            event.target.value = "";
          }}
        />
        <div className="timeline-add-bar">
          <span>
            <Icon name="camera" size={22} />
            <span><strong>Add supporting media</strong><small>PNG, JPG, WEBP, MP4, MOV, MKV or WEBM</small></span>
          </span>
          <Button type="button" variant="secondary" icon="upload" onClick={() => inputRef.current?.click()}>
            Upload images or videos
          </Button>
        </div>

        {state.files.timelineAssets.length === 0 ? (
          <div className="timeline-empty-state">
            <Icon name="film" size={28} />
            <strong>No timed media added yet</strong>
            <p>You can still render normally, or add screenshots, memes, logos, B-roll and extra clips here.</p>
          </div>
        ) : (
          <div className="timeline-asset-list">
            {state.files.timelineAssets.map((asset, index) => (
              <TimelineAssetCard
                key={asset.id}
                asset={asset}
                index={index}
                playhead={state.timeline.playheadSeconds}
                onUpdate={(patch) => actions.updateTimelineAsset(asset.id, patch)}
                onRemove={() => actions.removeTimelineAsset(asset.id)}
              />
            ))}
          </div>
        )}
      </SettingSection>

      <div className="timeline-note">
        <Icon name="info" size={18} />
        <p><strong>How timing works:</strong> the button captures time across all source clips. If automatic silence removal is enabled, the backend retimes these assets so they stay synchronized after jump cuts.</p>
      </div>
    </div>
  );
}
