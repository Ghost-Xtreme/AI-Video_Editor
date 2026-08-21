import { useLayoutEffect, useRef } from "react";

const CLIPS = ["RAW 01", "VOICE", "RAW 02", "B-ROLL"];

export default function EditJourneySection() {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return undefined;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finePointer = window.matchMedia("(any-hover: hover) and (any-pointer: fine)");
    const source = stage.querySelector(".lp-journey__source");
    const geometry = { top: 0, span: 1 };
    const state = { progress: 0, target: 0, pointerX: 0, pointerY: 0, x: 0, y: 0 };
    let rafId = 0;
    let resizeTimer = 0;
    let lastTime = 0;
    let active = true;

    const clamp = (value) => Math.max(0, Math.min(1, value));
    const ease = (value) => {
      const t = clamp(value);
      return t * t * (3 - 2 * t);
    };
    const windowed = (value, start, end) => ease((value - start) / (end - start));
    const approach = (current, target, halfLife, dt) => target + (current - target) * 2 ** (-dt / halfLife);

    function measure() {
      const rect = section.getBoundingClientRect();
      geometry.top = rect.top + window.scrollY;
      geometry.span = Math.max(1, section.offsetHeight - window.innerHeight);
    }

    function read() {
      state.target = clamp(((window.scrollY || 0) - geometry.top) / geometry.span);
    }

    function paint() {
      const p = state.progress;
      const assemble = windowed(p, 0.03, 0.27);
      const intelligence = windowed(p, 0.26, 0.56);
      const timeline = windowed(p, 0.48, 0.76);
      const finalCut = windowed(p, 0.72, 0.94);
      const pointerDepth = finePointer.matches && !reducedMotion.matches ? 1 - intelligence * 0.8 : 0;
      const sourceWidth = source?.clientWidth || Math.min(500, window.innerWidth * 0.38);
      const sourceHeight = source?.clientHeight || 330;
      const firstCopyExit = windowed(p, 0.22, 0.34);
      const secondCopyEnter = windowed(p, 0.24, 0.36);
      const secondCopyExit = windowed(p, 0.64, 0.76);
      const thirdCopyEnter = windowed(p, 0.68, 0.8);
      const firstCopyOpacity = 1 - firstCopyExit;
      const secondCopyOpacity = secondCopyEnter * (1 - secondCopyExit);
      const timelineOpacity = clamp(timeline * (1 - finalCut * 0.84));
      const scanOpacity = clamp(intelligence * (1 - windowed(p, 0.44, 0.58)));
      const cardTargets = [
        [sourceWidth * 0.07, sourceHeight * 0.08, 70, -7],
        [-sourceWidth * 0.07, sourceHeight * 0.06, 18, 7],
        [sourceWidth * 0.06, -sourceHeight * 0.08, 38, -4],
        [-sourceWidth * 0.06, -sourceHeight * 0.07, 86, 6],
      ];

      stage.style.setProperty("--journey-progress", p.toFixed(3));
      stage.style.setProperty("--journey-copy-one-opacity", firstCopyOpacity.toFixed(3));
      stage.style.setProperty("--journey-copy-one-y", `${(-firstCopyExit * 28).toFixed(2)}px`);
      stage.style.setProperty("--journey-copy-two-opacity", secondCopyOpacity.toFixed(3));
      stage.style.setProperty("--journey-copy-two-y", `${((1 - secondCopyEnter) * 28 - secondCopyExit * 28).toFixed(2)}px`);
      stage.style.setProperty("--journey-copy-three-opacity", thirdCopyEnter.toFixed(3));
      stage.style.setProperty("--journey-copy-three-y", `${((1 - thirdCopyEnter) * 28).toFixed(2)}px`);
      stage.style.setProperty("--journey-assembly-scale", (1 - finalCut * 0.28).toFixed(3));
      stage.style.setProperty("--journey-assembly-opacity", (1 - finalCut).toFixed(3));
      cardTargets.forEach(([x, y, z, rotate], index) => {
        const card = index + 1;
        stage.style.setProperty(`--journey-card-${card}-x`, `${(x * assemble).toFixed(2)}px`);
        stage.style.setProperty(`--journey-card-${card}-y`, `${(y * assemble).toFixed(2)}px`);
        stage.style.setProperty(`--journey-card-${card}-z`, `${(z * (1 - assemble)).toFixed(2)}px`);
        stage.style.setProperty(`--journey-card-${card}-rotate`, `${(rotate * (1 - assemble)).toFixed(2)}deg`);
      });
      stage.style.setProperty("--journey-scan-x", `${(intelligence * sourceWidth * 1.18).toFixed(2)}px`);
      stage.style.setProperty("--journey-scan-opacity", scanOpacity.toFixed(3));
      stage.style.setProperty("--journey-engine-opacity", clamp(intelligence * (1 - windowed(p, 0.52, 0.7))).toFixed(3));
      stage.style.setProperty("--journey-engine-scale", (0.76 + intelligence * 0.24).toFixed(3));
      stage.style.setProperty("--journey-timeline-opacity", timelineOpacity.toFixed(3));
      stage.style.setProperty("--journey-timeline-scale", timeline.toFixed(3));
      stage.style.setProperty("--journey-playhead-left", `${(9 + timeline * 73).toFixed(2)}%`);
      stage.style.setProperty("--journey-output-opacity", finalCut.toFixed(3));
      stage.style.setProperty("--journey-output-scale", (0.82 + finalCut * 0.18).toFixed(3));
      stage.style.setProperty("--journey-output-rotate", `${((1 - finalCut) * -12).toFixed(2)}deg`);
      stage.style.setProperty("--journey-pointer-x", `${(state.x * 10 * pointerDepth).toFixed(2)}px`);
      stage.style.setProperty("--journey-pointer-y", `${(state.y * -7 * pointerDepth).toFixed(2)}px`);
    }

    function frame(now) {
      rafId = 0;
      const dt = lastTime ? Math.min(48, now - lastTime) : 16.7;
      lastTime = now;
      state.progress = reducedMotion.matches ? 1 : approach(state.progress, state.target, 120, dt);
      state.x = approach(state.x, state.pointerX, 150, dt);
      state.y = approach(state.y, state.pointerY, 150, dt);
      paint();
      const scrollMoving = !reducedMotion.matches && Math.abs(state.target - state.progress) > 0.0005;
      const pointerMoving = !reducedMotion.matches
        && (Math.abs(state.pointerX - state.x) > 0.0005 || Math.abs(state.pointerY - state.y) > 0.0005);
      if (scrollMoving || pointerMoving) {
        rafId = window.requestAnimationFrame(frame);
      } else {
        lastTime = 0;
      }
    }

    function schedule() {
      if (!rafId) rafId = window.requestAnimationFrame(frame);
    }

    function onScroll() {
      if (reducedMotion.matches) return;
      read();
      schedule();
    }
    function onPointerMove(event) {
      if (!finePointer.matches || reducedMotion.matches) return;
      const bounds = stage.getBoundingClientRect();
      state.pointerX = clamp(((event.clientX - bounds.left) / bounds.width)) * 2 - 1;
      state.pointerY = clamp(((event.clientY - bounds.top) / bounds.height)) * 2 - 1;
      schedule();
    }
    function onPointerLeave() {
      state.pointerX = 0;
      state.pointerY = 0;
      schedule();
    }
    function onResize() {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => { measure(); read(); schedule(); }, 120);
    }
    function onMotionPreferenceChange() {
      measure();
      read();
      state.pointerX = 0;
      state.pointerY = 0;
      state.x = 0;
      state.y = 0;
      state.progress = reducedMotion.matches ? 1 : state.target;
      paint();
      schedule();
    }
    function onPointerPreferenceChange() {
      if (!finePointer.matches) {
        state.pointerX = 0;
        state.pointerY = 0;
      }
      schedule();
    }
    function onWindowLoad() {
      measure();
      read();
      schedule();
    }

    measure();
    read();
    state.progress = reducedMotion.matches ? 1 : state.target;
    paint();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("load", onWindowLoad, { once: true });
    stage.addEventListener("pointermove", onPointerMove, { passive: true });
    stage.addEventListener("pointerleave", onPointerLeave, { passive: true });
    reducedMotion.addEventListener("change", onMotionPreferenceChange);
    finePointer.addEventListener("change", onPointerPreferenceChange);
    schedule();

    document.fonts?.ready.then(() => {
      if (!active) return;
      measure();
      read();
      schedule();
    }).catch(() => {});

    return () => {
      active = false;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(resizeTimer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("load", onWindowLoad);
      stage.removeEventListener("pointermove", onPointerMove);
      stage.removeEventListener("pointerleave", onPointerLeave);
      reducedMotion.removeEventListener("change", onMotionPreferenceChange);
      finePointer.removeEventListener("change", onPointerPreferenceChange);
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
