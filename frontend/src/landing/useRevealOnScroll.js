import { useLayoutEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export function useRevealOnScroll(containerRef, deps = []) {
  useLayoutEffect(() => {
    const root = containerRef.current;
    if (!root) return undefined;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let context;
    let refreshFrame = 0;

    function install() {
      context?.revert();
      window.cancelAnimationFrame(refreshFrame);
      context = gsap.context(() => {
        const targets = gsap.utils.toArray(
          "[data-reveal], [data-reveal-left], [data-reveal-right]",
          root,
        );

        if (motionQuery.matches) {
          gsap.set(targets, { clearProps: "opacity,visibility,transform" });
          return;
        }

        targets.forEach((element) => {
          const delayMs = Number.parseFloat(element.dataset.revealDelay || "0");
          const delay = Number.isFinite(delayMs)
            ? Math.min(Math.max(delayMs, 0), 600) / 1000
            : 0;
          const fromX = element.hasAttribute("data-reveal-left")
            ? -40
            : element.hasAttribute("data-reveal-right")
              ? 40
              : 0;

          gsap.fromTo(
            element,
            {
              autoAlpha: 0,
              y: fromX ? 0 : 30,
              x: fromX,
            },
            {
              autoAlpha: 1,
              y: 0,
              x: 0,
              duration: 0.85,
              delay,
              ease: "power3.out",
              clearProps: "opacity,visibility,transform",
              scrollTrigger: {
                trigger: element,
                start: "top 88%",
                toggleActions: "play none none none",
                once: true,
              },
            },
          );
        });
      }, root);
      refreshFrame = window.requestAnimationFrame(() => ScrollTrigger.refresh());
    }

    install();
    motionQuery.addEventListener("change", install);

    return () => {
      window.cancelAnimationFrame(refreshFrame);
      motionQuery.removeEventListener("change", install);
      context?.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
