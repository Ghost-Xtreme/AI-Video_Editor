import { Upload, Sparkles, Download } from "lucide-react";

function UploadMock() {
  return (
    <div className="lp-mock lp-mock--upload">
      <Upload size={18} />
      <span className="lp-mock__filename">source-clip.mp4</span>
      <div className="lp-mock__bar">
        <i style={{ width: "72%" }} />
      </div>
    </div>
  );
}

function CustomizeMock() {
  return (
    <div className="lp-mock lp-mock--customize">
      <div className="lp-mock__track lp-mock__track--video" />
      <div className="lp-mock__track lp-mock__track--captions" />
      <div className="lp-mock__track lp-mock__track--motion" />
      <div className="lp-mock__bubble">
        <Sparkles size={11} /> "Big yellow captions, faster cuts"
      </div>
    </div>
  );
}

function RenderMock() {
  return (
    <div className="lp-mock lp-mock--render">
      <div className="lp-mock__ring">
        <span>76%</span>
      </div>
      <small>Encoding with FFmpeg…</small>
    </div>
  );
}

function ResultMock() {
  return (
    <div className="lp-mock lp-mock--result">
      <div className="lp-mock__frame">
        <span className="lp-mock__caption">WATCH THIS</span>
      </div>
      <div className="lp-mock__download">
        <Download size={12} /> aynx-export.mp4
      </div>
    </div>
  );
}

const STEPS = [
  { title: "UPLOAD", copy: "Drop in your source video and, if you have one, a voiceover track.", mock: UploadMock },
  { title: "CUSTOMIZE", copy: "Pick a preset or tell the AI assistant what to change, in plain English.", mock: CustomizeMock },
  { title: "RENDER", copy: "FFmpeg encodes locally on your machine - nothing streams to a third-party server.", mock: RenderMock },
  { title: "EXPORT", copy: "Get a captioned, paced, ready-to-post video - short or long form.", mock: ResultMock },
];

export default function ShowcaseSection() {
  return (
    <section id="lp-showcase" className="lp-section lp-showcase">
      <div className="lp-section__heading" data-reveal>
        <span className="lp-eyebrow">PRODUCT WALKTHROUGH</span>
        <h2>
          FROM RAW FOOTAGE
          <br />
          <span className="lp-gradient-text">TO FINISHED VIDEO.</span>
        </h2>
      </div>

      <div className="lp-showcase__grid">
        {STEPS.map((step, index) => (
          <div
            className="lp-showcase__step"
            key={step.title}
            data-reveal
            style={{ transitionDelay: `${index * 80}ms` }}
          >
            <div className="lp-showcase__panel">
              <step.mock />
            </div>
            <span className="lp-showcase__num">0{index + 1}</span>
            <strong>{step.title}</strong>
            <p>{step.copy}</p>
            {index < STEPS.length - 1 && <span className="lp-showcase__beam" />}
          </div>
        ))}
      </div>
    </section>
  );
}
