import { useState } from "react";
import { ArrowUpRight, Bug, Handshake, LifeBuoy, Mail, Paperclip, Send } from "lucide-react";

const CONTACT_EMAIL = "smc12940@gmail.com";
const DIRECT_GMAIL_URL = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(CONTACT_EMAIL)}`;

const CONTACT_REASONS = [
  "Product support",
  "Bug report",
  "Feature request",
  "Business inquiry",
  "Partnership",
  "Privacy question",
  "Other",
];

const CONTACT_PATHS = [
  {
    icon: LifeBuoy,
    title: "Product support",
    copy: "Get help with editing, rendering, voiceovers, or local setup.",
  },
  {
    icon: Bug,
    title: "Report a problem",
    copy: "Share unexpected behavior and the steps that caused it.",
  },
  {
    icon: Handshake,
    title: "Business & partnerships",
    copy: "Talk about collaboration, licensing, or commercial use.",
  },
];

export default function ContactSection() {
  const [attachmentName, setAttachmentName] = useState("");
  const [submitStatus, setSubmitStatus] = useState(null);

  function handleSubmit(event) {
    event.preventDefault();
    setSubmitStatus(null);
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") || "").trim();
    const email = String(form.get("email") || "").trim();
    const reason = String(form.get("reason") || "General inquiry");
    const message = String(form.get("message") || "").trim();
    const subject = `[AYNX] ${reason} — ${name}`;
    const body = [
      `Name: ${name}`,
      `Reply email: ${email}`,
      `Inquiry: ${reason}`,
      "",
      message,
      attachmentName ? `\nAttachment selected: ${attachmentName}\nPlease attach this file before sending.` : "",
    ].filter(Boolean).join("\n");

    const gmailUrl = new URL("https://mail.google.com/mail/");
    gmailUrl.searchParams.set("view", "cm");
    gmailUrl.searchParams.set("fs", "1");
    gmailUrl.searchParams.set("to", CONTACT_EMAIL);
    gmailUrl.searchParams.set("su", subject);
    gmailUrl.searchParams.set("body", body);

    const composeWindow = window.open("about:blank", "_blank");
    if (composeWindow) {
      composeWindow.opener = null;
      composeWindow.location.href = gmailUrl.toString();
      setSubmitStatus({
        type: "success",
        message: "Gmail opened in a new tab. Review the message and press Send there.",
      });
    } else {
      setSubmitStatus({
        type: "info",
        message: "Your browser blocked the new tab, so Gmail is opening here instead.",
      });
      window.location.assign(gmailUrl.toString());
    }
  }

  return (
    <section id="lp-contact" className="lp-section lp-contact">
      <div className="lp-contact__intro" data-reveal>
        <span className="lp-eyebrow">CONTACT AYNX</span>
        <h2>
          QUESTIONS, IDEAS,
          <br />
          <span className="lp-gradient-text">OR SOMETHING NOT WORKING?</span>
        </h2>
        <p>
          Whether you need help with an edit, want to suggest a feature, or are
          interested in working with AYNX, send a message.
        </p>

        <a className="lp-contact__email" href={DIRECT_GMAIL_URL} target="_blank" rel="noreferrer">
          <span><Mail size={18} /></span>
          <span>
            <small>DIRECT EMAIL</small>
            <strong>{CONTACT_EMAIL}</strong>
          </span>
          <ArrowUpRight size={17} />
        </a>

        <p className="lp-contact__response">Typical response time: 1–2 business days.</p>
      </div>

      <div className="lp-contact__panel" data-reveal-right>
        <div className="lp-contact__panel-head">
          <span>NEW MESSAGE</span>
          <i />
        </div>

        <form className="lp-contact__form" onSubmit={handleSubmit}>
          <div className="lp-contact__row">
            <label>
              <span>Your name</span>
              <input name="name" type="text" autoComplete="name" placeholder="How should we address you?" required />
            </label>
            <label>
              <span>Email address</span>
              <input name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
            </label>
          </div>

          <label>
            <span>How can we help?</span>
            <select name="reason" defaultValue="Product support">
              {CONTACT_REASONS.map((reason) => <option key={reason}>{reason}</option>)}
            </select>
          </label>

          <label>
            <span>Tell us more</span>
            <textarea name="message" rows="6" placeholder="Describe your question, idea, or the steps that caused the problem…" required />
          </label>

          <div className="lp-contact__form-actions">
            <label className="lp-contact__attachment">
              <Paperclip size={15} />
              <span>{attachmentName || "Choose screenshot"}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(event) => setAttachmentName(event.target.files?.[0]?.name || "")}
              />
            </label>
            <button type="submit">
              Open Gmail to send <Send size={15} />
            </button>
          </div>

          {attachmentName && (
            <p className="lp-contact__attachment-note">
              Gmail will open next. Attach “{attachmentName}” there before sending.
            </p>
          )}

          {submitStatus && (
            <p className={`lp-contact__status is-${submitStatus.type}`} role="status">
              {submitStatus.message}
            </p>
          )}

          <p className="lp-contact__privacy">
            Your information is only used to respond to your request. Do not send
            private footage, passwords, API keys, or other sensitive information.
          </p>
        </form>
      </div>

      <div className="lp-contact__paths" data-reveal>
        {CONTACT_PATHS.map(({ icon: PathIcon, title, copy }) => (
          <article key={title}>
            <PathIcon size={19} />
            <h3>{title}</h3>
            <p>{copy}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

