import { useEffect, useRef, useState } from "react";
import { Mic, Paperclip, Camera, Send, Sparkles, X, TriangleAlert } from "lucide-react";
import MagneticButton from "./MagneticButton";
import { getAssistantStatus, sendAssistantMessage } from "../services/assistantApi";
import { validateVideoFile } from "../utils/fileValidation";

const SUGGESTIONS = ["Map my next big idea", "Summarize this for me", "Help me think through it"];

function createMessageId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `msg-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function getSpeechRecognition() {
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

export default function ChatShowcaseSection({ onEnter }) {
  const [messages, setMessages] = useState([
    { id: "intro", role: "assistant", text: "Core online. I'm ready when you are. What are we building today?" },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [configured, setConfigured] = useState(null);
  const [attachedFile, setAttachedFile] = useState(null);
  const [listening, setListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);

  const listRef = useRef(null);
  const abortRef = useRef(null);
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const recognitionRef = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    getAssistantStatus(controller.signal)
      .then((status) => setConfigured(status.configured))
      .catch(() => setConfigured(false));
    return () => controller.abort();
  }, []);

  useEffect(() => {
    setSpeechSupported(Boolean(getSpeechRecognition()));
  }, []);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, sending]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      recognitionRef.current?.stop();
    };
  }, []);

  function handleFileSelected(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const result = validateVideoFile(file);
    if (!result.valid) {
      setError(result.error);
      return;
    }
    setError("");
    setAttachedFile(file);
  }

  function toggleListening() {
    const SpeechRecognition = getSpeechRecognition();
    if (!SpeechRecognition) return;

    if (listening) {
      recognitionRef.current?.stop();
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript;
      if (transcript) setInput((value) => (value ? `${value} ${transcript}` : transcript));
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);

    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
  }

  async function send(text = input) {
    const trimmed = text.trim();
    if ((!trimmed && !attachedFile) || sending || configured === false) return;

    const history = messages.map(({ role, text: messageText }) => ({ role, text: messageText }));
    const displayText = trimmed || `Sent a clip: ${attachedFile?.name}`;

    setMessages((items) => [...items, { id: createMessageId(), role: "user", text: displayText }]);
    setInput("");
    setSending(true);
    setError("");

    abortRef.current?.abort();
    abortRef.current = new AbortController();

    const fileToSend = attachedFile;
    setAttachedFile(null);

    try {
      const result = await sendAssistantMessage({
        message: trimmed || "Take a look at this clip and share your first impression.",
        history,
        video: fileToSend,
        signal: abortRef.current.signal,
      });

      setMessages((items) => [
        ...items,
        { id: createMessageId(), role: "assistant", text: result.reply },
      ]);
    } catch (requestError) {
      if (requestError?.name === "AbortError") return;
      setError(requestError.message || "The assistant could not reply.");
    } finally {
      setSending(false);
    }
  }

  const disabled = configured === false;

  return (
    <section id="lp-chat" className="lp-section lp-chat">
      <div className="lp-chat__intro" data-reveal>
        <span className="lp-eyebrow">
          <Sparkles size={12} /> LIVE ASSISTANT
        </span>
        <h2>
          ENTER THE
          <br />
          <span className="lp-gradient-text">INTELLIGENCE.</span>
        </h2>
        <p>
          This is the same assistant that lives inside the editor. Talk to it, attach a clip for it
          to look at, or use your voice — then jump into the real workspace when you're ready.
        </p>
        <MagneticButton variant="secondary" onClick={onEnter}>
          Open the full editor
        </MagneticButton>
      </div>

      <div className="lp-chat__console" data-reveal-right>
        <div className="lp-chat__bar">
          <div className="lp-chat__identity">
            <span className="lp-chat__avatar">
              <Sparkles size={15} />
            </span>
            <span>
              <b>AI CORE</b>
              <small>
                {configured === false ? "NOT CONFIGURED" : configured === null ? "CONNECTING…" : "ONLINE"}
              </small>
            </span>
          </div>
          <div className="lp-chat__indicators">
            <span>VOICE</span>
            <span>VISION</span>
            <span>MEMORY</span>
            <span>TOOLS</span>
          </div>
        </div>

        <div className="lp-chat__scan" />

        {disabled && (
          <div className="lp-chat__notice">
            <TriangleAlert size={16} />
            <p>
              The AI assistant isn't configured on this backend yet. Set <code>GEMINI_API_KEY</code>{" "}
              and restart it to bring this online.
            </p>
          </div>
        )}

        <div className="lp-chat__messages" ref={listRef}>
          {messages.map((message) => (
            <div className={`lp-chat__row ${message.role === "user" ? "is-user" : ""}`} key={message.id}>
              <div className="lp-chat__bubble">{message.text}</div>
            </div>
          ))}
          {sending && (
            <div className="lp-chat__row">
              <div className="lp-chat__bubble lp-chat__bubble--typing">
                <i />
                <i />
                <i />
              </div>
            </div>
          )}
        </div>

        {error && <p className="lp-chat__error">{error}</p>}

        <div className="lp-chat__composer">
          {attachedFile && (
            <div className="lp-chat__attachment">
              <span>{attachedFile.name}</span>
              <button type="button" onClick={() => setAttachedFile(null)} aria-label="Remove attachment">
                <X size={13} />
              </button>
            </div>
          )}

          <div className="lp-chat__suggestions">
            {SUGGESTIONS.map((item) => (
              <button type="button" key={item} onClick={() => send(item)} disabled={disabled}>
                {item}
              </button>
            ))}
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              send();
            }}
          >
            <button
              type="button"
              aria-label="Voice input"
              className={listening ? "is-recording" : ""}
              disabled={disabled || !speechSupported}
              title={speechSupported ? "Speak your message" : "Voice input isn't supported in this browser"}
              onClick={toggleListening}
            >
              <Mic size={16} />
            </button>
            <button
              type="button"
              aria-label="Attach a video clip"
              disabled={disabled}
              onClick={() => fileInputRef.current?.click()}
            >
              <Paperclip size={16} />
            </button>
            <button
              type="button"
              aria-label="Capture with camera"
              disabled={disabled}
              onClick={() => cameraInputRef.current?.click()}
            >
              <Camera size={16} />
            </button>
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder={disabled ? "Assistant unavailable" : "Ask intelligence anything..."}
              disabled={disabled}
              maxLength={1000}
            />
            <button
              type="submit"
              className="lp-chat__send"
              aria-label="Send"
              disabled={disabled || sending || (!input.trim() && !attachedFile)}
            >
              <Send size={15} />
            </button>
          </form>

          <input
            ref={fileInputRef}
            type="file"
            accept="video/*"
            className="lp-visually-hidden"
            onChange={handleFileSelected}
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="video/*"
            capture="environment"
            className="lp-visually-hidden"
            onChange={handleFileSelected}
          />
        </div>
      </div>
    </section>
  );
}
