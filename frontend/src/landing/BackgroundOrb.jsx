// Decorative CSS-only sphere - no WebGL. A dark translucent object lit from
// one side only (rim light along ~1/4 of the silhouette); the rest of the
// edge dissolves into darkness rather than glowing uniformly.
//
// Purely presentational: the "hero" variant's motion (scroll parallax +
// pointer response + takeover darkening) is driven entirely by CSS custom
// properties written from useCinematicScroll, via the .lp-orb--hero rule in
// landing.css. Keeping this component free of its own transform/opacity
// logic avoids two systems fighting over the same element's transform.
export default function BackgroundOrb({ variant = "hero", className = "" }) {
  return (
    <div className={`lp-orb lp-orb--${variant} ${className}`} aria-hidden="true">
      <div className="lp-orb__glow" />
      <div className="lp-orb__body">
        <div className="lp-orb__rim" />
        <div className="lp-orb__drift" />
        <div className="lp-orb__highlight" />
      </div>
      <svg className="lp-orb__ring" viewBox="0 0 200 200" aria-hidden="true">
        <path d="M 14 112 A 86 32 0 1 1 186 96" />
      </svg>
    </div>
  );
}
