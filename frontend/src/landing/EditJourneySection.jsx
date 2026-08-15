import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const CLIPS = ["RAW 01", "VOICE", "RAW 02", "B-ROLL"];

export default function EditJourneySection() {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return undefined;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      section.dataset.phase = "3";
      return undefined;
    }

    const context = gsap.context(() => {
      const clips = gsap.utils.toArray(".lp-journey__clip", stage);
      const timelineClips = gsap.utils.toArray(".lp-journey__timeline-clip", stage);
      const copy = gsap.utils.toArray(".lp-journey__copy", stage);
      const source = stage.querySelector(".lp-journey__source");
      const timelineTrack = stage.querySelector(".lp-journey__timeline-track");
      const scan = stage.querySelector(".lp-journey__scan");
      const output = stage.querySelector(".lp-journey__output");
      const playhead = stage.querySelector(".lp-journey__playhead");
      const rail = stage.querySelector(".lp-journey__rail span");

      gsap.set(copy.slice(1), { autoAlpha: 0, y: 28 });
      gsap.set(timelineClips, { scaleX: 0, transformOrigin: "left center" });
      gsap.set(output, { autoAlpha: 0, scale: 0.82, rotateY: -12 });
      gsap.set(rail, { scaleX: 0, transformOrigin: "left center" });

      const motion = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: () => `+=${Math.max(window.innerHeight * 2, section.offsetHeight - stage.offsetHeight)}`,
          scrub: 0.75,
          invalidateOnRefresh: true,
        },
      });

      motion
        .to(clips, {
          x: (index) => `${42 - index * 28}vw`,
          y: (index) => 115 + (index % 2) * 68,
          z: (index) => 110 - index * 28,
          rotateX: -7,
          rotateY: (index) => -9 + index * 5,
          stagger: 0.035,
          duration: 1,
        })
        .to(scan, { x: () => source.clientWidth * 1.2, duration: 0.7 }, 0.2)
        .to(copy[0], { autoAlpha: 0, y: -28, duration: 0.18 }, 0.72)
        .to(copy[1], { autoAlpha: 1, y: 0, duration: 0.2 }, 0.78)
        .to(clips, {
          x: (index) => `${index * 15 - 23}vw`,
          y: 218,
          z: 0,
          rotateX: 0,
          rotateY: 0,
          scale: 0.78,
          duration: 0.9,
        }, 1.05)
        .to(timelineClips, { scaleX: 1, stagger: 0.07, duration: 0.5 }, 1.28)
        .to(playhead, { x: () => timelineTrack.clientWidth * 0.82, duration: 0.8 }, 1.42)
        .to(copy[1], { autoAlpha: 0, y: -28, duration: 0.18 }, 1.78)
        .to(copy[2], { autoAlpha: 1, y: 0, duration: 0.2 }, 1.84)
        .to(".lp-journey__assembly", { scale: 0.72, y: -38, autoAlpha: 0.18, duration: 0.65 }, 1.9)
        .to(output, { autoAlpha: 1, scale: 1, rotateY: 0, duration: 0.72 }, 1.98)
        .to(".lp-journey__output-line", { scaleX: 1, stagger: 0.06, duration: 0.35 }, 2.2)
        .to(rail, { scaleX: 1, duration: 2.55 }, 0);
    }, section);

    const refreshFrame = window.requestAnimationFrame(() => ScrollTrigger.refresh());

    return () => {
      window.cancelAnimationFrame(refreshFrame);
      context.revert();
    };
  }, []);

  return (
    <section id="lp-journey" className="lp-journey" ref={sectionRef} aria-label="How AYNX builds an edit">
      <div className="lp-journey__sticky" ref={stageRef}>
        <div className="lp-journey__topline">
          <span>THE EDIT, VISUALIZED</span>
          <span>01 — 03</span>
        </div>

        <div className="lp-journey__copies" aria-live="off">
          <div className="lp-journey__copy">
            <small>01 / INGEST</small>
            <h2>Bring the raw material.</h2>
            <p>Footage, voice, and visual references enter one creative workspace.</p>
          </div>
          <div className="lp-journey__copy">
            <small>02 / INTELLIGENCE</small>
            <h2>Direction becomes structure.</h2>
            <p>AYNX reads the rhythm, removes dead space, and builds a deliberate timeline.</p>
          </div>
          <div className="lp-journey__copy">
            <small>03 / FINAL CUT</small>
            <h2>Ready to hold attention.</h2>
            <p>A polished edit with captions, movement, timing, and format already resolved.</p>
          </div>
        </div>

        <div className="lp-journey__scene" aria-hidden="true">
          <div className="lp-journey__depth-grid" />
          <div className="lp-journey__assembly">
            <div className="lp-journey__source">
              {CLIPS.map((clip, index) => (
                <div className={`lp-journey__clip lp-journey__clip--${index + 1}`} key={clip}>
                  <span>{clip}</span>
                  <i />
                </div>
              ))}
              <div className="lp-journey__scan" />
            </div>

            <div className="lp-journey__engine">
              <span className="lp-journey__engine-ring" />
              <strong>AYNX</strong>
              <small>EDIT ENGINE</small>
            </div>

            <div className="lp-journey__timeline">
              <div className="lp-journey__timeline-head">
                <span>00:00</span><span>00:15</span><span>00:30</span>
              </div>
              <div className="lp-journey__timeline-track">
                {CLIPS.map((clip, index) => (
                  <i className={`lp-journey__timeline-clip is-${index + 1}`} key={clip} />
                ))}
                <b className="lp-journey__playhead" />
              </div>
              <div className="lp-journey__waveform" />
            </div>
          </div>

          <div className="lp-journey__output">
            <div className="lp-journey__output-bar"><span>FINAL / 9:16</span><span>00:30</span></div>
            <div className="lp-journey__output-screen">
              <div className="lp-journey__output-horizon" />
              <strong>MAKE<br />EVERY FRAME<br /><em>COUNT.</em></strong>
              <span className="lp-journey__output-line" />
              <span className="lp-journey__output-line" />
              <span className="lp-journey__output-line" />
            </div>
          </div>
        </div>

        <div className="lp-journey__rail"><span /></div>
      </div>
    </section>
  );
}
