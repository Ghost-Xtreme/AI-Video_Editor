import { useEffect, useState } from "react";

const SYSTEM_LABELS = [
  "CORE ONLINE",
  "NEURAL NETWORK ACTIVE",
  "VOICE SYSTEM READY",
  "VISION ONLINE",
  "MEMORY CONNECTED",
];

export default function LoadingSequence({ onDone }) {
  const [progress, setProgress] = useState(0);
  const [labelIndex, setLabelIndex] = useState(0);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const totalMs = reduceMotion ? 200 : 1900;
    const start = performance.now();

    let frame;
    let doneTimer;
    function tick(now) {
      const elapsed = now - start;
      const pct = Math.min(100, Math.round((elapsed / totalMs) * 100));
      setProgress(pct);
      setLabelIndex(Math.min(SYSTEM_LABELS.length - 1, Math.floor((pct / 100) * SYSTEM_LABELS.length)));

      if (elapsed < totalMs) {
        frame = requestAnimationFrame(tick);
      } else {
        setLeaving(true);
        doneTimer = window.setTimeout(onDone, 420);
      }
    }
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(doneTimer);
    };
  }, [onDone]);

  return (
    <div className={`lp-loader ${leaving ? "is-leaving" : ""}`}>
      <div className="lp-loader__scanner">
        <svg viewBox="0 0 120 120" className="lp-loader__ring">
          <circle cx="60" cy="60" r="52" className="lp-loader__ring-track" />
          <circle
            cx="60"
            cy="60"
            r="52"
            className="lp-loader__ring-progress"
            style={{ strokeDashoffset: 327 - (327 * progress) / 100 }}
          />
        </svg>
        <span className="lp-loader__point" />
        <span className="lp-loader__percent">{progress}%</span>
      </div>

      <p className="lp-loader__title">INITIALIZING INTELLIGENCE</p>
      <p className="lp-loader__label">{SYSTEM_LABELS[labelIndex]}</p>

      <div className="lp-loader__lines">
        {SYSTEM_LABELS.map((label, index) => (
          <span key={label} className={index <= labelIndex ? "is-active" : ""} />
        ))}
      </div>
    </div>
  );
}
