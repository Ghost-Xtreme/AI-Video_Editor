import {
  CUT_INTENSITIES,
  ZOOM_INTENSITIES,
} from "../../config/editorConfig";
import { useEditor } from "../../state/EditorContext";
import Icon from "../common/Icon";
import SegmentedControl from "../common/SegmentedControl";
import Toggle from "../common/Toggle";
import SettingSection from "./SettingSection";

const CUT_DETAILS = {
  gentle: {
    label: "Natural cleanup",
    silence: "Long pauses only",
    feeling: "Calm and conversational",
    marks: [24, 66],
  },
  balanced: {
    label: "Creator pacing",
    silence: "Most distracting pauses",
    feeling: "Modern and focused",
    marks: [15, 37, 63, 84],
  },
  aggressive: {
    label: "Maximum retention",
    silence: "Nearly all dead space",
    feeling: "Fast and energetic",
    marks: [8, 23, 39, 52, 68, 81, 93],
  },
};

function TimelinePreview({ cuts, motion }) {
  const marks = cuts.enabled ? CUT_DETAILS[cuts.intensity].marks : [];
  const zoomCount = motion.zoomsEnabled
    ? motion.zoomIntensity === "aggressive"
      ? 6
      : motion.zoomIntensity === "balanced"
        ? 4
        : 2
    : 0;

  return (
    <div className="timeline-preview">
      <header>
        <span>EDIT TIMELINE PREVIEW</span>
        <small>Illustration</small>
      </header>
      <div className="timeline-preview__ruler">
        {["0:00", "0:10", "0:20", "0:30", "0:40"].map((time) => (
          <span key={time}>{time}</span>
        ))}
      </div>
      <div className="timeline-track timeline-track--video">
        <label><Icon name="video" size={14} /> Video</label>
        <div>
          <span className="timeline-clip" />
          {marks.map((position) => (
            <i className="timeline-cut" key={position} style={{ left: `${position}%` }} />
          ))}
        </div>
      </div>
      <div className="timeline-track timeline-track--audio">
        <label><Icon name="audio" size={14} /> Voice</label>
        <div className="waveform">
          {Array.from({ length: 48 }, (_, index) => (
            <i key={index} style={{ height: `${20 + ((index * 17) % 70)}%` }} />
          ))}
        </div>
      </div>
      <div className="timeline-track timeline-track--motion">
        <label><Icon name="zoom" size={14} /> Zooms</label>
        <div>
          {Array.from({ length: zoomCount }, (_, index) => (
            <span
              className="timeline-zoom"
              key={index}
              style={{ left: `${10 + index * (80 / Math.max(1, zoomCount - 1))}%` }}
            >
              +
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function PacingSettings() {
  const { state, actions } = useEditor();
  const { cuts, motion } = state.settings;
  const currentCutDetail = CUT_DETAILS[cuts.intensity];

  return (
    <div className="settings-layout settings-layout--timeline">
      <div className="settings-layout__main">
        <SettingSection
          title="Smart silence removal"
          description="Analyze the voiceover and rebuild video and audio around spoken sections."
          badge={cuts.enabled ? "ACTIVE" : "OFF"}
        >
          <Toggle
            checked={cuts.enabled}
            label="Remove silence and add jump cuts"
            description="Automatically shortens inactive moments while preserving synchronization."
            onChange={(value) => actions.setCutSetting("enabled", value)}
          />

          <div className="control-group control-group--spaced">
            <label>Cut intensity</label>
            <SegmentedControl
              options={CUT_INTENSITIES}
              value={cuts.intensity}
              disabled={!cuts.enabled}
              ariaLabel="Automatic cut intensity"
              onChange={(value) => actions.setCutSetting("intensity", value)}
            />
          </div>

          <div className={`effect-summary ${!cuts.enabled ? "is-disabled" : ""}`}>
            <span><Icon name="cut" size={20} /></span>
            <div>
              <strong>{cuts.enabled ? currentCutDetail.label : "Natural timing preserved"}</strong>
              <p>{cuts.enabled ? currentCutDetail.silence : "No pauses will be removed automatically."}</p>
            </div>
            <small>{cuts.enabled ? currentCutDetail.feeling : "Unedited pace"}</small>
          </div>
        </SettingSection>

        <SettingSection
          title="AI punch zooms"
          description="Add scale movement near transcript events to create visual emphasis."
          badge={motion.zoomsEnabled ? "ACTIVE" : "OFF"}
        >
          <Toggle
            checked={motion.zoomsEnabled}
            label="Add transcript-timed zooms"
            description="The backend places smooth zooms across important narration moments."
            onChange={(value) => actions.setMotionSetting("zoomsEnabled", value)}
          />

          <div className="control-group control-group--spaced">
            <label>Zoom intensity</label>
            <SegmentedControl
              options={ZOOM_INTENSITIES}
              value={motion.zoomIntensity}
              disabled={!motion.zoomsEnabled}
              ariaLabel="Punch zoom intensity"
              onChange={(value) => actions.setMotionSetting("zoomIntensity", value)}
            />
          </div>

          <div className="zoom-examples">
            <div className="zoom-examples__before">
              <span>Normal frame</span>
              <i />
            </div>
            <Icon name="arrowRight" size={20} />
            <div className={`zoom-examples__after is-${motion.zoomIntensity}`}>
              <span>Punch emphasis</span>
              <i />
            </div>
          </div>
        </SettingSection>
      </div>

      <aside className="settings-layout__preview">
        <TimelinePreview cuts={cuts} motion={motion} />
        <div className="preview-note">
          <strong>Audio remains synchronized</strong>
          <p>
            When cuts are enabled, the backend retimes video, voiceover and caption timestamps together.
          </p>
        </div>
      </aside>
    </div>
  );
}
