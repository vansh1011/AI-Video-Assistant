import { useEffect, useRef, useState } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";

const starters = [
  "Summarize this video in five points",
  "What are the main ideas?",
  "What advice does the speaker give?",
];

export default function Chat({ ready, messages, pending, error, onAsk }) {
  const [draft, setDraft] = useState("");
  const thread = useRef(null);

  useEffect(() => {
    thread.current.scrollTop = thread.current.scrollHeight;
  }, [messages.length, pending, error]);

  async function send(text) {
    const question = text.trim();
    if (!question || pending || !ready) return;
    setDraft("");
    const sent = await onAsk(question);
    if (!sent) setDraft(question);
  }

  return (
    <section className="chat" aria-label="Chat about this video">
      <div className="thread" ref={thread} aria-live="polite">
        {messages.length === 0 && !pending && (
          <div className="empty">
            <h2>{ready ? "What do you want to know?" : "Chat opens when the video is ready"}</h2>
            {ready && (
              <div className="starters">
                {starters.map((starter) => (
                  <button key={starter} onClick={() => send(starter)}>{starter}</button>
                ))}
              </div>
            )}
          </div>
        )}
        {messages.map((message) =>
          message.role === "user" ? (
            <p key={message.id} className="question"><span>{message.content}</span></p>
          ) : (
            <div key={message.id} className="answer">
              <Markdown remarkPlugins={[remarkGfm]}>{message.content}</Markdown>
              <button className="quiet copy" onClick={() => navigator.clipboard?.writeText(message.content)}>Copy</button>
            </div>
          )
        )}
        {pending && (
          <>
            <p className="question"><span>{pending}</span></p>
            <div className="thinking" role="status" aria-label="Finding the answer"><i /><i /><i /></div>
          </>
        )}
        {error && <p className="error" role="alert">{error}</p>}
      </div>
      <form
        className="composer"
        onSubmit={(event) => {
          event.preventDefault();
          send(draft);
        }}
      >
        <textarea
          rows="2"
          value={draft}
          disabled={!ready}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              send(draft);
            }
          }}
          placeholder={ready ? "Ask about this video" : "Waiting for the transcript"}
          aria-label="Your question"
        />
        <button className="primary" disabled={!ready || !draft.trim() || Boolean(pending)}>Ask</button>
      </form>
    </section>
  );
}
