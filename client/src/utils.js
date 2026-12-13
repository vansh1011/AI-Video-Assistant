export function youtubeId(url) {
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/);
  return match?.[1] ?? null;
}

export const isActive = (video) => video.status !== "ready" && video.status !== "failed";

export const titleOf = (video) => video.title || video.url.replace(/^https?:\/\/(www\.)?/, "");

export const statusLabel = {
  queued: "Waiting in line",
  downloading: "Downloading audio",
  preparing: "Splitting audio",
  transcribing: "Transcribing",
  indexing: "Indexing for search",
  ready: "Ready",
  failed: "Failed",
};

export function progressOf(video) {
  if (video.status === "transcribing" && video.total) return 0.3 + 0.55 * (video.done / video.total);
  return { queued: 0.03, downloading: 0.12, preparing: 0.25, transcribing: 0.45, indexing: 0.9, ready: 1, failed: 0 }[video.status] ?? 0;
}
