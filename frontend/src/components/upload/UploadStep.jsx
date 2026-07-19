import { VIDEO_MODES } from "../../config/editorConfig";
import { useMediaMetadata } from "../../hooks/useMediaMetadata";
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

export default function UploadStep() {
  const { state, actions } = useEditor();
  const mode = VIDEO_MODES[state.mode];
  const metadata = useMediaMetadata(state.files.video, state.files.voiceover);
  const comparison = compareMediaDurations(
    metadata.videoMetadata?.duration,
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

  const ready = Boolean(state.files.video && state.files.voiceover);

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
          file={state.files.video}
          error={metadata.videoError}
          onSelect={(file) => selectFile("video", file)}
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

      {(state.files.video || state.files.voiceover) && (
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

          <div className="selected-media-list">
            <MediaFileCard
              type="video"
              file={state.files.video}
              metadata={metadata.videoMetadata}
              loading={metadata.loadingVideo}
              onRemove={() => actions.clearFile("video")}
            />
            <MediaFileCard
              type="audio"
              file={state.files.voiceover}
              metadata={metadata.audioMetadata}
              loading={metadata.loadingAudio}
              onRemove={() => actions.clearFile("voiceover")}
            />
          </div>
        </section>
      )}

      <section className="upload-guidance">
        <div>
          <Icon name="info" size={20} />
          <span>
            <strong>Best results</strong>
            <small>
              Use a clear voiceover and a source video at least as long as the audio.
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
            ? "Both files are ready. Choose an editing style next."
            : "Select both required files to continue."}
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
