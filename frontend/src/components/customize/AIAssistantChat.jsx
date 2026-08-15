import { useEffect, useRef, useState } from "react";
import { useEditor } from "../../state/EditorContext";
import { getAssistantStatus, sendAssistantMessage } from "../../services/assistantApi";
import Button from "../common/Button";
import Icon from "../common/Icon";
import SettingSection from "./SettingSection";

function createMessageId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return `msg-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export default function AIAssistantChat() {
  const { state, actions } = useEditor();
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [configured, setConfigured] = useState(null);
  const listRef = useRef(null);
  const abortRef = useRef(null);

  useEffect(() => {
    const controller = new AbortController();

    getAssistantStatus(controller.signal)
      .then((status) => setConfigured(status.configured))
      .catch(() => setConfigured(false));

    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [state.assistant.messages, sending]);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();

    const trimmed = input.trim();
    if (!trimmed || sending) return;

    const history = state.assistant.messages.map(({ role, text }) => ({
      role,
      text,
    }));

    actions.addAssistantMessage({
      id: createMessageId(),
      role: "user",
      text: trimmed,
    });
    setInput("");
    setSending(true);
    setError("");

    abortRef.current?.abort();
    abortRef.current = new AbortController();

    try {
      const result = await sendAssistantMessage({
        message: trimmed,
        history,
        video: state.files.videos[0] || null,
        referenceId: state.reference.status === "analyzed" ? state.reference.id : null,
        signal: abortRef.current.signal,
      });

      actions.addAssistantMessage({
        id: createMessageId(),
        role: "assistant",
        text: result.reply,
      });

      if (result.settings_patch) {
        actions.applyAssistantSettingsPatch(result.settings_patch);
        actions.showToast({
          type: "success",
          title: "Settings updated",
          message: "Applied the AI assistant's suggested changes.",
        });
      }
    } catch (requestError) {
      if (requestError?.name === "AbortError") return;
      setError(requestError.message || "The assistant could not reply.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="ai-assistant-chat">
      <SettingSection
        title="AI assistant"
        description="Tell it what you want in plain English, or ask it to look at your video and suggest a style."
        badge={state.files.videos[0] ? "SEES YOUR VIDEO" : "NO VIDEO YET"}
      >
        {configured === false && (
          <div className="ai-assistant-chat__notice">
            <Icon name="warning" size={18} />
            <p>
              The AI assistant isn't set up yet. Set a <code>GEMINI_API_KEY</code> environment
              variable on the backend and restart it to enable this chat.
            </p>
          </div>
        )}

        <div className="ai-assistant-chat__list" ref={listRef}>
          {state.assistant.messages.length === 0 ? (
            <div className="ai-assistant-chat__empty">
              <Icon name="sparkle" size={22} />
              <p>
                Try: &ldquo;Use big pink captions at the top&rdquo; or &ldquo;Look at my video and
                suggest a caption style.&rdquo;
              </p>
            </div>
          ) : (
            state.assistant.messages.map((message) => (
              <div
                className={`ai-assistant-chat__bubble ai-assistant-chat__bubble--${message.role}`}
                key={message.id}
              >
                {message.text}
              </div>
            ))
          )}
          {sending && (
            <div className="ai-assistant-chat__bubble ai-assistant-chat__bubble--assistant ai-assistant-chat__bubble--pending">
              Thinking...
            </div>
          )}
        </div>

        {error && <p className="ai-assistant-chat__error">{error}</p>}

        <form className="ai-assistant-chat__form" onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Tell the assistant what to change..."
            value={input}
            onChange={(event) => setInput(event.target.value)}
            disabled={configured === false}
            maxLength={1000}
          />
          <Button
            type="submit"
            icon="arrowRight"
            iconPosition="right"
            disabled={sending || !input.trim() || configured === false}
          >
            Send
          </Button>
        </form>
      </SettingSection>
    </div>
  );
}
