import { useEffect, useRef } from "react";
import { ArrowRight, Check, X } from "lucide-react";

export default function DetailModal({ item, category, onClose }) {
  const closeRef = useRef(null);

  useEffect(() => {
    if (!item) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    function handleKeyDown(event) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [item, onClose]);

  if (!item) return null;
  const ModalIcon = item.icon;

  return (
    <div
      className="lp-detail-modal"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="lp-detail-modal__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="lp-detail-title"
      >
        <div className="lp-detail-modal__scan" aria-hidden="true" />
        <header className="lp-detail-modal__header">
          <span className="lp-detail-modal__category">{category}</span>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close details">
            <X size={18} />
          </button>
        </header>

        <div className="lp-detail-modal__identity">
          <span><ModalIcon size={25} /></span>
          <div>
            <small>{item.kicker || "AYNX WORKFLOW"}</small>
            <h2 id="lp-detail-title">{item.title}</h2>
          </div>
        </div>

        <p className="lp-detail-modal__summary">{item.detail || item.copy}</p>

        <div className="lp-detail-modal__points">
          {(item.points || []).map((point) => (
            <div key={point}>
              <Check size={15} />
              <span>{point}</span>
            </div>
          ))}
        </div>

        {item.outcome && (
          <div className="lp-detail-modal__outcome">
            <small>WHAT THIS MEANS FOR YOU</small>
            <p>{item.outcome}</p>
          </div>
        )}

        <button className="lp-detail-modal__done" type="button" onClick={onClose}>
          Back to overview <ArrowRight size={15} />
        </button>
      </section>
    </div>
  );
}
