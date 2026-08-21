import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useBackendHealth } from "../hooks/useBackendHealth";
import { SUPPORTED_VIDEO_EXTENSIONS } from "../config/editorConfig";

gsap.registerPlugin(ScrollTrigger);

function AnimatedCount({ value, suffix = "" }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let trigger;
    let tween;

    function install() {
      trigger?.kill();
      tween?.kill();
      trigger = undefined;
      tween = undefined;

      if (motionQuery.matches) {
        el.textContent = `${value}${suffix}`;
        return;
      }

      const proxy = { count: 0 };
      el.textContent = `0${suffix}`;
      trigger = ScrollTrigger.create({
        trigger: el,
        start: "top 90%",
        once: true,
        onEnter: () => {
          tween = gsap.to(proxy, {
            count: value,
            duration: 1.4,
            ease: "power2.out",
            onUpdate: () => {
              el.textContent = `${Math.round(proxy.count)}${suffix}`;
            },
          });
        },
      });
    }

    install();
    motionQuery.addEventListener("change", install);
    return () => {
      motionQuery.removeEventListener("change", install);
      trigger?.kill();
      tween?.kill();
    };
  }, [value, suffix]);

  return <strong ref={ref}>0{suffix}</strong>;
}

export default function MetricsSection() {
  const health = useBackendHealth();
  const [statusLabel, setStatusLabel] = useState("CHECKING");

  useEffect(() => {
    if (health.status === "online") setStatusLabel("ONLINE");
    else if (health.status === "checking") setStatusLabel("CHECKING");
    else setStatusLabel("OFFLINE");
  }, [health.status]);

  return (
    <section className="lp-section lp-metrics">
      <div className="lp-section__heading lp-section__heading--centered" data-reveal>
        <span className="lp-eyebrow">LIVE DIAGNOSTICS</span>
        <h2>SYSTEM AT A GLANCE</h2>
      </div>

      <div className="lp-metrics__grid" data-reveal>
        <div className="lp-metric-tile">
          <span className={`lp-status-dot lp-status-dot--${health.status}`} />
          <small>AI STATUS</small>
          <strong>{statusLabel}</strong>
        </div>
        <div className="lp-metric-tile">
          <small>RENDER ENGINE</small>
          <strong>FFMPEG</strong>
        </div>
        <div className="lp-metric-tile">
          <small>ASSISTANT MODEL</small>
          <strong>GEMINI</strong>
        </div>
        <div className="lp-metric-tile">
          <small>PROCESSING</small>
          <strong>LOCAL-FIRST</strong>
        </div>
        <div className="lp-metric-tile">
          <small>MAX OUTPUT</small>
          <AnimatedCount value={1080} suffix="P" />
        </div>
        <div className="lp-metric-tile">
          <small>FORMATS SUPPORTED</small>
          <AnimatedCount value={SUPPORTED_VIDEO_EXTENSIONS.length} />
        </div>
      </div>
    </section>
  );
}
