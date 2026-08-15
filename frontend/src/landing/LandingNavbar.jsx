import { useEffect, useState } from "react";
import { Orbit, ArrowRight, Menu, X } from "lucide-react";
import MagneticButton from "./MagneticButton";

const NAV_ITEMS = [
  ["HOME", "#lp-top"],
  ["CAPABILITIES", "#lp-capabilities"],
  ["WALKTHROUGH", "#lp-showcase"],
  ["USE CASES", "#lp-use-cases"],
  ["PRICING", "#lp-pricing"],
  ["FAQ", "#lp-faq"],
  ["CONTACT", "#lp-contact"],
];

export default function LandingNavbar({ onEnter }) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    function handleScroll() {
      setScrolled(window.scrollY > 24);
    }
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <>
      <header className={`lp-nav ${scrolled ? "lp-nav--scrolled" : ""}`}>
        <a href="#lp-top" className="lp-nav__brand">
          <span className="lp-nav__mark">
            <Orbit size={16} />
          </span>
          AYNX
        </a>

        <nav className="lp-nav__links">
          {NAV_ITEMS.map(([label, href]) => (
            <a key={label} href={href}>
              {label}
            </a>
          ))}
        </nav>

        <div className="lp-nav__actions">
          <MagneticButton variant="primary" onClick={onEnter} className="lp-nav__cta">
            LAUNCH AI <ArrowRight size={14} />
          </MagneticButton>
          <button
            type="button"
            className="lp-nav__menu-btn"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label="Toggle navigation"
          >
            {menuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </header>

      {menuOpen && (
        <nav className="lp-nav__mobile">
          {NAV_ITEMS.map(([label, href]) => (
            <a key={label} href={href} onClick={() => setMenuOpen(false)}>
              {label}
              <ArrowRight size={14} />
            </a>
          ))}
          <button type="button" onClick={onEnter}>
            LAUNCH AI <ArrowRight size={14} />
          </button>
        </nav>
      )}
    </>
  );
}
