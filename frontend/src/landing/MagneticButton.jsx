import { useEffect } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";

export default function MagneticButton({
  children,
  variant = "primary",
  onClick,
  type = "button",
  strength = 0.16,
  className = "",
  disabled = false,
}) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const reduceMotion = useReducedMotion();
  const springX = useSpring(x, { stiffness: 300, damping: 20 });
  const springY = useSpring(y, { stiffness: 300, damping: 20 });

  useEffect(() => {
    if (!reduceMotion) return;
    x.set(0);
    y.set(0);
  }, [reduceMotion, x, y]);

  function handleMouseMove(event) {
    if (disabled || reduceMotion) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    x.set((event.clientX - bounds.left - bounds.width / 2) * strength);
    y.set((event.clientY - bounds.top - bounds.height / 2) * strength);
  }

  function handleMouseLeave() {
    x.set(0);
    y.set(0);
  }

  return (
    <motion.button
      type={type}
      style={{ x: springX, y: springY }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
      whileTap={disabled || reduceMotion ? undefined : { scale: 0.97 }}
      disabled={disabled}
      className={`lp-magnetic-button lp-magnetic-button--${variant} ${className}`}
    >
      <span>{children}</span>
    </motion.button>
  );
}
