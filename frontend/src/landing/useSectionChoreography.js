import { useLayoutEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const CARD_SELECTORS = {
  capabilities: ".lp-capability",
  usecases: ".lp-usecase",
  why: ".lp-why__card",
};

export function useSectionChoreography(sectionRef, presetName) {
  useLayoutEffect(() => {
    const section = sectionRef.current;
    const cardSelector = CARD_SELECTORS[presetName];
    if (!section || !cardSelector) return undefined;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) return undefined;

    const context = gsap.context(() => {
      const heading = section.querySelector(".lp-section__heading");
      const cards = gsap.utils.toArray(cardSelector, section);

      gsap.set(cards, { autoAlpha: 0, y: 34, scale: 0.965 });

      const timeline = gsap.timeline({ paused: true, defaults: { ease: "power3.out" } });

      timeline
        .fromTo(
          heading,
          { autoAlpha: 0, y: 36 },
          { autoAlpha: 1, y: 0, duration: 0.58 },
        )
        .to(cards, {
          autoAlpha: 1,
          y: 0,
          scale: 1,
          stagger: 0.09,
          duration: 0.56,
          clearProps: "transform,filter,visibility,opacity",
        }, "-=0.25")
        .fromTo(
          cards,
          { "--holo-scan": "-25%" },
          { "--holo-scan": "125%", stagger: 0.08, duration: 0.62, ease: "power1.inOut" },
          "-=0.58",
        );

      const trigger = ScrollTrigger.create({
        trigger: section,
        start: "top 76%",
        once: true,
        onEnter: () => timeline.play(),
      });

      return () => {
        trigger.kill();
        timeline.kill();
      };
    }, section);

    return () => context.revert();
  }, [presetName, sectionRef]);
}
