import {
  PRESET_CATEGORIES,
  filterPresets,
} from "../../data/editingPresets";
import { useEditor } from "../../state/EditorContext";
import Button from "../common/Button";
import Icon from "../common/Icon";
import PresetCard from "./PresetCard";

export default function PresetStep() {
  const { state, actions, selectedPreset } = useEditor();
  const presets = filterPresets({
    mode: state.mode,
    category: state.ui.presetCategory,
    search: state.ui.presetSearch,
  });

  return (
    <div className="step-content preset-step">
      <div className="preset-toolbar">
        <div className="preset-search">
          <Icon name="search" size={18} />
          <input
            type="search"
            placeholder="Search presets, features or styles…"
            value={state.ui.presetSearch}
            onChange={(event) => actions.setPresetSearch(event.target.value)}
          />
          {state.ui.presetSearch && (
            <button type="button" onClick={() => actions.setPresetSearch("")}>
              <Icon name="close" size={16} />
            </button>
          )}
        </div>

        <div className="preset-categories" aria-label="Preset categories">
          {PRESET_CATEGORIES.map((category) => (
            <button
              className={state.ui.presetCategory === category ? "is-active" : ""}
              type="button"
              key={category}
              onClick={() => actions.setPresetCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      <div className="preset-result-header">
        <span>
          <strong>{presets.length}</strong> styles for your {state.mode} video
        </span>
        {selectedPreset && (
          <span className="selected-preset-chip">
            <Icon name="sparkle" size={15} />
            Current: {selectedPreset.name}
          </span>
        )}
      </div>

      {presets.length > 0 ? (
        <div className="preset-grid">
          {presets.map((preset) => (
            <PresetCard
              key={preset.id}
              preset={preset}
              selected={state.selectedPresetId === preset.id}
              onSelect={() => actions.applyPreset(preset)}
            />
          ))}
        </div>
      ) : (
        <section className="empty-state">
          <span><Icon name="search" size={28} /></span>
          <h2>No matching presets</h2>
          <p>Try another category or remove some words from your search.</p>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              actions.setPresetCategory("All");
              actions.setPresetSearch("");
            }}
          >
            Show all presets
          </Button>
        </section>
      )}

      <footer className="step-footer step-footer--split">
        <Button
          type="button"
          variant="ghost"
          icon="settings"
          onClick={() => {
            actions.clearPreset();
            actions.setStep("customize");
          }}
        >
          Start from custom settings
        </Button>
        <Button
          type="button"
          icon="arrowRight"
          iconPosition="right"
          disabled={!selectedPreset}
          onClick={() => actions.setStep("customize")}
        >
          Customize selected style
        </Button>
      </footer>
    </div>
  );
}
