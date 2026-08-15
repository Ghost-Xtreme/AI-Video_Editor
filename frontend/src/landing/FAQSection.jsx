import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { SUPPORTED_VIDEO_EXTENSIONS, SUPPORTED_AUDIO_EXTENSIONS } from "../config/editorConfig";

const FAQS = [
  {
    q: "Is AYNX free to use?",
    a: "Yes. The core editor is free to use right now while paid plans are being finished, and a Free tier will stay available after that.",
  },
  {
    q: "Does my video get uploaded to the cloud?",
    a: "No. Rendering runs locally through FFmpeg on your own machine - your source footage isn't sent to a third-party rendering service.",
  },
  {
    q: "What AI actually powers AYNX?",
    a: "The AI assistant runs on Google Gemini, and AI voice narration runs on Kokoro. Nothing is a mystery black box - both are named because both are real, working integrations.",
  },
  {
    q: "Do I need an internet connection?",
    a: "Editing and rendering work without one. The AI assistant and AI Voiceover Studio need a connection, since those reach Gemini and the local voice service.",
  },
  {
    q: "Can I use my own voiceover instead of AI narration?",
    a: "Yes - upload your own audio track directly, or generate one from a script in the AI Voiceover Studio and use that instead.",
  },
  {
    q: "What file formats are supported?",
    a: `Video: ${SUPPORTED_VIDEO_EXTENSIONS.join(", ")}. Audio: ${SUPPORTED_AUDIO_EXTENSIONS.join(", ")}.`,
  },
];

function FAQItem({ item, isOpen, onToggle }) {
  return (
    <div className={`lp-faq__item ${isOpen ? "is-open" : ""}`}>
      <button type="button" className="lp-faq__question" onClick={onToggle}>
        {item.q}
        <ChevronDown size={16} />
      </button>
      <div className="lp-faq__answer">
        <p>{item.a}</p>
      </div>
    </div>
  );
}

export default function FAQSection() {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <section id="lp-faq" className="lp-section lp-faq">
      <div className="lp-section__heading lp-section__heading--centered" data-reveal>
        <span className="lp-eyebrow">FAQ</span>
        <h2>
          QUESTIONS,
          <br />
          <span className="lp-gradient-text">ANSWERED HONESTLY.</span>
        </h2>
      </div>

      <div className="lp-faq__list" data-reveal>
        {FAQS.map((item, index) => (
          <FAQItem
            key={item.q}
            item={item}
            isOpen={openIndex === index}
            onToggle={() => setOpenIndex((current) => (current === index ? -1 : index))}
          />
        ))}
      </div>
    </section>
  );
}
