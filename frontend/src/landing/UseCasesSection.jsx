import { useRef, useState } from "react";
import { ArrowUpRight, Clapperboard, Building2, Megaphone, GraduationCap, Scissors } from "lucide-react";
import { useSectionChoreography } from "./useSectionChoreography";
import DetailModal from "./DetailModal";

const USE_CASES = [
  {
    icon: Clapperboard,
    title: "Content Creators",
    copy: "Turn raw footage into a captioned, paced Short in one pass, then let the AI assistant fine-tune style with plain language.",
    detail: "Move from recorded footage to a polished creator-ready edit without repeating the same mechanical timeline work for every upload.",
    points: ["Fast vertical and landscape workflows", "Creator-friendly captions and pacing", "Plain-language refinement after the first render"],
    outcome: "Spend more time on the idea and performance, and less time rebuilding routine edits.",
  },
  {
    icon: Building2,
    title: "Agencies",
    copy: "Standardize output across clients with presets and an AI voiceover studio that keeps every deliverable on-brand.",
    detail: "Create repeatable editing setups for different clients and formats while retaining room for project-specific direction.",
    points: ["Reusable presets and consistent output controls", "Multiple clips and timed brand assets", "Reference-style influence for visual consistency"],
    outcome: "Teams can produce consistent deliverables without forcing every project into the same generic template.",
  },
  {
    icon: Megaphone,
    title: "Marketers",
    copy: "Go from a script to a captioned ad-ready clip fast, with punch zooms and pacing tuned for retention.",
    detail: "Pair a prepared message with generated narration or uploaded voice, then build a concise video designed for clear delivery.",
    points: ["Script-to-voiceover workflow", "Attention-aware captions and movement", "Short-form output controls"],
    outcome: "Campaign concepts reach a reviewable video stage faster while messaging stays editable.",
  },
  {
    icon: GraduationCap,
    title: "E-Learning",
    copy: "Long-form mode keeps pacing natural and subtitles readable, with an AI-generated narration track when you need one.",
    detail: "Build structured educational videos that preserve context, use readable captions, and avoid aggressive short-form pacing.",
    points: ["Natural long-form silence cleanup", "Readable subtitle placement", "Support for tutorials and narrated lessons"],
    outcome: "Instruction remains clear and watchable without turning every lesson into a rapid-fire montage.",
  },
  {
    icon: Scissors,
    title: "Short-Form Editors",
    copy: "Automatic cuts, animated word-level captions, and vertical framing built specifically for Shorts, Reels and TikTok.",
    detail: "Use the vertical pipeline for high-retention edits with tighter pacing, large captions, and controlled visual emphasis.",
    points: ["9:16 composition at 1080 × 1920", "Speech-aware jump cuts", "Animated caption groups and punch zooms"],
    outcome: "Create platform-ready vertical edits while keeping intensity and styling under your control.",
  },
];

export default function UseCasesSection() {
  const sectionRef = useRef(null);
  const [selected, setSelected] = useState(null);
  useSectionChoreography(sectionRef, "usecases");

  return (
    <section id="lp-use-cases" className="lp-section lp-usecases lp-choreographed" ref={sectionRef}>
      <div className="lp-section__heading lp-section__heading--centered">
        <span className="lp-eyebrow">WHO IT'S FOR</span>
        <h2>
          BUILT FOR EVERY
          <br />
          <span className="lp-gradient-text">KIND OF EDITOR.</span>
        </h2>
      </div>

      <div className="lp-usecase-grid">
        {USE_CASES.map((item) => (
          <button
            type="button"
            className="lp-usecase"
            key={item.title}
            onClick={() => setSelected(item)}
            aria-label={`Learn more about AYNX for ${item.title}`}
          >
            <span className="lp-usecase__icon">
              <item.icon size={20} />
            </span>
            <h3>{item.title}</h3>
            <p>{item.copy}</p>
            <span className="lp-card-more">See workflow <ArrowUpRight size={14} /></span>
          </button>
        ))}
      </div>
      <DetailModal item={selected} category="BUILT FOR" onClose={() => setSelected(null)} />
    </section>
  );
}

