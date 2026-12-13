import { useState } from "react";

export default function AddVideo({ onAdd, compact = false }) {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    if (!url.trim() || busy) return;
    setBusy(true);
    setError("");
    try {
      await onAdd(url.trim());
      setUrl("");
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className={compact ? "add compact" : "add"} onSubmit={submit}>
      <div className="add-row">
        <input
          type="url"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          placeholder="Paste a YouTube link"
          aria-label="Video link"
          required
        />
        <button className="primary" disabled={busy}>
          {busy ? "Adding" : "Add video"}
        </button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
    </form>
  );
}
