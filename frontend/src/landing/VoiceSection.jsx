import { useEffect, useRef, useState } from "react";
import { AudioLines, Languages, TriangleAlert } from "lucide-react";
import MagneticButton from "./MagneticButton";
import { getAssistantStatus, sendAssistantMessage } from "../services/assistantApi";
import { speakText } from "../services/voiceoverApi";
import { SPEECH_LANGUAGES } from "../config/voiceConfig";

function getSpeechRecognition() {
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

function getSpeechSynthesis() {
  return window.speechSynthesis || null;
}

function getMatchingVoice(synthesis, language) {
  const requestedLanguage = language.toLowerCase();
  const baseLanguage = requestedLanguage.split("-")[0];
  const voices = synthesis.getVoices();

  return (
    voices.find((voice) => voice.lang.toLowerCase() === requestedLanguage) ||
    voices.find((voice) => voice.lang.toLowerCase().split("-")[0] === baseLanguage) ||
    null
  );
}

function speakWithBrowser({ text, language, voice, signal, onUtterance }) {
  const synthesis = getSpeechSynthesis();

  if (!synthesis || typeof window.SpeechSynthesisUtterance === "undefined") {
    return Promise.reject(new Error("Browser speech playback is unavailable."));
  }

  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Speech playback was cancelled.", "AbortError"));
      return;
    }

    const utterance = new window.SpeechSynthesisUtterance(text);
    let settled = false;
    let startTimer = null;
    let completionTimer = null;
    let speakTimer = null;

    utterance.lang = language;
    utterance.rate = 1.06;
    if (voice) utterance.voice = voice;

    const settle = (callback) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(startTimer);
      window.clearTimeout(completionTimer);
      window.clearTimeout(speakTimer);
      signal?.removeEventListener("abort", handleAbort);
      utterance.onstart = null;
      utterance.onend = null;
      utterance.onerror = null;
      onUtterance?.(null);
      callback();
    };

    const handleAbort = () => {
      settle(() => {
        synthesis.cancel();
        reject(new DOMException("Speech playback was cancelled.", "AbortError"));
      });
    };

    utterance.onstart = () => {
      window.clearTimeout(startTimer);
      completionTimer = window.setTimeout(() => {
        settle(() => {
          synthesis.cancel();
          reject(new Error("Browser speech playback timed out."));
        });
      }, Math.min(45000, Math.max(8000, text.length * 160)));
    };
    utterance.onend = () => settle(resolve);
    utterance.onerror = (event) => {
      settle(() => reject(new Error(event.error || "Browser speech playback failed.")));
    };

    onUtterance?.(utterance);
    signal?.addEventListener("abort", handleAbort, { once: true });
    speakTimer = window.setTimeout(() => {
      startTimer = window.setTimeout(() => {
        settle(() => {
          synthesis.cancel();
          reject(new Error("Browser speech did not start."));
        });
      }, 1500);

      try {
        synthesis.resume();
        synthesis.speak(utterance);
      } catch (speechError) {
        settle(() => reject(speechError));
      }
    }, 0);
  });
}

const STATUS_COPY = {
  idle: "Tap the button and speak",
  listening: "Listening…",
  thinking: "Thinking…",
  speaking: "Speaking…",
  error: "Something went wrong",
};

export default function VoiceSection() {
  const [status, setStatus] = useState("idle");
  const [language, setLanguage] = useState("en-US");
  const [log, setLog] = useState([]);
  const [error, setError] = useState("");
  const [configured, setConfigured] = useState(null);
  const [speechSupported, setSpeechSupported] = useState(false);

  const recognitionRef = useRef(null);
  const audioRef = useRef(null);
  const audioUrlRef = useRef(null);
  const audioContextRef = useRef(null);
  const audioSourceRef = useRef(null);
  const utteranceRef = useRef(null);
  const abortRef = useRef(null);

  useEffect(() => {
    setSpeechSupported(Boolean(getSpeechRecognition()));
    const controller = new AbortController();
    getAssistantStatus(controller.signal)
      .then((result) => setConfigured(result.configured))
      .catch(() => setConfigured(false));
    return () => controller.abort();
  }, []);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      abortRef.current?.abort();
      getSpeechSynthesis()?.cancel();
      utteranceRef.current = null;

      if (audioSourceRef.current) {
        try {
          audioSourceRef.current.stop();
        } catch {
          // The source already finished.
        }
        audioSourceRef.current = null;
      }
      const closeResult = audioContextRef.current?.close();
      closeResult?.catch(() => {});

      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.removeAttribute("src");
      }
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
    };
  }, []);

  function primeAudioOutput() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;

    if (AudioContext && (!audioContextRef.current || audioContextRef.current.state === "closed")) {
      try {
        audioContextRef.current = new AudioContext();
      } catch {
        audioContextRef.current = null;
      }
    }

    audioContextRef.current?.resume().catch(() => {});
    getSpeechSynthesis()?.resume();
  }

  async function playWithAudioContext(audioBlob, signal) {
    const context = audioContextRef.current;
    if (!context || context.state === "closed") {
      throw new Error("Web Audio playback is unavailable.");
    }

    if (context.state === "suspended") await context.resume();
    const audioBuffer = await context.decodeAudioData(await audioBlob.arrayBuffer());
    if (signal?.aborted) {
      throw new DOMException("Speech playback was cancelled.", "AbortError");
    }

    const source = context.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(context.destination);
    audioSourceRef.current = source;

    await new Promise((resolve, reject) => {
      let settled = false;

      const cleanup = () => {
        source.onended = null;
        signal?.removeEventListener("abort", handleAbort);
        if (audioSourceRef.current === source) audioSourceRef.current = null;
      };
      const settle = (callback) => {
        if (settled) return;
        settled = true;
        cleanup();
        callback();
      };
      const handleAbort = () => {
        settle(() => {
          try {
            source.stop();
          } catch {
            // The source already finished.
          }
          reject(new DOMException("Speech playback was cancelled.", "AbortError"));
        });
      };

      source.onended = () => settle(resolve);
      signal?.addEventListener("abort", handleAbort, { once: true });
      source.start();
    });
  }

  async function playServerSpeech(text, signal) {
    const audioBlob = await speakText({ text, voice: "Kore", signal });
    if (!audioBlob.size) throw new Error("The voice engine returned empty audio.");

    if (audioContextRef.current && audioContextRef.current.state !== "closed") {
      try {
        await playWithAudioContext(audioBlob, signal);
        return;
      } catch (playbackError) {
        if (playbackError?.name === "AbortError") throw playbackError;
      }
    }

    if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
    const url = URL.createObjectURL(audioBlob);
    audioUrlRef.current = url;

    const audio = audioRef.current;
    if (!audio) return;

    await new Promise((resolve, reject) => {
      let settled = false;

      const cleanup = () => {
        audio.onended = null;
        audio.onerror = null;
        signal?.removeEventListener("abort", handleAbort);
      };
      const settle = (callback) => {
        if (settled) return;
        settled = true;
        cleanup();
        callback();
      };
      const handleAbort = () => {
        audio.pause();
        settle(() => reject(new DOMException("Speech playback was cancelled.", "AbortError")));
      };

      audio.onended = () => settle(resolve);
      audio.onerror = () => settle(() => reject(new Error("Audio playback failed.")));
      signal?.addEventListener("abort", handleAbort, { once: true });
      audio.src = url;
      audio.play().catch((playError) => settle(() => reject(playError)));
    });
  }

  async function speakReply(text, signal) {
    const synthesis = getSpeechSynthesis();
    const browserSpeechAvailable =
      synthesis && typeof window.SpeechSynthesisUtterance !== "undefined";
    const matchingVoice = browserSpeechAvailable
      ? getMatchingVoice(synthesis, language)
      : null;
    const speakLocally = (voice) =>
      speakWithBrowser({
        text,
        language,
        voice,
        signal,
        onUtterance: (utterance) => {
          utteranceRef.current = utterance;
        },
      });

    if (matchingVoice) {
      try {
        await speakLocally(matchingVoice);
        return;
      } catch (speechError) {
        if (speechError?.name === "AbortError") throw speechError;
      }
    }

    try {
      await playServerSpeech(text, signal);
    } catch (serverError) {
      if (serverError?.name === "AbortError") throw serverError;

      if (browserSpeechAvailable && !matchingVoice) {
        await speakLocally(null);
        return;
      }

      throw serverError;
    }
  }

  async function respondTo(transcript) {
    setStatus("thinking");
    setError("");

    const history = log.slice(-6).map(({ role, text }) => ({ role, text }));
    setLog((items) => [...items, { role: "user", text: transcript }]);

    abortRef.current?.abort();
    abortRef.current = new AbortController();

    try {
      const result = await sendAssistantMessage({
        message: transcript,
        history,
        video: null,
        concise: true,
        signal: abortRef.current.signal,
      });

      setLog((items) => [...items, { role: "assistant", text: result.reply }]);

      setStatus("speaking");
      try {
        await speakReply(result.reply, abortRef.current.signal);
      } catch (speechError) {
        if (speechError?.name === "AbortError") return;
        setError("The reply is ready, but audio playback is unavailable.");
      }
      setStatus("idle");
    } catch (requestError) {
      if (requestError?.name === "AbortError") return;
      setError(requestError.message || "The assistant could not reply.");
      setStatus("error");
      window.setTimeout(() => setStatus("idle"), 2400);
    }
  }

  function startListening() {
    const SpeechRecognition = getSpeechRecognition();
    if (!SpeechRecognition || status !== "idle" || configured === false) return;

    primeAudioOutput();
    let gotResult = false;

    const recognition = new SpeechRecognition();
    recognition.lang = language;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcriptParts = [];
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        if (result.isFinal && result[0]?.transcript) transcriptParts.push(result[0].transcript);
      }

      const transcript = transcriptParts.join(" ").trim();
      gotResult = Boolean(transcript);
      if (transcript) respondTo(transcript);
      else setStatus("idle");
    };
    recognition.onspeechend = () => recognition.stop();
    recognition.onerror = () => {
      if (!gotResult) setStatus("idle");
    };
    recognition.onend = () => {
      recognitionRef.current = null;
      if (!gotResult) setStatus("idle");
    };

    recognitionRef.current = recognition;
    recognition.start();
    setStatus("listening");
  }

  const busy = status !== "idle" && status !== "error";
  const disabled = configured === false || !speechSupported;

  return (
    <section id="lp-voice" className={`lp-section lp-voice ${busy ? "is-pulsing" : ""}`}>
      <div className="lp-voice__copy" data-reveal>
        <span className="lp-eyebrow">VOICE INTERFACE · LIVE</span>
        <h2>
          SPEAK.
          <br />
          <span className="lp-gradient-text">IT UNDERSTANDS.</span>
        </h2>
        <p>
          Talk to the same Gemini-powered assistant, out loud, in your language. Ask for video
          ideas, talk through a script, or just see what it says back.
        </p>

        {!speechSupported && (
          <p className="lp-voice__notice">
            <TriangleAlert size={14} /> Voice input isn't supported in this browser. Try Chrome or
            Edge.
          </p>
        )}
        {configured === false && (
          <p className="lp-voice__notice">
            <TriangleAlert size={14} /> The AI backend isn't configured yet, so voice replies are
            unavailable.
          </p>
        )}

        <div className="lp-voice__controls">
          <MagneticButton variant="primary" onClick={startListening} disabled={disabled || busy}>
            <AudioLines size={16} /> {busy ? STATUS_COPY[status] : "TAP TO SPEAK"}
          </MagneticButton>

          <div className="lp-voice__language">
            <Languages size={14} />
            <select
              value={language}
              onChange={(event) => setLanguage(event.target.value)}
              disabled={disabled || busy}
            >
              {SPEECH_LANGUAGES.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && <p className="lp-voice__error">{error}</p>}

        {log.length > 0 && (
          <div className="lp-voice__log">
            {log.slice(-4).map((item, index) => (
              <p key={index} className={item.role === "user" ? "is-user" : ""}>
                <b>{item.role === "user" ? "You" : "AI"}:</b> {item.text}
              </p>
            ))}
          </div>
        )}

        <audio ref={audioRef} className="visually-hidden" />
      </div>

      <div className="lp-voice__visual" data-reveal-right>
        <span className="lp-voice__ring lp-voice__ring--one" />
        <span className="lp-voice__ring lp-voice__ring--two" />
        <span className="lp-voice__ring lp-voice__ring--three" />
        <div className="lp-voice__core">
          <AudioLines size={36} />
        </div>
        <div className="lp-voice__bars">
          {Array.from({ length: 30 }, (_, index) => (
            <span key={index} style={{ animationDelay: `${index * -0.06}s` }} />
          ))}
        </div>
      </div>
    </section>
  );
}
