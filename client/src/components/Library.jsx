import { isActive, statusLabel, titleOf, youtubeId } from "../utils.js";

export default function Library({ videos, selectedId, onSelect, open, onClose }) {
  return (
    <>
      {open && <button className="scrim" onClick={onClose} aria-label="Close library" />}
      <aside className={open ? "library open" : "library"}>
        <button className="brand" onClick={() => onSelect(null)}>
          <span className="mark" aria-hidden="true">
            <i /><i /><i /><i />
          </span>
          Video Assistant
        </button>
        <button className="primary new" onClick={() => onSelect(null)}>Add a video</button>
        <h2>Your videos</h2>
        {videos.length === 0 && <p className="hint">Videos you add will show up here.</p>}
        <ul>
          {videos.map((video) => {
            const id = youtubeId(video.url);
            return (
              <li key={video.id}>
                <button
                  className={video.id === selectedId ? "item selected" : "item"}
                  onClick={() => onSelect(video.id)}
                  aria-current={video.id === selectedId ? "page" : undefined}
                >
                  <span className="thumb">
                    {id && <img src={`https://i.ytimg.com/vi/${id}/mqdefault.jpg`} alt="" onError={(event) => event.currentTarget.remove()} />}
                  </span>
                  <span className="meta">
                    <span className="title">{titleOf(video)}</span>
                    <span className={`status ${video.status} ${isActive(video) ? "busy" : ""}`}>
                      {statusLabel[video.status]}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </aside>
    </>
  );
}
