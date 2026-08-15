import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "./landing.css";
import LoadingSequence from "./LoadingSequence";
import LandingNavbar from "./LandingNavbar";
import HeroSection from "./HeroSection";
import CapabilitiesSection from "./CapabilitiesSection";
import ChatShowcaseSection from "./ChatShowcaseSection";
import VoiceSection from "./VoiceSection";
import MetricsSection from "./MetricsSection";
import ProcessSection from "./ProcessSection";
import UseCasesSection from "./UseCasesSection";
import ShowcaseSection from "./ShowcaseSection";
import WhyAynxSection from "./WhyAynxSection";
import PricingSection from "./PricingSection";
import FAQSection from "./FAQSection";
import LandingFooter from "./LandingFooter";
import SectionDivider from "./SectionDivider";
import EditJourneySection from "./EditJourneySection";
import ContactSection from "./ContactSection";
import { useRevealOnScroll } from "./useRevealOnScroll";

gsap.registerPlugin(ScrollTrigger);

const LOADER_SESSION_KEY = "aynx-landing-loaded-v2";

export default function LandingPage({ onEnter }) {
  const [loading, setLoading] = useState(() => sessionStorage.getItem(LOADER_SESSION_KEY) !== "1");
  const containerRef = useRef(null);
  const heroWrapRef = useRef(null);

  useRevealOnScroll(containerRef, [loading]);

  useEffect(() => {
    document.body.classList.add("lp-body");
    return () => document.body.classList.remove("lp-body");
  }, []);

  useEffect(() => {
    if (loading) return undefined;
    const heroWrap = heroWrapRef.current;
    if (!heroWrap || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;

    const trigger = ScrollTrigger.create({
      trigger: heroWrap,
      start: "top top",
      end: "bottom top",
      scrub: 0.6,
      onUpdate: (self) => {
        const p = self.progress;
        heroWrap.style.setProperty("--lp-hero-scale", (1 - p * 0.12).toFixed(3));
        heroWrap.style.setProperty("--lp-hero-fade", (1 - p).toFixed(3));
        heroWrap.style.setProperty("--lp-hero-shift", `${p * -60}px`);
      },
    });

    return () => {
      trigger.kill();
      heroWrap.style.removeProperty("--lp-hero-scale");
      heroWrap.style.removeProperty("--lp-hero-fade");
      heroWrap.style.removeProperty("--lp-hero-shift");
    };
  }, [loading]);

  useEffect(() => {
    if (loading) return undefined;

    let active = true;
    const refresh = () => {
      if (active) ScrollTrigger.refresh();
    };
    const refreshFrame = window.requestAnimationFrame(() => {
      refresh();

      const hashTarget = window.location.hash
        ? document.getElementById(window.location.hash.slice(1))
        : null;
      if (hashTarget) {
        hashTarget.scrollIntoView({ block: "start", behavior: "instant" });
        ScrollTrigger.update();
      }
    });

    document.fonts?.ready.then(refresh).catch(() => {});
    window.addEventListener("load", refresh, { once: true });

    return () => {
      active = false;
      window.cancelAnimationFrame(refreshFrame);
      window.removeEventListener("load", refresh);
    };
  }, [loading]);

  const handleLoaderDone = useCallback(() => {
    sessionStorage.setItem(LOADER_SESSION_KEY, "1");
    setLoading(false);
  }, []);

  function scrollToVoice() {
    document.getElementById("lp-voice")?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <div className="lp-root" ref={containerRef}>
      {loading && <LoadingSequence onDone={handleLoaderDone} />}

      {!loading && (
        <div className="lp-content">
          <div className="lp-noise" aria-hidden="true" />
          <LandingNavbar onEnter={onEnter} />

          <div className="lp-hero-wrap" ref={heroWrapRef}>
            <HeroSection onEnter={onEnter} onExperienceVoice={scrollToVoice} />
          </div>

          <EditJourneySection />

          <SectionDivider />
          <CapabilitiesSection />

          <SectionDivider />
          <ShowcaseSection />

          <SectionDivider />
          <ChatShowcaseSection onEnter={onEnter} />

          <SectionDivider />
          <VoiceSection />

          <SectionDivider />
          <UseCasesSection />

          <SectionDivider />
          <MetricsSection />

          <SectionDivider />
          <ProcessSection />

          <SectionDivider />
          <WhyAynxSection />

          <SectionDivider />
          <PricingSection onEnter={onEnter} />

          <SectionDivider />
          <FAQSection />

          <SectionDivider />
          <ContactSection />

          <LandingFooter onEnter={onEnter} />
        </div>
      )}
    </div>
  );
}
