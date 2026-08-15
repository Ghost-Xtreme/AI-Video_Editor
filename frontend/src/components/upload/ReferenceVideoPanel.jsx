import { useEffect, useRef, useState } from "react";
import { useEditor } from "../../state/EditorContext";
import {
  uploadReferenceVideo,
  analyzeReference,
  deleteReference,
} from "../../services/referenceApi";
import { validateVideoFile } from "../../utils/fileValidation";
import { formatClock } from "../../utils/formatters";
import FileDropzone from "./FileDropzone";
import Icon from "../common/Icon";
import Button from "../common/Button";

export default function ReferenceVideoPanel() {
  const { state, actions } = useEditor();
  const reference = state.reference;
  const [localFile, setLocalFile] = useState(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState("");
  const abortRef = useRef(null);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  useEffect(() => {
    if (!localFile) {
      setPreviewUrl("");
      return undefined;
    }
    const url = URL.createObjectURL(localFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [localFile]);

  async function handleSelect(file) {
    const validation = validateVideoFile(file);
    if (!validation.valid) {
      actions.showToast({ type: "error", title: "Invalid reference video", message: validation.error });
      return;
    }

    setLocalFile(file);
    actions.setReferenceUploading();
    abortRef.current?.abort();
    abortRef.current = new AbortController();

    try {
      const result = await uploadReferenceVideo(file, abortRef.current.signal);
      actions.setReferenceEntry({
        id: result.id,
        filename: result.filename,
        status: result.status,
        profile: result.profile,
      });
    } catch (error) {
      if (error?.name === "AbortError") return;
      actions.setReferenceStatus("failed", error.message || "Could not upload the reference video.");
    }
  }

  async function handleAnalyze() {
    if (!reference.id) return;
    actions.setReferenceStatus("analyzing");
    abortRef.current?.abort();
    abortRef.current = new AbortController();

    try {
      const result = await analyzeReference(reference.id, { signal: abortRef.current.signal });
      actions.setReferenceEntry({
        id: result.id,
        filename: result.filename,
        status: result.status,
        profile: result.profile,
      });
    } catch (error) {
      if (error?.name === "AbortError") return;
      actions.setReferenceStatus("failed", error.message || "Could not analyze the reference video.");
    }
  }

  async function handleRemove() {
    if (reference.id) {
      deleteReference(reference.id).catch(() => {});
    }
    setLocalFile(null);
    setPreviewOpen(false);
    actions.clearReference();
  }

  const measured = reference.profile?.measured;
  const estimated = reference.profile?.estimated;
  const busy = reference.status === "uploading" || reference.status === "analyzing";

  if (!reference.id) {
    return (
      <section className="reference-panel reference-panel--empty">
        <FileDropzone
          type="video"
          title="Reference video"
          description="Optional — teach AYNX the editing style you want. This won't be used as your footage."
          file={null}
          onSelect={handleSelect}
        />
      </section>
    );
  }

  return (
    <section className="reference-panel reference-panel--card">
      <header className="reference-panel__header">
        <span className="reference-panel__icon">
          <Icon name="film" size={18} />
        </span>
        <div>
          <span className="section-eyebrow">REFERENCE VIDEO</span>
          <h3>{reference.filename}</h3>
        </div>
        <span className={`reference-status reference-status--${reference.status}`}>
          {reference.status === "uploading" && "Uploading…"}
          {reference.status === "uploaded" && "Not analyzed"}
          {reference.status === "analyzing" && "Analyzing…"}
          {reference.status === "analyzed" && (
            <>
              <Icon name="check" size={13} /> Reference analyzed
            </>
          )}
          {reference.status === "failed" && "Analysis failed"}
        </span>
      </header>

      {measured && (
        <div className="reference-panel__stats">
          <span>Duration: {formatClock(measured.duration)}</span>
          <span>Format: {measured.aspect_ratio}</span>
          <span>Pacing: {measured.pacing}</span>
        </div>
      )}

      {reference.status === "analyzed" && estimated?.summary && (
        <p className="reference-panel__summary">
          <Icon name="sparkle" size={14} /> {estimated.summary}
        </p>
      )}

      {reference.status === "failed" && reference.error && (
        <p className="reference-panel__error">{reference.error}</p>
      )}

      {previewOpen && previewUrl && (
        <video className="reference-panel__preview" src={previewUrl} controls />
      )}

      <div className="reference-panel__actions">
        {localFile && (
          <button type="button" onClick={() => setPreviewOpen((open) => !open)}>
            <Icon name="play" size={14} /> {previewOpen ? "Hide preview" : "Preview"}
          </button>
        )}

        <Button
          variant="secondary"
          size="small"
          icon="sparkle"
          loading={reference.status === "analyzing"}
          disabled={busy}
          onClick={handleAnalyze}
        >
          {reference.status === "analyzed" ? "Re-analyze style" : "Analyze style"}
        </Button>

        <label className="reference-panel__replace">
          <input
            type="file"
            accept="video/*"
            className="visually-hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) handleSelect(file);
            }}
          />
          <span>
            <Icon name="refresh" size={14} /> Replace
          </span>
        </label>

        <button type="button" className="reference-panel__remove" onClick={handleRemove} disabled={busy}>
          <Icon name="trash" size={14} /> Remove
        </button>
      </div>

      {reference.status === "analyzed" && (
        <p className="reference-panel__hint">
          Head to the <strong>Reference style</strong> tab in Customize to apply this to your edit.
        </p>
      )}
    </section>
  );
}
