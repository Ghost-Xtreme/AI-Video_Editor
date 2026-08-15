import { useRef, useState } from "react";
import { ArrowUpRight, HardDrive, ShieldCheck, MessagesSquare, Hammer } from "lucide-react";
import { useSectionChoreography } from "./useSectionChoreography";
import DetailModal from "./DetailModal";

const POINTS = [
  {
    icon: HardDrive,
    title: "Local-first rendering",
    copy: "FFmpeg runs on your own machine. Your source footage isn't uploaded to a cloud rendering farm to get edited.",
    detail: "The main video assembly and encoding pipeline runs through the local FastAPI backend and your installed FFmpeg tools.",
    points: ["Local FFmpeg and FFprobe processing", "Per-job temporary workspaces", "Automatic cleanup after delivery"],
    outcome: "Large source files do not need to be sent to a third-party cloud rendering farm.",
  },
  {
    icon: ShieldCheck,
    title: "A transparent AI stack",
    copy: "The assistant runs on Google Gemini and voice narration on Kokoro - named, not a mystery black box.",
    detail: "AYNX identifies which systems power each feature and distinguishes local media work from optional connected AI services.",
    points: ["Local FFmpeg rendering", "Local Whisper transcription when configured", "Gemini-powered connected assistant and analysis features"],
    outcome: "You can understand which features are local and which require a configured external service.",
  },
  {
    icon: MessagesSquare,
    title: "Plain-language control",
    copy: "\"Bigger captions, faster cuts\" is a real instruction the AI assistant can act on - not just a settings panel.",
    detail: "The assistant can return structured changes that map directly onto supported editor controls.",
    points: ["Change only the requested controls", "Review the resulting settings in the editor", "Combine conversation with manual adjustment"],
    outcome: "Natural language accelerates configuration without replacing precise controls.",
  },
  {
    icon: Hammer,
    title: "Built in the open, still moving",
    copy: "AYNX is actively being built. Features ship fast and honestly - if something's not live yet, we'll say so.",
    detail: "The product presents current capabilities directly and avoids pretending that planned features are already complete.",
    points: ["Visible backend and dependency health", "Named integrations", "Clear errors when a service is unavailable"],
    outcome: "You get a more trustworthy picture of what the editor can do today.",
  },
];

export default function WhyAynxSection() {
  const sectionRef = useRef(null);
  const [selected, setSelected] = useState(null);
  useSectionChoreography(sectionRef, "why");

  return (
    <section id="lp-why" className="lp-section lp-why lp-choreographed" ref={sectionRef}>
      <div className="lp-section__heading lp-section__heading--centered">
        <span className="lp-eyebrow">WHY AYNX</span>
        <h2>
          BUILT DIFFERENT,
          <br />
          <span className="lp-gradient-text">ON PURPOSE.</span>
        </h2>
      </div>

      <div className="lp-why__grid">
        {POINTS.map((point) => (
          <button
            type="button"
            className="lp-why__card"
            key={point.title}
            onClick={() => setSelected(point)}
            aria-label={`Learn more about ${point.title}`}
          >
            <span className="lp-why__icon">
              <point.icon size={19} />
            </span>
            <h3>{point.title}</h3>
            <p>{point.copy}</p>
            <span className="lp-card-more">Read more <ArrowUpRight size={14} /></span>
          </button>
        ))}
      </div>
      <DetailModal item={selected} category="WHY AYNX" onClose={() => setSelected(null)} />
    </section>
  );
}
