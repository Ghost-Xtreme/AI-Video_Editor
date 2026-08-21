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

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let context;

    function install() {
      context?.revert();
      context = undefined;

      if (motionQuery.matches) {
        gsap.set(section.querySelectorAll(cardSelector), {
          clearProps: "opacity,visibility,transform,filter,willChange",
        });
        gsap.set(section.querySelector(".lp-section__heading"), {
          clearProps: "opacity,visibility,transform",
        });
        return;
      }

      context = gsap.context(() => {
        const heading = section.querySelector(".lp-section__heading");
        const cards = gsap.utils.toArray(cardSelector, section);

        gsap.set(cards, {
          autoAlpha: 0,
          y: 34,
          scale: 0.965,
          willChange: "transform,opacity,filter",
        });

        const timeline = gsap.timeline({
          paused: true,
          defaults: { ease: "power3.out" },
        });

        timeline
          .fromTo(
            heading,
            { autoAlpha: 0, y: 36 },
            { autoAlpha: 1, y: 0, duration: 0.58 },
          )
          .to(
            cards,
            {
              autoAlpha: 1,
              y: 0,
              scale: 1,
              stagger: 0.09,
              duration: 0.56,
              clearProps: "transform,filter,visibility,opacity,willChange",
            },
            "-=0.25",
          )
          .fromTo(
            cards,
            { "--holo-scan": "-25%" },
            {
              "--holo-scan": "125%",
              stagger: 0.08,
              duration: 0.62,
              ease: "power1.inOut",
            },
            "-=0.58",
          );

        ScrollTrigger.create({
          trigger: section,
          start: "top 76%",
          once: true,
          onEnter: () => timeline.play(),
        });
      }, section);
    }

    install();
    motionQuery.addEventListener("change", install);

    return () => {
      motionQuery.removeEventListener("change", install);
      context?.revert();
    };
  }, [presetName, sectionRef]);
}
