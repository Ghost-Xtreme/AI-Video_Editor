import { ArrowRight, Play } from "lucide-react";
import MagneticButton from "./MagneticButton";
import BackgroundOrb from "./BackgroundOrb";
import { useBackendHealth } from "../hooks/useBackendHealth";

const CALLOUTS = [
  { label: "AI cuts", top: "20%", side: "left" },
  { label: "Captions", top: "62%", side: "left" },
  { label: "Reference style", top: "30%", side: "right" },
  { label: "Voiceover", top: "72%", side: "right" },
];

const STATUS_COPY = {
  online: "Backend running locally",
  checking: "Checking backend…",
  offline: "Backend offline",
  warning: "Backend needs attention",
};

export default function HeroSection({ onEnter }) {
  const health = useBackendHealth();

  return (
    <section id="lp-top" className="lp-hero">
      <div className="lp-hero__grid-texture" aria-hidden="true" />
      <div className="lp-hero__vignette" aria-hidden="true" />
      <BackgroundOrb variant="hero" />

      <div className="lp-hero__inner">
        <div className="lp-hero__copy" data-reveal>
          <span className="lp-eyebrow">AI VIDEO EDITOR</span>

          <h1 className="lp-hero__headline">
            Edit at the
            <br />
            speed of <span className="lp-hero__accent">thought.</span>
          </h1>

          <p className="lp-hero__subtext">
            Turn raw footage into a finished, captioned video with an AI editor that
            understands what you actually mean — not another prompt box bolted onto a timeline.
          </p>

          <div className="lp-hero__actions">
            <MagneticButton variant="primary" onClick={onEnter}>
              Open the editor <ArrowRight size={15} />
            </MagneticButton>
            <a href="#lp-showcase" className="lp-hero__secondary-link">
              <Play size={12} /> See how it works
            </a>
          </div>

          <div className="lp-hero__status">
            <span className={`lp-status-dot lp-status-dot--${health.status}`} />
            {STATUS_COPY[health.status] || STATUS_COPY.checking}
          </div>
        </div>

        <div className="lp-hero__visual" data-reveal-right>
          <div className="lp-editor-frame">
            <div className="lp-editor-frame__bar">
              <span /><span /><span />
              <small>AYNX — Customize</small>
            </div>
            <div className="lp-editor-frame__body">
              <div className="lp-editor-frame__rail">
                <div className="is-done">1 · Upload media</div>
                <div className="is-done">2 · Choose style</div>
                <div className="is-active">3 · Customize</div>
                <div>4 · Review &amp; render</div>
              </div>
              <div className="lp-editor-frame__main">
                <div className="lp-editor-frame__track lp-editor-frame__track--video" />
                <div className="lp-editor-frame__track lp-editor-frame__track--captions" />
                <div className="lp-editor-frame__track lp-editor-frame__track--motion" />
                <div className="lp-editor-frame__ai">"Add large captions, faster cuts"</div>
              </div>
            </div>
          </div>

          {CALLOUTS.map((item) => (
            <span
              key={item.label}
              className={`lp-hero__callout lp-hero__callout--${item.side}`}
              style={{ top: item.top }}
            >
              <i /> {item.label}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
