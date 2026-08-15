import { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";

/**
 * Decorative CSS-only sphere - no WebGL. A dark translucent object lit from
 * one side only (rim light along ~1/4 of the silhouette); the rest of the
 * edge dissolves into darkness rather than glowing uniformly. Reacts gently
 * to the pointer on desktop, stays static on touch devices and under
 * prefers-reduced-motion.
 */
export default function BackgroundOrb({ variant = "hero", className = "" }) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 70, damping: 18, mass: 0.9 });
  const springY = useSpring(y, { stiffness: 70, damping: 18, mass: 0.9 });
  const [interactive, setInteractive] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const pointerQuery = window.matchMedia("(any-hover: hover) and (any-pointer: fine)");
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateInteraction = () => {
      const enabled = pointerQuery.matches && !motionQuery.matches && variant === "hero";
      setInteractive(enabled);
      if (!enabled) {
        x.set(0);
        y.set(0);
      }
    };

    updateInteraction();
    pointerQuery.addEventListener("change", updateInteraction);
    motionQuery.addEventListener("change", updateInteraction);

    return () => {
      pointerQuery.removeEventListener("change", updateInteraction);
      motionQuery.removeEventListener("change", updateInteraction);
    };
  }, [variant, x, y]);

  useEffect(() => {
    if (!interactive) return undefined;

    function handleMove(event) {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const px = (event.clientX / vw - 0.5) * 2;
      const py = (event.clientY / vh - 0.5) * 2;
      x.set(px * 18);
      y.set(py * 14);
    }

    window.addEventListener("pointermove", handleMove);
    return () => window.removeEventListener("pointermove", handleMove);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [interactive]);

  return (
    <motion.div
      ref={ref}
      className={`lp-orb lp-orb--${variant} ${interactive ? "is-interactive" : ""} ${className}`}
      style={{ x: springX, y: springY }}
      aria-hidden="true"
    >
      <div className="lp-orb__glow" />
      <div className="lp-orb__body">
        <div className="lp-orb__rim" />
        <div className="lp-orb__drift" />
        <div className="lp-orb__highlight" />
      </div>
      <svg className="lp-orb__ring" viewBox="0 0 200 200" aria-hidden="true">
        <path d="M 14 112 A 86 32 0 1 1 186 96" />
      </svg>
    </motion.div>
  );
}
