import { useLayoutEffect, useRef } from "react";
import { ArrowRight, Play } from "lucide-react";
import gsap from "gsap";
import MagneticButton from "./MagneticButton";
import BackgroundOrb from "./BackgroundOrb";
import { useBackendHealth } from "../hooks/useBackendHealth";
import { useCinematicScroll } from "./useCinematicScroll";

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
  const scrollRef = useRef(null);
  const sectionRef = useRef(null);
  const calloutRefs = useRef([]);
  calloutRefs.current = [];

  useCinematicScroll({ scrollRef, stageRef: sectionRef, calloutRefs });

  useLayoutEffect(() => {
    const section = sectionRef.current;
    if (!section) return undefined;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let context;

    function installEntrance() {
      context?.revert();
      context = undefined;

      if (motionQuery.matches) {
        gsap.set(
          section.querySelectorAll(
            ".lp-hero__eyebrow, .lp-hero__headline-line > span, .lp-hero__visual, .lp-orb__glow, .lp-orb__rim, .lp-hero__subtext, .lp-hero__actions, .lp-hero__status, .lp-editor-frame__track, .lp-editor-frame__ai, .lp-hero__callout",
          ),
          { clearProps: "opacity,visibility,transform,filter" },
        );
        return;
      }

      context = gsap.context(() => {
      const timeline = gsap.timeline({
        defaults: { ease: "power3.out" },
      });

      timeline
        .from(".lp-hero__eyebrow", {
          autoAlpha: 0,
          y: 14,
          duration: 0.42,
          clearProps: "opacity,visibility,transform",
        }, 0)
        .from(".lp-hero__headline-line > span", {
          autoAlpha: 0,
          yPercent: 115,
          rotateX: -10,
          duration: 0.78,
          stagger: 0.1,
          ease: "power4.out",
          clearProps: "opacity,visibility,transform",
        }, 0.08)
        .from(".lp-hero__visual", {
          autoAlpha: 0,
          x: 72,
          scale: 0.95,
          duration: 0.95,
          clearProps: "opacity,visibility,transform",
        }, 0.14)
        .from(".lp-orb__glow, .lp-orb__rim", {
          autoAlpha: 0,
          duration: 1.15,
          stagger: 0.08,
          clearProps: "opacity,visibility",
        }, 0.16)
        .from(".lp-hero__subtext", {
          autoAlpha: 0,
          y: 22,
          duration: 0.62,
          clearProps: "opacity,visibility,transform",
        }, 0.38)
        .from(".lp-hero__actions", {
          autoAlpha: 0,
          y: 18,
          duration: 0.55,
          clearProps: "opacity,visibility,transform",
        }, 0.5)
        .from(".lp-hero__status", {
          autoAlpha: 0,
          y: 12,
          duration: 0.48,
          clearProps: "opacity,visibility,transform",
        }, 0.62)
        .from(".lp-editor-frame__track", {
          scaleX: 0,
          transformOrigin: "left center",
          duration: 0.48,
          stagger: 0.08,
          clearProps: "transform",
        }, 0.68)
        .from(".lp-editor-frame__ai", {
          autoAlpha: 0,
          y: 12,
          duration: 0.46,
          clearProps: "opacity,visibility,transform",
        }, 0.82)
        .from(".lp-hero__callout", {
          autoAlpha: 0,
          filter: "blur(7px)",
          duration: 0.5,
          stagger: 0.08,
          clearProps: "opacity,visibility,filter",
        }, 0.78);
      }, section);
    }

    installEntrance();
    motionQuery.addEventListener("change", installEntrance);

    return () => {
      motionQuery.removeEventListener("change", installEntrance);
      context?.revert();
    };
  }, []);

  return (
    <div className="lp-hero-scroll" ref={scrollRef}>
      <section id="lp-top" className="lp-hero" ref={sectionRef}>
        <div className="lp-hero__grid-texture" aria-hidden="true" />
        <div className="lp-hero__vignette" aria-hidden="true" />
        <BackgroundOrb variant="hero" />

        <div className="lp-hero__inner">
          <div className="lp-hero__copy">
            <span className="lp-eyebrow lp-hero__eyebrow">AI VIDEO EDITOR</span>

            <h1 className="lp-hero__headline" aria-label="Edit at the speed of thought.">
              <span className="lp-hero__headline-line" aria-hidden="true">
                <span>Edit at the</span>
              </span>
              <span className="lp-hero__headline-line" aria-hidden="true">
                <span>speed of <span className="lp-hero__accent">thought.</span></span>
              </span>
            </h1>

            <p className="lp-hero__subtext">
              Turn raw footage into a finished, captioned video with an AI editor that
              understands what you actually mean — not another prompt box bolted onto a timeline.
            </p>

            <div className="lp-hero__actions">
              <MagneticButton variant="primary" onClick={onEnter}>
                Open the editor <ArrowRight size={15} />
              </MagneticButton>
              <a href="#lp-journey" className="lp-hero__secondary-link">
                <Play size={12} /> See how it works
              </a>
            </div>

            <div className="lp-hero__status">
              <span className={`lp-status-dot lp-status-dot--${health.status}`} />
              {STATUS_COPY[health.status] || STATUS_COPY.checking}
            </div>
          </div>

          <div className="lp-hero__visual">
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
                  <div className="lp-editor-frame__timeline">
                    <div className="lp-editor-frame__track lp-editor-frame__track--video">
                      <span className="lp-editor-frame__marker" style={{ left: "27%" }} />
                      <span className="lp-editor-frame__marker" style={{ left: "61%" }} />
                    </div>
                    <div className="lp-editor-frame__track lp-editor-frame__track--captions" />
                    <div className="lp-editor-frame__track lp-editor-frame__track--motion" />
                    <div className="lp-editor-frame__playhead" />
                  </div>
                  <div className="lp-editor-frame__ai">"Add large captions, faster cuts"</div>
                </div>
              </div>
            </div>

            {CALLOUTS.map((item, index) => (
              <span
                key={item.label}
                ref={(el) => {
                  calloutRefs.current[index] = el;
                }}
                className={`lp-hero__callout lp-hero__callout--${item.side}`}
                style={{ top: item.top }}
              >
                <i /> {item.label}
              </span>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
