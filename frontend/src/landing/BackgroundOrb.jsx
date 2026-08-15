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
  const springX = useSpring(x, { stiffness: 35, damping: 22, mass: 1.1 });
  const springY = useSpring(y, { stiffness: 35, damping: 22, mass: 1.1 });
  const [interactive, setInteractive] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setInteractive(!coarse && !reduceMotion && variant === "hero");
  }, [variant]);

  useEffect(() => {
    if (!interactive) return undefined;

    function handleMove(event) {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const px = (event.clientX / vw - 0.5) * 2;
      const py = (event.clientY / vh - 0.5) * 2;
      // Deliberately small - a physical object settling slightly, not chasing the cursor.
      x.set(px * 7);
      y.set(py * 6);
    }

    window.addEventListener("pointermove", handleMove);
    return () => window.removeEventListener("pointermove", handleMove);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [interactive]);

  return (
    <motion.div
      ref={ref}
      className={`lp-orb lp-orb--${variant} ${className}`}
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
