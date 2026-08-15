import { useRef, useState } from "react";
import { ArrowUpRight, Bot, Headphones, Eye, Brain, WandSparkles, Zap } from "lucide-react";
import { useSectionChoreography } from "./useSectionChoreography";
import DetailModal from "./DetailModal";

const CAPABILITIES = [
  {
    icon: Bot,
    title: "CONVERSATION",
    copy: "Direct the editor in plain language",
    detail: "Tell AYNX how the edit should feel. The assistant translates creative direction into supported editor settings instead of leaving you to hunt through controls.",
    points: ["Adjust captions, pacing, cuts, zooms, quality, and duration", "Apply only the settings requested", "Keep the conversation connected to the current project"],
    outcome: "You can describe the result naturally while retaining direct control over every setting.",
  },
  {
    icon: Headphones,
    title: "VOICE",
    copy: "Build expressive narration from a script",
    detail: "Create a complete voiceover from one or more script segments, with voice, delivery style, accent, and pause controls.",
    points: ["Preview individual lines before generating", "Combine segments into one narration track", "Bring the generated audio directly into the editor"],
    outcome: "Start an edit with finished narration even when you have not recorded a voice track.",
  },
  {
    icon: Eye,
    title: "VISION",
    copy: "Read footage and reference style",
    detail: "AYNX can inspect sampled video frames and measured media information to understand visual context and editing characteristics.",
    points: ["Analyze pacing and visual treatment", "Choose which reference characteristics should influence the edit", "Use inspiration without copying another video's content"],
    outcome: "Creative references become controllable style guidance instead of vague guesswork.",
  },
  {
    icon: Brain,
    title: "REASONING",
    copy: "Plan edits around speech and timing",
    detail: "Speech timestamps provide the structure for silence removal, caption timing, zoom placement, and overlay retiming.",
    points: ["Find spoken sections and meaningful pauses", "Rebuild timestamps after cuts", "Keep footage, narration, captions, and overlays synchronized"],
    outcome: "Automatic edits follow the actual narration rather than applying random effects.",
  },
  {
    icon: WandSparkles,
    title: "CREATION",
    copy: "Compose captions, motion, and overlays",
    detail: "Turn the planned timeline into a designed composition with animated captions, controlled movement, and timed visual assets.",
    points: ["Word-highlighted caption styling", "Speech-aware punch zooms", "Timed image and video overlays"],
    outcome: "The final video feels intentionally edited while remaining easy to refine.",
  },
  {
    icon: Zap,
    title: "AUTOMATION",
    copy: "Render repeatable, publishable outputs",
    detail: "AYNX converts the chosen format and controls into a repeatable FFmpeg render pipeline for vertical, landscape, and square video.",
    points: ["Normalize and join multiple source clips", "Render canvas, audio, effects, and captions together", "Return a downloadable MP4"],
    outcome: "Repetitive production work is automated without hiding the decisions that shape the result.",
  },
];

function CapabilityPanel({ icon: Icon, title, copy, index, onSelect, ...details }) {
  return (
    <button
      type="button"
      className="lp-capability"
      onClick={() => onSelect({ icon: Icon, title, copy, ...details })}
      aria-label={`Learn more about ${title.toLowerCase()}`}
    >
      <div className="lp-capability__grid" />
      <div className="lp-capability__top">
        <span>0{index + 1} / 06</span>
        <span className="lp-capability__pulse" />
      </div>
      <span className="lp-capability__icon">
        <Icon size={22} />
      </span>
      <h3>{title}</h3>
      <p>{copy}</p>
      <span className="lp-card-more">Explore details <ArrowUpRight size={14} /></span>
      <span className="lp-capability__line" />
    </button>
  );
}

export default function CapabilitiesSection() {
  const sectionRef = useRef(null);
  const [selected, setSelected] = useState(null);
  useSectionChoreography(sectionRef, "capabilities");

  return (
    <section id="lp-capabilities" className="lp-section lp-capabilities lp-choreographed" ref={sectionRef}>
      <div className="lp-section__heading">
        <span className="lp-eyebrow">INTELLIGENCE LAYER</span>
        <h2>
          ONE INTELLIGENCE.
          <br />
          <span className="lp-gradient-text">MULTIPLE DIMENSIONS.</span>
        </h2>
      </div>

      <div className="lp-capability-grid">
        {CAPABILITIES.map((item, index) => (
          <CapabilityPanel key={item.title} index={index} onSelect={setSelected} {...item} />
        ))}
      </div>
      <DetailModal item={selected} category="AYNX CAPABILITY" onClose={() => setSelected(null)} />
    </section>
  );
}
