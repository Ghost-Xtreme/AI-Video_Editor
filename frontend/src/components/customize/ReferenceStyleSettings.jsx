import { useState } from "react";
import { useEditor } from "../../state/EditorContext";
import { applyReferenceStyle } from "../../services/referenceApi";
import Icon from "../common/Icon";
import Button from "../common/Button";
import SettingSection from "./SettingSection";

const CHARACTERISTICS = [
  { key: "pacing", label: "Pacing", mapsToSetting: true },
  { key: "captions", label: "Captions", mapsToSetting: true },
  { key: "cuts", label: "Cuts", mapsToSetting: true },
  { key: "zooms", label: "Zooms", mapsToSetting: true },
  { key: "transitions", label: "Transitions", mapsToSetting: false },
  { key: "color", label: "Color treatment", mapsToSetting: false },
  { key: "broll", label: "B-roll rhythm", mapsToSetting: false },
];

const INFLUENCE_STEPS = [25, 50, 75, 100];

export default function ReferenceStyleSettings() {
  const { state, actions } = useEditor();
  const reference = state.reference;
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState("");
  const [appliedNote, setAppliedNote] = useState("");

  if (!reference.id) {
    return (
      <SettingSection
        title="Reference style"
        description="Upload an optional reference video in the Upload step to teach AYNX an editing style."
      >
        <div className="reference-empty-state">
          <Icon name="film" size={22} />
          <p>No reference video yet. Go to Upload media to add one.</p>
        </div>
      </SettingSection>
    );
  }

  if (reference.status !== "analyzed") {
    return (
      <SettingSection
        title="Reference style"
        description="Analyze your reference video in the Upload step to see its style profile here."
      >
        <div className="reference-empty-state">
          <Icon name={reference.status === "analyzing" ? "sparkle" : "info"} size={22} />
          <p>
            {reference.status === "analyzing"
              ? "Analyzing the reference video…"
              : reference.status === "failed"
                ? reference.error || "Analysis failed. Try again from the Upload step."
                : `"${reference.filename}" hasn't been analyzed yet.`}
          </p>
        </div>
      </SettingSection>
    );
  }

  const { measured, estimated } = reference.profile;

  async function handleApply() {
    setApplying(true);
    setError("");
    setAppliedNote("");
    try {
      const result = await applyReferenceStyle(reference.id, {
        influence: reference.influence,
        characteristics: reference.characteristics,
      });
      actions.applyAssistantSettingsPatch(result.settings_patch);
      const changed = Object.keys(result.settings_patch || {});
      setAppliedNote(
        changed.length
          ? `Applied to: ${changed.join(", ")}.`
          : "Influence is low enough that no settings changed yet - try raising it."
      );
    } catch (applyError) {
      setError(applyError.message || "Could not apply the reference style.");
    } finally {
      setApplying(false);
    }
  }

  return (
    <SettingSection
      title="Reference style"
      description="Apply the analyzed reference's editing characteristics to your own footage."
      badge={reference.filename}
    >
      <div className="reference-profile">
        <div className="reference-profile__stats">
          <span>{measured.pacing.toUpperCase()} pacing</span>
          <span>{measured.aspect_ratio}</span>
          <span>{measured.duration}s</span>
          <span>~{measured.average_shot_seconds}s / shot</span>
        </div>
        {estimated.summary && <p className="reference-profile__summary">{estimated.summary}</p>}

        <ul className="reference-profile__facts">
          {estimated.captions_present && (
            <li>
              <Icon name="captions" size={14} />
              Captions
              {estimated.captions_position ? ` · ${estimated.captions_position}` : ""}
              {estimated.captions_size_impression ? ` · ${estimated.captions_size_impression}` : ""}
              {estimated.captions_color ? ` · ${estimated.captions_color}` : ""}
            </li>
          )}
          {estimated.punch_zoom_impression && (
            <li>
              <Icon name="zoom" size={14} />
              Punch zooms: {estimated.punch_zoom_impression}
            </li>
          )}
          {estimated.transitions_impression && (
            <li>
              <Icon name="cut" size={14} />
              Transitions: {estimated.transitions_impression}
            </li>
          )}
          {(estimated.contrast || estimated.saturation) && (
            <li>
              <Icon name="output" size={14} />
              {[estimated.contrast && `${estimated.contrast} contrast`, estimated.saturation && `${estimated.saturation} saturation`]
                .filter(Boolean)
                .join(", ")}
            </li>
          )}
          {estimated.broll_or_overlays_present && (
            <li>
              <Icon name="film" size={14} />
              B-roll / overlays present
            </li>
          )}
        </ul>
      </div>

      <div className="control-group control-group--spaced">
        <label>Reference influence · {reference.influence}%</label>
        <div className="reference-influence">
          {INFLUENCE_STEPS.map((step) => (
            <button
              type="button"
              key={step}
              className={reference.influence === step ? "is-active" : ""}
              onClick={() => actions.setReferenceInfluence(step)}
            >
              {step}%
            </button>
          ))}
        </div>
        <p className="reference-influence__hint">
          {reference.influence <= 25 && "Broad inspiration only - nudges cut pacing."}
          {reference.influence > 25 && reference.influence <= 50 && "Similar pacing and zoom presentation."}
          {reference.influence > 50 && reference.influence <= 75 && "Closely follows pacing, zooms and caption layout."}
          {reference.influence > 75 && "Matches pacing, zooms and caption style as closely as AYNX's settings allow."}
        </p>
      </div>

      <details className="reference-advanced">
        <summary>Advanced: choose what to copy</summary>
        <div className="reference-characteristics">
          {CHARACTERISTICS.map((item) => (
            <label key={item.key}>
              <input
                type="checkbox"
                checked={Boolean(reference.characteristics[item.key])}
                onChange={(event) =>
                  actions.setReferenceCharacteristic(item.key, event.target.checked)
                }
              />
              {item.label}
              {!item.mapsToSetting && <small>informs AI chat only</small>}
            </label>
          ))}
        </div>
      </details>

      {error && <p className="reference-panel__error">{error}</p>}
      {appliedNote && <p className="reference-applied-note">{appliedNote}</p>}

      <Button variant="primary" icon="sparkle" loading={applying} onClick={handleApply}>
        Apply reference style
      </Button>
    </SettingSection>
  );
}
