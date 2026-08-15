import { ArrowRight, Orbit } from "lucide-react";
import MagneticButton from "./MagneticButton";
import BackgroundOrb from "./BackgroundOrb";

export default function LandingFooter({ onEnter }) {
  return (
    <footer id="lp-footer" className="lp-footer">
      <div className="lp-footer__glow-line" />
      <BackgroundOrb variant="ambient" />

      <div className="lp-footer__top" data-reveal>
        <h2>
          THE FUTURE
          <br />
          <span className="lp-gradient-text">IS ALREADY THINKING.</span>
        </h2>
        <MagneticButton variant="primary" onClick={onEnter}>
          ENTER AI <ArrowRight size={16} />
        </MagneticButton>
      </div>

      <div className="lp-footer__bottom" data-reveal>
        <a href="#lp-top" className="lp-footer__brand">
          <span className="lp-nav__mark">
            <Orbit size={16} />
          </span>
          AYNX
        </a>

        <nav className="lp-footer__links">
          <a href="#lp-capabilities">Capabilities</a>
          <a href="#lp-showcase">Product</a>
          <a href="#lp-voice">Voice</a>
          <a href="#lp-chat">Assistant</a>
          <a href="#lp-contact">Contact</a>
        </nav>

        <div className="lp-footer__meta">
          <div>
            <small>SYSTEM STATUS</small>
            <strong>ONLINE</strong>
          </div>
          <div>
            <small>CORE VERSION</small>
            <strong>V3.1</strong>
          </div>
          <div>
            <small>DEPLOYMENT</small>
            <strong>LOCAL DEVICE</strong>
          </div>
          <div>
            <small>CONTACT</small>
            <a href="mailto:smc12940@gmail.com">EMAIL AYNX</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
