const baseUrl = process.env.AI_URL || "http://127.0.0.1:8000";

export class AiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function call(path, options = {}) {
  let response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers: { "Content-Type": "application/json", "x-ai-key": process.env.AI_KEY || "" },
    });
  } catch {
    throw new AiError("The AI service is not running. Start it and try again.", 503);
  }
  if (response.status === 204) return null;
  const body = await response.json().catch(() => ({}));
  if (response.status === 401) throw new AiError("The server and the AI service have different AI keys.", 502);
  if (!response.ok) {
    throw new AiError(typeof body.detail === "string" ? body.detail : "The AI service failed.", response.status);
  }
  return body;
}

export const ai = {
  wake: () => call("/health").catch(() => null),
  process: (videoId, url) => call("/process", { method: "POST", body: JSON.stringify({ video_id: videoId, url }) }),
  job: (videoId) => call(`/jobs/${videoId}`),
  ask: (videoId, question) => call("/ask", { method: "POST", body: JSON.stringify({ video_id: videoId, question }) }),
  remove: (videoId) => call(`/videos/${videoId}`, { method: "DELETE" }),
};
