import { useMemo, useState } from "react";
import { isActive, progressOf, statusLabel, titleOf, youtubeId } from "../utils.js";
import Waveform from "./Waveform.jsx";

function paragraphs(text) {
  const sentences = text.trim().split(/(?<=[.!?])\s+/);
  const result = [];
  for (let i = 0; i < sentences.length; i += 4) result.push(sentences.slice(i, i + 4).join(" "));
  return result;
}

function Transcript({ text }) {
  const [term, setTerm] = useState("");
  const blocks = useMemo(() => paragraphs(text), [text]);
  const needle = term.trim();
  const pattern = needle ? new RegExp(`(${needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi") : null;
  const shown = needle ? blocks.filter((block) => block.toLowerCase().includes(needle.toLowerCase())) : blocks;

  return (
    <div className="transcript">
      <div className="transcript-head">
        <h2>Transcript</h2>
        <input type="search" value={term} onChange={(event) => setTerm(event.target.value)} placeholder="Find a word" aria-label="Find in transcript" />
      </div>
      {shown.length === 0 && <p className="hint">No match for "{needle}".</p>}
      {shown.map((block, index) => (
        <p key={index}>
          {pattern ? block.split(pattern).map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part)) : block}
        </p>
      ))}
    </div>
  );
}

export default function Stage({ video, transcript, onRetry, onRemove }) {
  const id = youtubeId(video.url);

  return (
    <section className="stage">
      <div className="screen">
        {id ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${id}`}
            title={titleOf(video)}
            allow="accelerometer; encrypted-media; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        ) : (
          <a href={video.url} target="_blank" rel="noreferrer">Open the original video</a>
        )}
      </div>

      <div className="heading">
        <h1>{titleOf(video)}</h1>
        {!isActive(video) && (
          <button className="quiet" onClick={onRemove}>Remove</button>
        )}
      </div>

      {isActive(video) && (
        <div className="processing">
          <Waveform progress={progressOf(video)} live label={statusLabel[video.status]} />
          <p>
            <strong>{statusLabel[video.status]}</strong>
            {video.status === "transcribing" && video.total > 1 && ` part ${video.done + 1} of ${video.total}`}
          </p>
          <p className="hint">Long videos can take a while. You can leave this open or check another video.</p>
        </div>
      )}

      {video.status === "failed" && (
        <div className="failed" role="alert">
          <p>{video.error || "Processing failed."}</p>
          <button className="primary" onClick={onRetry}>Try again</button>
        </div>
      )}

      {video.status === "ready" && transcript && <Transcript key={video.id} text={transcript} />}
    </section>
  );
}
