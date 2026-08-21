import { useEffect, useRef, useState } from "react";
import { useEditor } from "../../state/EditorContext";
import { checkKokoroHealth, synthesizeSpeech } from "../../services/kokoroApi";
import { KOKORO_VOICES, EMOTION_TAGS, PAUSE_TAGS } from "../../config/voiceConfig";
import { buildHighlightHtml, stripTagsForSpeech } from "../../utils/scriptTags";
import Button from "../common/Button";
import Icon from "../common/Icon";

const EXAMPLE_PROMPTS = ["YouTube video", "Advertising", "E-Learning", "Animation"];
const PREVIEW_FALLBACK_TEXT = "Hi there, this is a preview of my voice.";

function getPreviewText(script) {
  const cleaned = stripTagsForSpeech(script);
  if (!cleaned) return PREVIEW_FALLBACK_TEXT;
  const sentenceMatch = cleaned.match(/^.{1,140}?[.!?](\s|$)/);
  return (sentenceMatch ? sentenceMatch[0] : cleaned.slice(0, 140)).trim();
}

export default function VoiceoverStudio() {
  const { actions } = useEditor();
  const [kokoroOnline, setKokoroOnline] = useState(null);
  const [voice, setVoice] = useState(KOKORO_VOICES[0].id);
  const [speed, setSpeed] = useState(1.0);
  const [script, setScript] = useState("");
  const [tagMenuOpen, setTagMenuOpen] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [resultBlob, setResultBlob] = useState(null);
  const [resultUrl, setResultUrl] = useState("");

  const previewAudioRef = useRef(null);
  const previewUrlRef = useRef("");
  const abortRef = useRef(null);
  const textareaRef = useRef(null);
  const highlightRef = useRef(null);
  const tagMenuRef = useRef(null);
  const pendingCaretRef = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    checkKokoroHealth(controller.signal)
      .then(() => setKokoroOnline(true))
      .catch(() => setKokoroOnline(false));
    return () => controller.abort();
  }, []);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      previewAudioRef.current?.pause();
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = "";
      }
    };
  }, []);

  useEffect(() => {
    if (!resultUrl) return undefined;
    return () => URL.revokeObjectURL(resultUrl);
  }, [resultUrl]);

  useEffect(() => {
    if (pendingCaretRef.current === null) return;
    const caret = pendingCaretRef.current;
    pendingCaretRef.current = null;
    const node = textareaRef.current;
    if (!node) return;
    node.focus();
    node.setSelectionRange(caret, caret);
  }, [script]);

  useEffect(() => {
    if (!tagMenuOpen) return undefined;
    function handleClickOutside(event) {
      if (tagMenuRef.current && !tagMenuRef.current.contains(event.target)) {
        setTagMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [tagMenuOpen]);

  function syncHighlightScroll() {
    if (highlightRef.current && textareaRef.current) {
      highlightRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  }

  function insertTag(tagText) {
    const node = textareaRef.current;
    const start = node ? node.selectionStart : script.length;
    const end = node ? node.selectionEnd : script.length;

    const before = script.slice(0, start);
    const after = script.slice(end);
    const needsLeadingSpace = before.length > 0 && !/\s$/.test(before);
    const insertion = `${needsLeadingSpace ? " " : ""}${tagText} `;

    const nextScript = `${before}${insertion}${after}`;
    pendingCaretRef.current = before.length + insertion.length;

    setScript(nextScript);
    setTagMenuOpen(false);
  }

  async function handlePreview() {
    if (previewing || generating) return;
    setPreviewing(true);
    setError("");
    try {
      const blob = await synthesizeSpeech({
        text: getPreviewText(script),
        voice,
        speed,
      });
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
        previewAudioRef.current.removeAttribute("src");
      }
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = "";
      }
      const url = URL.createObjectURL(blob);
      previewUrlRef.current = url;
      if (previewAudioRef.current) {
        previewAudioRef.current.src = url;
        const releasePreview = () => {
          if (previewUrlRef.current !== url) return;
          URL.revokeObjectURL(url);
          previewUrlRef.current = "";
          previewAudioRef.current?.removeAttribute("src");
        };
        previewAudioRef.current.onended = releasePreview;
        previewAudioRef.current.onerror = releasePreview;
        await previewAudioRef.current.play();
      }
    } catch (previewError) {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = "";
        previewAudioRef.current?.removeAttribute("src");
      }
      setError(previewError.message || "Could not generate a preview.");
    } finally {
      setPreviewing(false);
    }
  }

  async function handleGenerate() {
    if (generating || previewing) return;
    if (!script.trim()) {
      setError("Write at least one line of narration first.");
      return;
    }

    setGenerating(true);
    setError("");
    setResultBlob(null);
    setResultUrl("");

    abortRef.current?.abort();
    abortRef.current = new AbortController();

    try {
      const blob = await synthesizeSpeech({
        text: stripTagsForSpeech(script),
        voice,
        speed,
        signal: abortRef.current.signal,
      });
      setResultBlob(blob);
      setResultUrl(URL.createObjectURL(blob));
    } catch (generateError) {
      if (generateError?.name === "AbortError") return;
      setError(generateError.message || "Could not generate the voiceover.");
    } finally {
      setGenerating(false);
    }
  }

  function continueWithMode(mode) {
    if (!resultBlob) return;
    const file = new File([resultBlob], "ai-voiceover.wav", { type: "audio/wav" });
    actions.setFile("voiceover", file);
    actions.selectMode(mode);
  }

  const disabled = kokoroOnline === false;

  return (
    <main className="voiceover-studio">
      <header className="voiceover-studio__header">
        <button type="button" className="voiceover-studio__back" onClick={actions.returnToMode}>
          <Icon name="back" size={16} /> Back
        </button>
        <div>
          <span className="section-eyebrow">AI VOICEOVER</span>
          <h1>Write it. Voice it. Edit with it.</h1>
        </div>
        <p>
          Generate AI narration with Kokoro, then send it directly into your video editor.
        </p>
      </header>

      {disabled && (
        <div className="voiceover-studio__notice">
          <Icon name="warning" size={18} />
          <p>AYNX Voice is unavailable. Start the backend on port 8000 and check the Kokoro model files.</p>
        </div>
      )}

      <div className="voiceover-studio__layout">
        <section className="voiceover-panel">
          <h2>1. Voice settings</h2>

          <div className="voice-grid">
            {KOKORO_VOICES.map((item) => (
              <button
                type="button"
                key={item.id}
                className={`voice-chip ${voice === item.id ? "is-selected" : ""}`}
                onClick={() => setVoice(item.id)}
                disabled={disabled}
              >
                <span>{item.label}</span>
                <small>{item.id}</small>
              </button>
            ))}
          </div>

          <div className="range-control voiceover-panel__slider">
            <div className="range-control__labels">
              <span>Slower</span>
              <strong>Speed · {speed.toFixed(2)}x</strong>
              <span>Faster</span>
            </div>
            <input
              type="range"
              min="0.5"
              max="2"
              step="0.1"
              value={speed}
              disabled={disabled}
              onChange={(event) => setSpeed(Number(event.target.value))}
            />
          </div>

          <div className="voiceover-panel__row">
            <Button
              variant="secondary"
              size="small"
              icon="microphone"
              disabled={disabled}
              loading={previewing}
              onClick={handlePreview}
            >
              Preview voice
            </Button>
          </div>

          <audio ref={previewAudioRef} className="visually-hidden" />
        </section>

        <section className="voiceover-panel voiceover-panel--script">
          <h2>2. Write your script</h2>

          <div className="tts-examples">
            <span>Examples:</span>
            {EXAMPLE_PROMPTS.map((label) => (
              <span className="tts-examples__chip" key={label}>
                {label}
              </span>
            ))}
          </div>

          <div className="tts-editor">
            <div
              className="tts-editor__highlight"
              ref={highlightRef}
              aria-hidden="true"
              dangerouslySetInnerHTML={{ __html: buildHighlightHtml(script) }}
            />
            <textarea
              ref={textareaRef}
              className="tts-editor__input"
              value={script}
              onChange={(event) => setScript(event.target.value)}
              onScroll={syncHighlightScroll}
              placeholder="Write your narration here. Use Emotion Tags below to mark tone changes and pauses, like [emphasis] or [long pause]."
              disabled={disabled}
              spellCheck={false}
            />
          </div>

          <div className="tts-toolbar">
            <div className="tts-tag-menu" ref={tagMenuRef}>
              <button
                type="button"
                className="tts-tag-menu__trigger"
                onClick={() => setTagMenuOpen((open) => !open)}
                disabled={disabled}
              >
                <Icon name="sparkle" size={15} />
                Emotion Tags
                <Icon name="chevronDown" size={14} />
              </button>

              {tagMenuOpen && (
                <div className="tts-tag-menu__panel">
                  <div className="tts-tag-menu__group">
                    <span>Tone</span>
                    <div className="tts-tag-menu__chips">
                      {EMOTION_TAGS.map((item) => (
                        <button type="button" key={item.id} onClick={() => insertTag(item.tag)}>
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="tts-tag-menu__group">
                    <span>Pause</span>
                    <div className="tts-tag-menu__chips">
                      {PAUSE_TAGS.map((item) => (
                        <button type="button" key={item.id} onClick={() => insertTag(item.tag)}>
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="tts-toolbar__right">
              <Button
                variant="primary"
                icon="sparkle"
                loading={generating}
                disabled={disabled}
                onClick={handleGenerate}
              >
                Generate
              </Button>
            </div>
          </div>
        </section>
      </div>

      {error && <p className="voiceover-studio__error">{error}</p>}

      {resultUrl && (
        <section className="voiceover-result">
          <h2>Your voiceover is ready</h2>
          <audio className="voiceover-result__player" src={resultUrl} controls />

          <div className="voiceover-result__actions">
            <a className="button button--secondary button--medium" href={resultUrl} download="ai-voiceover.wav">
              <Icon name="download" size={16} />
              <span>Download</span>
            </a>
            <Button variant="primary" icon="portrait" onClick={() => continueWithMode("short")}>
              Continue with Short Video
            </Button>
            <Button variant="primary" icon="landscape" onClick={() => continueWithMode("long")}>
              Continue with Long Video
            </Button>
          </div>
        </section>
      )}
    </main>
  );
}
