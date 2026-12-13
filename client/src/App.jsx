import { useCallback, useEffect, useState } from "react";
import { api } from "./api.js";
import Chat from "./components/Chat.jsx";
import Home from "./components/Home.jsx";
import Library from "./components/Library.jsx";
import Stage from "./components/Stage.jsx";
import { isActive } from "./utils.js";

const emptyDetails = { id: null, transcript: null, messages: [] };

export default function App() {
  const [videos, setVideos] = useState([]);
  const [selectedId, setSelectedId] = useState(() => window.location.hash.slice(1) || null);
  const [details, setDetails] = useState(emptyDetails);
  const [pending, setPending] = useState({});
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  const video = videos.find((item) => item.id === selectedId) ?? null;
  const status = video?.status;
  const busy = videos.some(isActive);
  const current = details.id === selectedId ? details : emptyDetails;

  const refresh = useCallback(async () => {
    try {
      setVideos(await api.list());
      setNotice("");
    } catch (error) {
      setNotice(error.message);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (!notice || videos.length) return;
    const timer = setTimeout(refresh, 5000);
    return () => clearTimeout(timer);
  }, [notice, videos.length, refresh]);

  useEffect(() => {
    if (!busy) return;
    const timer = setInterval(refresh, 2500);
    return () => clearInterval(timer);
  }, [busy, refresh]);

  useEffect(() => {
    if (!selectedId || !status) return;
    let stale = false;
    api
      .get(selectedId)
      .then((data) => !stale && setDetails({ id: selectedId, ...data }))
      .catch((error) => !stale && setNotice(error.message));
    return () => {
      stale = true;
    };
  }, [selectedId, status]);

  function select(id) {
    setSelectedId(id);
    setMenuOpen(false);
    window.history.replaceState(null, "", id ? `#${id}` : window.location.pathname);
  }

  async function add(url) {
    const created = await api.add(url);
    await refresh();
    select(created.id);
  }

  async function run(action) {
    try {
      await action();
      await refresh();
    } catch (error) {
      setNotice(error.message);
    }
  }

  async function ask(question) {
    const id = selectedId;
    setPending((all) => ({ ...all, [id]: question }));
    setErrors((all) => ({ ...all, [id]: "" }));
    try {
      const added = await api.ask(id, question);
      setDetails((value) => (value.id === id ? { ...value, messages: [...value.messages, ...added] } : value));
      return true;
    } catch (error) {
      setErrors((all) => ({ ...all, [id]: error.message }));
      return false;
    } finally {
      setPending((all) => ({ ...all, [id]: "" }));
    }
  }

  function remove() {
    if (!window.confirm("Remove this video and its chat history?")) return;
    run(async () => {
      await api.remove(video.id);
      select(null);
    });
  }

  return (
    <div className="app">
      <Library videos={videos} selectedId={selectedId} onSelect={select} open={menuOpen} onClose={() => setMenuOpen(false)} />
      <main>
        <header className="topbar">
          <button className="quiet" onClick={() => setMenuOpen(true)}>Library</button>
          <span>Video Assistant</span>
        </header>
        {notice && <p className="notice" role="alert">{notice}</p>}
        {video ? (
          <div className="workspace">
            <Stage video={video} transcript={current.transcript} onRetry={() => run(() => api.retry(video.id))} onRemove={remove} />
            <Chat
              key={video.id}
              ready={video.status === "ready"}
              messages={current.messages}
              pending={pending[video.id]}
              error={errors[video.id]}
              onAsk={ask}
            />
          </div>
        ) : (
          <Home onAdd={add} />
        )}
      </main>
    </div>
  );
}
