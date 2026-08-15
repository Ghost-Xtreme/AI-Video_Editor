import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export function useRevealOnScroll(containerRef, deps = []) {
  useEffect(() => {
    const root = containerRef.current;
    if (!root) return undefined;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const targets = root.querySelectorAll("[data-reveal]");
    const triggers = [];

    targets.forEach((el) => {
      if (reduceMotion) {
        gsap.set(el, { opacity: 1, y: 0 });
        return;
      }

      const fromX = el.hasAttribute("data-reveal-left")
        ? -32
        : el.hasAttribute("data-reveal-right")
        ? 32
        : 0;

      gsap.set(el, { opacity: 0, y: fromX ? 0 : 26, x: fromX });

      const trigger = ScrollTrigger.create({
        trigger: el,
        start: "top 88%",
        once: true,
        onEnter: () => {
          gsap.to(el, {
            opacity: 1,
            y: 0,
            x: 0,
            duration: 0.85,
            ease: "power3.out",
          });
        },
      });
      triggers.push(trigger);
    });

    return () => {
      triggers.forEach((trigger) => trigger.kill());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

export { gsap, ScrollTrigger };
