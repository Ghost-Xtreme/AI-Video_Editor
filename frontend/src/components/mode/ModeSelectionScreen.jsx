import { useEffect, useRef } from "react";
import gsap from "gsap";
import { VIDEO_MODES } from "../../config/editorConfig";
import { useBackendHealth } from "../../hooks/useBackendHealth";
import { useEditor } from "../../state/EditorContext";
import Icon from "../common/Icon";
import HeroOrb from "./HeroOrb";

const MODE_DETAILS = {
  short: {
    bestFor: [
      "YouTube Shorts",
      "TikTok videos",
      "Instagram Reels",
      "Gaming highlights",
      "Fast story videos",
    ],
    editingFeatures: [
      {
        icon: "cut",
        title: "High-retention cuts",
        description: "Remove pauses and tighten narration automatically.",
      },
      {
        icon: "zoom",
        title: "Dynamic punch zooms",
        description: "Add transcript-timed visual emphasis.",
      },
      {
        icon: "captions",
        title: "Large animated captions",
        description: "Create word-highlighted captions for mobile viewers.",
      },
    ],
    defaults: [
      "1080 × 1920 output",
      "Large yellow captions",
      "Balanced automatic cuts",
      "Dynamic punch zooms",
      "Blurred background canvas",
    ],
    estimate: "Best for 15–60 second outputs",
  },
  long: {
    bestFor: [
      "Full YouTube videos",
      "Gameplay commentary",
      "Tutorials and lessons",
      "Documentaries",
      "Video podcasts",
    ],
    editingFeatures: [
      {
        icon: "cut",
        title: "Natural pacing cleanup",
        description: "Remove distracting gaps while preserving context.",
      },
      {
        icon: "captions",
        title: "Readable subtitles",
        description: "Keep captions small and safely positioned.",
      },
      {
        icon: "output",
        title: "Landscape production",
        description: "Render full-resolution 16:9 YouTube video.",
      },
    ],
    defaults: [
      "1920 × 1080 output",
      "Small white subtitles",
      "Gentle pause cleanup",
      "Natural visual pacing",
      "Full-duration rendering",
    ],
    estimate: "Best for 2–30 minute outputs",
  },
};

function ModePreview({ mode }) {
  const isShort = mode.id === "short";

  return (
    <div className={`mode-preview mode-preview--${mode.id}`}>
      <div className="mode-preview__canvas">
        <div className="mode-preview__background" />
        <div className="mode-preview__video">
          <span className="mode-preview__hud mode-preview__hud--top" />
          <span className="mode-preview__subject" />
          <span className="mode-preview__hud mode-preview__hud--bottom" />
        </div>
        <div className="mode-preview__captions">
          <span>CREATE</span>
          <strong>{isShort ? "BETTER" : "CLEAR"}</strong>
          <span>VIDEOS</span>
        </div>
      </div>
      <span className="mode-preview__ratio">{mode.ratio}</span>
    </div>
  );
}
function ModeCard({ modeId, onSelect }) {
  const mode = VIDEO_MODES[modeId];
  const details = MODE_DETAILS[modeId];

  return (
    <article
      className={`mode-card mode-card--${mode.accent}`}
      onPointerMove={(event) => {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        const x = (event.clientX - bounds.left) / bounds.width - 0.5;
        const y = (event.clientY - bounds.top) / bounds.height - 0.5;
        event.currentTarget.style.setProperty("--mode-tilt-x", `${y * -2.4}deg`);
        event.currentTarget.style.setProperty("--mode-tilt-y", `${x * 3.2}deg`);
        event.currentTarget.style.setProperty("--mode-light-x", `${(x + 0.5) * 100}%`);
        event.currentTarget.style.setProperty("--mode-light-y", `${(y + 0.5) * 100}%`);
      }}
      onPointerLeave={(event) => {
        event.currentTarget.style.removeProperty("--mode-tilt-x");
        event.currentTarget.style.removeProperty("--mode-tilt-y");
        event.currentTarget.style.removeProperty("--mode-light-x");
        event.currentTarget.style.removeProperty("--mode-light-y");
      }}
    >
      <div className="mode-card__top">
        <ModePreview mode={mode} />

        <div className="mode-card__identity">
          <span className={`mode-card__icon is-${mode.accent}`}>
            <Icon name={mode.icon} size={25} />
          </span>
          <span>
            <small>{modeId === "short" ? "MOBILE-FIRST" : "FULL-FORMAT"}</small>
            <h2>{mode.name}</h2>
            <p>{mode.description}</p>
          </span>
        </div>
      </div>

      <div className="mode-card__metrics">
        <div>
          <span>Aspect ratio</span>
          <strong>{mode.ratio}</strong>
        </div>
        <div>
          <span>Resolution</span>
          <strong>
            {mode.width} × {mode.height}
          </strong>
        </div>
        <div>
          <span>Recommended</span>
          <strong>{mode.recommendedDuration}</strong>
        </div>
      </div>

      <div className="mode-card__body">
        <section>
          <h3>Editing workspace includes</h3>

          <div className="mode-feature-list">
            {details.editingFeatures.map((feature) => (
              <div className="mode-feature" key={feature.title}>
                <span>
                  <Icon name={feature.icon} size={18} />
                </span>
                <div>
                  <strong>{feature.title}</strong>
                  <p>{feature.description}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h3>Default editing setup</h3>
          <ul className="mode-default-list">
            {details.defaults.map((item) => (
              <li key={item}>
                <Icon name="check" size={15} />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <footer className="mode-card__footer">
        <span>
          <Icon name="clock" size={17} />
          {details.estimate}
        </span>

        <button type="button" onClick={() => onSelect(modeId)}>
          Open {modeId === "short" ? "Short" : "Long Video"} Editor
          <Icon name="arrowRight" size={18} />
        </button>
      </footer>
    </article>
  );
}

export default function ModeSelectionScreen() {
  const { actions } = useEditor();
  const health = useBackendHealth();
  const screenRef = useRef(null);

  useEffect(() => {
    const screen = screenRef.current;
    if (!screen || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return undefined;
    }

    const context = gsap.context(() => {
      const timeline = gsap.timeline({ defaults: { ease: "power3.out" } });
      timeline
        .from(".mode-hero__eyebrow", { autoAlpha: 0, y: 18, duration: 0.45 })
        .from(".mode-hero h1", { autoAlpha: 0, y: 42, duration: 0.72 }, "-=0.2")
        .from(".mode-hero__copy > p, .mode-hero__status", {
          autoAlpha: 0,
          y: 24,
          stagger: 0.09,
          duration: 0.55,
        }, "-=0.38")
        .from(".mode-hero__orb", { autoAlpha: 0, scale: 0.78, rotate: -7, duration: 1.05 }, 0.12)
        .from(".mode-card", {
          autoAlpha: 0,
          y: 70,
          rotateX: 7,
          stagger: 0.14,
          duration: 0.86,
          clearProps: "transform",
        }, 0.58)
        .from(".voiceover-promo, .mode-comparison", {
          autoAlpha: 0,
          y: 45,
          stagger: 0.12,
          duration: 0.72,
        }, 0.92);
    }, screen);

    return () => context.revert();
  }, []);

  return (
    <main className="mode-screen" ref={screenRef}>
      <section className="mode-hero">
        <div className="mode-hero__copy">
          <span className="mode-hero__eyebrow">
            <Icon name="sparkle" size={16} />
            CHOOSE YOUR WORKSPACE
          </span>
          <h1>What type of video are you creating?</h1>
          <p>
            Your choice changes the canvas, presets, recommended pacing,
            captions and rendering defaults. You can return here at any time.
          </p>

          <div className="mode-hero__status">
            <span className={`status-light status-light--${health.status}`} />
            {health.status === "online" && (
              <>
                Backend is ready
                {health.details?.ffmpeg && <small>FFmpeg connected</small>}
              </>
            )}
            {health.status === "checking" && "Checking local backend…"}
            {health.status === "offline" && (
              <>
                Backend is offline
                <button type="button" onClick={health.check}>
                  Check again
                </button>
              </>
            )}
          </div>
        </div>

        <div className="mode-hero__orb">
          <div className="hero-orb__aura" />
          <HeroOrb />
        </div>
      </section>

      <section className="mode-grid" aria-label="Video format choices">
        <ModeCard modeId="short" onSelect={actions.selectMode} />
        <ModeCard modeId="long" onSelect={actions.selectMode} />
      </section>

      <section className="voiceover-promo">
        <div className="voiceover-promo__icon">
          <Icon name="audio" size={22} />
        </div>
        <div className="voiceover-promo__copy">
          <span>NO NARRATION YET?</span>
          <h3>Generate an AI voiceover first</h3>
          <p>
            Write your script, pick a voice and accent, mark where it should
            pause or change tone - then bring the finished narration straight
            into either editor below.
          </p>
        </div>
        <button
          type="button"
          className="voiceover-promo__button"
          onClick={actions.enterVoiceoverStudio}
        >
          Open Voiceover Studio
          <Icon name="arrowRight" size={16} />
        </button>
      </section>

      <section className="mode-comparison">
        <div className="mode-comparison__heading">
          <span>
            <Icon name="info" size={18} />
          </span>
          <div>
            <h2>Not sure which workspace to choose?</h2>
            <p>
              Choose based on where viewers will watch the finished video.
            </p>
          </div>
        </div>

        <div className="comparison-table" role="table">
          <div className="comparison-table__row comparison-table__header" role="row">
            <span role="columnheader">Decision</span>
            <span role="columnheader">Short vertical video</span>
            <span role="columnheader">Long landscape video</span>
          </div>
          <div className="comparison-table__row" role="row">
            <strong role="cell">Primary platform</strong>
            <span role="cell">Shorts, TikTok and Reels</span>
            <span role="cell">YouTube and desktop</span>
          </div>
          <div className="comparison-table__row" role="row">
            <strong role="cell">Viewer behavior</strong>
            <span role="cell">Fast scrolling and mobile viewing</span>
            <span role="cell">Intentional long-form viewing</span>
          </div>
          <div className="comparison-table__row" role="row">
            <strong role="cell">Recommended pacing</strong>
            <span role="cell">Frequent cuts and visual emphasis</span>
            <span role="cell">Natural rhythm and structured sections</span>
          </div>
          <div className="comparison-table__row" role="row">
            <strong role="cell">Caption approach</strong>
            <span role="cell">Large animated word groups</span>
            <span role="cell">Smaller readable subtitles</span>
          </div>
          <div className="comparison-table__row" role="row">
            <strong role="cell">Typical duration</strong>
            <span role="cell">15–60 seconds</span>
            <span role="cell">2–30 minutes</span>
          </div>
        </div>
      </section>
    </main>
  );
}

