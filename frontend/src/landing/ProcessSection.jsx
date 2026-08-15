const STAGES = [
  { num: "01", title: "INPUT", copy: "Your request enters the system" },
  { num: "02", title: "UNDERSTAND", copy: "The AI identifies meaning and intent" },
  { num: "03", title: "REASON", copy: "Information is processed intelligently" },
  { num: "04", title: "RESPOND", copy: "A useful answer is generated" },
];

export default function ProcessSection() {
  return (
    <section className="lp-section lp-process">
      <div className="lp-section__heading" data-reveal>
        <span className="lp-eyebrow">THE NEW WORKFLOW</span>
        <h2>
          FROM QUESTION
          <br />
          <span className="lp-gradient-text">TO INTELLIGENCE.</span>
        </h2>
      </div>

      <div className="lp-process__grid" data-reveal>
        {STAGES.map((stage, index) => (
          <div className="lp-process__step" key={stage.num}>
            <span className="lp-process__num">{stage.num}</span>
            <span className="lp-process__node">
              <i />
            </span>
            <strong>{stage.title}</strong>
            <p>{stage.copy}</p>
            {index < STAGES.length - 1 && <span className="lp-process__beam" />}
          </div>
        ))}
      </div>
    </section>
  );
}
