import { VIDEO_MODES } from "../../config/editorConfig";
import { useMediaMetadata } from "../../hooks/useMediaMetadata";
import { useVideoSequenceMetadata } from "../../hooks/useVideoSequenceMetadata";
import { useEditor } from "../../state/EditorContext";
import {
  validateAudioFile,
  validateVideoFile,
} from "../../utils/fileValidation";
import { compareMediaDurations } from "../../utils/mediaMetadata";
import Button from "../common/Button";
import Icon from "../common/Icon";
import FileDropzone from "./FileDropzone";
import MediaFileCard from "./MediaFileCard";
import ReferenceVideoPanel from "./ReferenceVideoPanel";

export default function UploadStep() {
  const { state, actions } = useEditor();
  const mode = VIDEO_MODES[state.mode];
  const sequence = useVideoSequenceMetadata(state.files.videos);
  const metadata = useMediaMetadata(state.files.videos[0], state.files.voiceover);
  const comparison = compareMediaDurations(
    sequence.totalDuration,
    metadata.audioMetadata?.duration
  );

  function selectFile(type, file) {
    const validation =
      type === "video" ? validateVideoFile(file) : validateAudioFile(file);

    if (!validation.valid) {
      actions.showToast({
        type: "error",
        title: `Invalid ${type}`,
        message: validation.error,
      });
      return;
    }

    actions.setFile(type, file);
  }

  function selectVideos(files) {
    const selected = Array.from(files || []);
    if (state.files.videos.length + selected.length > 20) {
      actions.showToast({
        type: "error",
        title: "Too many videos",
        message: "You can join up to 20 source clips in one project.",
      });
      return;
    }
    for (const file of selected) {
      const validation = validateVideoFile(file);
      if (!validation.valid) {
        actions.showToast({
          type: "error",
          title: `Invalid video: ${file.name}`,
          message: validation.error,
        });
        return;
      }
    }
    actions.addVideos(selected);
  }

  const ready = Boolean(state.files.videos.length && state.files.voiceover);

  return (
    <div className="step-content upload-step">
      <div className="upload-mode-banner">
        <span className={`upload-mode-banner__icon is-${mode.accent}`}>
          <Icon name={mode.icon} size={24} />
        </span>
        <span>
          <small>SELECTED OUTPUT</small>
          <strong>{mode.name}</strong>
          <p>
            {mode.width} × {mode.height} · {mode.ratio} · {mode.recommendedDuration}
          </p>
        </span>
        <button type="button" onClick={actions.returnToMode}>
          Change format
        </button>
      </div>

      <div className="upload-grid">
        <FileDropzone
          type="video"
          title="Source video"
          description="Upload gameplay, a recording, tutorial footage or any video you want to edit."
          file={state.files.videos.length ? state.files.videos[0] : null}
          error={metadata.videoError}
          multiple
          onSelect={selectVideos}
        />
        <FileDropzone
          type="audio"
          title="Voiceover"
          description="The editor uses this audio for narration, word timing, captions and smart edits."
          file={state.files.voiceover}
          error={metadata.audioError}
          onSelect={(file) => selectFile("voiceover", file)}
        />
      </div>

      <ReferenceVideoPanel />

      {(state.files.videos.length > 0 || state.files.voiceover) && (
        <section className="selected-media-panel">
          <header>
            <div>
              <span className="section-eyebrow">SOURCE FILES</span>
              <h2>Selected media</h2>
            </div>
            <span className={`compatibility compatibility--${comparison.status}`}>
              <Icon
                name={comparison.status === "matched" ? "success" : "info"}
                size={16}
              />
              {ready ? comparison.message : "Select both files to compare timing."}
            </span>
          </header>

          <div className="selected-media-list source-clip-list">
            {state.files.videos.map((file, index) => {
              const clip = sequence.clips[index];
              return (
                <div className="source-clip-row" key={`${file.name}-${file.lastModified}-${index}`}>
                  <span className="source-clip-row__order">{index + 1}</span>
                  <MediaFileCard
                    type="video"
                    file={file}
                    metadata={clip?.metadata}
                    loading={sequence.loading}
                    onRemove={() => actions.removeVideo(index)}
                  />
                  <div className="source-clip-row__controls">
                    <button
                      type="button"
                      disabled={index === 0}
                      title="Move clip earlier"
                      onClick={() => actions.moveVideo(index, index - 1)}
                    >↑</button>
                    <button
                      type="button"
                      disabled={index === state.files.videos.length - 1}
                      title="Move clip later"
                      onClick={() => actions.moveVideo(index, index + 1)}
                    >↓</button>
                  </div>
                </div>
              );
            })}
            <MediaFileCard
              type="audio"
              file={state.files.voiceover}
              metadata={metadata.audioMetadata}
              loading={metadata.loadingAudio}
              onRemove={() => actions.clearFile("voiceover")}
            />
          </div>
          {state.files.videos.length > 0 && (
            <p className="source-sequence-summary">
              <Icon name="film" size={16} />
              {state.files.videos.length} source clip{state.files.videos.length === 1 ? "" : "s"} will be joined in this order · {Math.round(sequence.totalDuration)} seconds before cuts
            </p>
          )}
        </section>
      )}

      <section className="upload-guidance">
        <div>
          <Icon name="info" size={20} />
          <span>
            <strong>Best results</strong>
            <small>
              Use a clear voiceover. Your source clips are joined in the exact order shown above.
            </small>
          </span>
        </div>
        <div>
          <Icon name="captions" size={20} />
          <span>
            <strong>Automatic transcription</strong>
            <small>
              Faster Whisper creates accurate word timestamps for the caption engine.
            </small>
          </span>
        </div>
        <div>
          <Icon name="monitor" size={20} />
          <span>
            <strong>Processed locally</strong>
            <small>
              Files go only to the FastAPI backend running on this computer.
            </small>
          </span>
        </div>
      </section>

      <footer className="step-footer">
        <span>
          {ready
            ? `${state.files.videos.length} video clip${state.files.videos.length === 1 ? " is" : "s are"} ready. Choose an editing style next.`
            : "Select at least one video and one voiceover to continue."}
        </span>
        <Button
          type="button"
          icon="arrowRight"
          iconPosition="right"
          disabled={!ready}
          onClick={() => actions.setStep("preset")}
        >
          Choose editing style
        </Button>
      </footer>
    </div>
  );
}
