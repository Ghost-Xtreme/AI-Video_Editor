import { useEffect, useRef } from "react";

// Single authoritative controller for the hero's scroll choreography and
// pointer parallax. One rAF loop, cached geometry (re-measured only on
// resize/font-load, never per frame), frame-rate-independent smoothing via
// an exponential half-life approach (so 60Hz and 144Hz displays ease at the
// same visual speed), and CSS custom properties as the only bridge to the
// stylesheet - no React re-renders while scrolling.

const EPSILON = 0.0005;
const SCROLL_HALF_LIFE = 120; // ms - time to close half the remaining distance
const POINTER_HALF_LIFE = 140;

// Below this width the hero falls back to a fully static layout (no sticky
// pin, no scroll-driven transforms) - matches the existing two-column vs
// stacked breakpoint for .lp-hero__inner, so the choreography never runs
// while the layout is still stacked single-column.
const TABLET_MIN_WIDTH = 981;
const DESKTOP_MIN_WIDTH = 1440;
const MIN_STAGE_HEIGHT = 560;

const WRITTEN_PROPS = [
  "--hero-copy-x",
  "--hero-copy-y",
  "--hero-copy-opacity",
  "--editor-scale",
  "--editor-x",
  "--editor-y",
  "--editor-rotate-x",
  "--editor-rotate-y",
  "--orb-x",
  "--orb-y",
  "--orb-opacity",
  "--editor-playhead",
  "--editor-playhead-opacity",
  "--editor-caption-glow",
  "--editor-caption-glow-alpha",
  "--editor-marker-opacity",
];

function clamp01(value) {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

function smoothstep(value) {
  const t = clamp01(value);
  return t * t * (3 - 2 * t);
}

function windowed(progress, start, end) {
  if (end <= start) return progress >= end ? 1 : 0;
  return smoothstep((progress - start) / (end - start));
}

function approach(current, target, halfLifeMs, dtMs) {
  return target + (current - target) * Math.pow(2, -dtMs / halfLifeMs);
}

const writeCache = new WeakMap();

function write(el, prop, value) {
  if (!el) return;
  let props = writeCache.get(el);
  if (!props) writeCache.set(el, (props = new Map()));
  if (props.get(prop) === value) return;
  props.set(prop, value);
  el.style.setProperty(prop, value);
}

export function useCinematicScroll({ scrollRef, stageRef, calloutRefs }) {
  useEffect(() => {
    const scrollEl = scrollRef.current;
    const stageEl = stageRef.current;
    if (!scrollEl || !stageEl) return undefined;

    const reduceMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finePointerQuery = window.matchMedia("(any-hover: hover) and (any-pointer: fine)");

    const geometry = { top: 0, span: 1 };
    const scroll = { current: 0, target: 0 };
    const pointer = { rawX: 0, rawY: 0, x: 0, y: 0 };
    let tier = "off"; // "off" | "tablet" | "desktop"
    let lastTime = 0;
    let rafId = 0;
    let resizeTimer = 0;
    let active = true;

    function computeTier() {
      if (reduceMotionQuery.matches) return "off";
      const w = window.innerWidth;
      if (w < TABLET_MIN_WIDTH || window.innerHeight < MIN_STAGE_HEIGHT) return "off";
      return w < DESKTOP_MIN_WIDTH ? "tablet" : "desktop";
    }

    function clearVars() {
      for (const prop of WRITTEN_PROPS) stageEl.style.removeProperty(prop);
      writeCache.delete(stageEl);
      for (const el of calloutRefs.current) {
        el?.style.removeProperty("--callout-scroll-opacity");
        if (el) writeCache.delete(el);
      }
    }

    function measure() {
      const rect = scrollEl.getBoundingClientRect();
      const scrollY = window.scrollY || window.pageYOffset || 0;
      geometry.top = rect.top + scrollY;
      geometry.span = Math.max(1, scrollEl.offsetHeight - window.innerHeight);
    }

    function readScroll() {
      const scrollY = window.scrollY || window.pageYOffset || 0;
      scroll.target = clamp01((scrollY - geometry.top) / geometry.span);
    }

    function paint() {
      const p = scroll.current;
      const tabletDamp = tier === "tablet" ? 0.55 : 1;

      const intro = windowed(p, 0.15, 0.35);
      const takeover = windowed(p, 0.35, 0.55);
      const timelineFocus = windowed(p, 0.55, 0.72);
      const dissolve = windowed(p, 0.72, 0.88);

      const copyShift = windowed(p, 0.15, 0.55);
      const copyDissolve = windowed(p, 0.55, 0.82);
      const copyOpacity = clamp01(1 - copyShift * 0.4 - copyDissolve * 0.85);
      const copyX = -(copyShift * 46 + copyDissolve * 18) * tabletDamp;
      const copyY = -(copyShift * 20 + copyDissolve * 22) * tabletDamp;

      const editorReduceRotate = clamp01(intro * 0.35 + takeover + timelineFocus * 0.3 + dissolve * 0.35);
      const finePointer = finePointerQuery.matches;
      const editorPointerInfluence = finePointer ? clamp01(1 - takeover * 1.3) : 0;
      // Scaled less aggressively on tablet - narrower viewports leave less
      // room to the right of the editor before it would have to be clipped.
      const scaleDamp = tier === "tablet" ? 0.78 : 1;
      const editorScale = 1 + (intro * 0.05 + takeover * 0.32 + timelineFocus * 0.1 + dissolve * 0.06) * scaleDamp;
      const editorX = -(takeover * 34 + timelineFocus * 16 + dissolve * 8) * tabletDamp;
      const editorY = -(takeover * 8) * tabletDamp;
      const baseRotY = -6 * (1 - editorReduceRotate) * tabletDamp;
      const baseRotX = 2 * (1 - editorReduceRotate) * tabletDamp;
      const editorRotY = baseRotY + pointer.x * 1.5 * editorPointerInfluence;
      const editorRotX = baseRotX + -pointer.y * 1 * editorPointerInfluence;

      const orbDrift = windowed(p, 0.15, 0.9) * tabletDamp;
      const orbDarken = windowed(p, 0.65, 0.95);
      const orbPointerInfluence = finePointer ? clamp01(1 - takeover) : 0;
      const orbX = orbDrift * 34 + pointer.x * 8 * orbPointerInfluence;
      const orbY = orbDrift * 26 + pointer.y * 6 * orbPointerInfluence;
      const orbOpacity = clamp01(1 - orbDarken * 0.55);

      write(stageEl, "--hero-copy-x", `${copyX.toFixed(2)}px`);
      write(stageEl, "--hero-copy-y", `${copyY.toFixed(2)}px`);
      write(stageEl, "--hero-copy-opacity", copyOpacity.toFixed(3));

      write(stageEl, "--editor-scale", editorScale.toFixed(4));
      write(stageEl, "--editor-x", `${editorX.toFixed(2)}px`);
      write(stageEl, "--editor-y", `${editorY.toFixed(2)}px`);
      write(stageEl, "--editor-rotate-x", `${editorRotX.toFixed(3)}deg`);
      write(stageEl, "--editor-rotate-y", `${editorRotY.toFixed(3)}deg`);

      write(stageEl, "--orb-x", `${orbX.toFixed(2)}px`);
      write(stageEl, "--orb-y", `${orbY.toFixed(2)}px`);
      write(stageEl, "--orb-opacity", orbOpacity.toFixed(3));

      write(stageEl, "--editor-playhead", `${(timelineFocus * 100).toFixed(2)}%`);
      write(stageEl, "--editor-playhead-opacity", timelineFocus.toFixed(3));
      write(stageEl, "--editor-caption-glow", `${(timelineFocus * 18).toFixed(2)}px`);
      write(stageEl, "--editor-caption-glow-alpha", (timelineFocus * 0.55).toFixed(3));
      write(stageEl, "--editor-marker-opacity", timelineFocus.toFixed(3));

      const callouts = calloutRefs.current;
      for (let i = 0; i < callouts.length; i += 1) {
        const el = callouts[i];
        if (!el) continue;
        const start = 0.28 + i * 0.03;
        const opacity = clamp01(1 - windowed(p, start, start + 0.16));
        write(el, "--callout-scroll-opacity", opacity.toFixed(3));
      }
    }

    function render(dt) {
      if (tier === "off") return false;

      scroll.current = approach(scroll.current, scroll.target, SCROLL_HALF_LIFE, dt);
      pointer.x = approach(pointer.x, pointer.rawX, POINTER_HALF_LIFE, dt);
      pointer.y = approach(pointer.y, pointer.rawY, POINTER_HALF_LIFE, dt);

      const scrollSettled = Math.abs(scroll.target - scroll.current) < EPSILON;
      const pointerSettled =
        Math.abs(pointer.rawX - pointer.x) < EPSILON && Math.abs(pointer.rawY - pointer.y) < EPSILON;

      if (scrollSettled) scroll.current = scroll.target;
      if (pointerSettled) {
        pointer.x = pointer.rawX;
        pointer.y = pointer.rawY;
      }

      paint();
      return !(scrollSettled && pointerSettled);
    }

    function schedule() {
      if (rafId) return;
      rafId = window.requestAnimationFrame(frame);
    }

    function frame(now) {
      rafId = 0;
      const dt = lastTime ? Math.min(48, now - lastTime) : 16.7;
      lastTime = now;
      if (render(dt)) schedule();
      else lastTime = 0;
    }

    function onScroll() {
      if (tier === "off") return;
      readScroll();
      schedule();
    }

    function onPointerMove(event) {
      if (tier === "off" || !finePointerQuery.matches) return;
      const bounds = stageEl.getBoundingClientRect();
      pointer.rawX = clamp01((event.clientX - bounds.left) / bounds.width) * 2 - 1;
      pointer.rawY = clamp01((event.clientY - bounds.top) / bounds.height) * 2 - 1;
      schedule();
    }

    function onPointerLeave() {
      pointer.rawX = 0;
      pointer.rawY = 0;
      schedule();
    }

    function resync() {
      const nextTier = computeTier();
      const wasOff = tier === "off";
      tier = nextTier;
      if (tier === "off") {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
        lastTime = 0;
        pointer.rawX = 0;
        pointer.rawY = 0;
        pointer.x = 0;
        pointer.y = 0;
        stageEl.classList.remove("is-cinematic");
        clearVars();
        return;
      }
      stageEl.classList.add("is-cinematic");
      if (!finePointerQuery.matches) {
        pointer.rawX = 0;
        pointer.rawY = 0;
      }
      measure();
      readScroll();
      if (wasOff) scroll.current = scroll.target;
      schedule();
    }

    function onResize() {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resync, 120);
    }

    resync();
    if (tier !== "off") paint();

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    stageEl.addEventListener("pointermove", onPointerMove, { passive: true });
    stageEl.addEventListener("pointerleave", onPointerLeave, { passive: true });
    reduceMotionQuery.addEventListener("change", resync);
    finePointerQuery.addEventListener("change", resync);

    document.fonts?.ready
      .then(() => {
        if (!active || tier === "off") return;
        measure();
        readScroll();
        schedule();
      })
      .catch(() => {});

    return () => {
      active = false;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(resizeTimer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      stageEl.removeEventListener("pointermove", onPointerMove);
      stageEl.removeEventListener("pointerleave", onPointerLeave);
      reduceMotionQuery.removeEventListener("change", resync);
      finePointerQuery.removeEventListener("change", resync);
      stageEl.classList.remove("is-cinematic");
      clearVars();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
