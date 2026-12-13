import { Router } from "express";
import { ai } from "./ai.js";
import { pool, query } from "./db.js";
import { ownerOnly, questionLimits, videoLimits } from "./limits.js";

export const router = Router();

const summary = "id, url, title, status, done, total, error, created_at";
const origin = process.env.RENDER ? "cloud" : "local";
const youtubeHosts = ["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"];
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function sync(video) {
  if (video.status === "ready" || video.status === "failed") return;
  let job;
  try {
    job = await ai.job(video.id);
  } catch (error) {
    if (error.status !== 404) return;
    job = { status: "failed", error: "Processing was interrupted. Try again." };
  }
  await query(
    `UPDATE videos SET status = $2, title = COALESCE($3, title), done = $4, total = $5,
     transcript = COALESCE($6, transcript), error = $7 WHERE id = $1`,
    [video.id, job.status, job.title ?? null, job.done ?? 0, job.total ?? 0, job.transcript ?? null, job.error ?? null]
  );
}

async function start(video) {
  try {
    await ai.process(video.id, video.url);
  } catch (error) {
    await query("UPDATE videos SET status = 'failed', error = $2 WHERE id = $1", [video.id, error.message]);
  }
}

router.param("id", async (req, res, next, id) => {
  if (!uuid.test(id)) return res.status(404).json({ error: "Video not found." });
  const [video] = await query(`SELECT ${summary} FROM videos WHERE id = $1`, [id]);
  if (!video) return res.status(404).json({ error: "Video not found." });
  req.video = video;
  next();
});

router.get("/videos", async (req, res) => {
  ai.wake();
  const active = await query("SELECT id, status FROM videos WHERE status NOT IN ('ready', 'failed') AND origin = $1", [origin]);
  await Promise.all(active.map(sync));
  res.json(await query(`SELECT ${summary} FROM videos ORDER BY created_at DESC`));
});

router.post("/videos", videoLimits, async (req, res) => {
  const url = String(req.body?.url ?? "").trim();
  if (!URL.canParse(url) || !["http:", "https:"].includes(new URL(url).protocol) || !youtubeHosts.includes(new URL(url).hostname)) {
    return res.status(400).json({ error: "Paste a full YouTube link." });
  }
  const [video] = await query(`INSERT INTO videos (url, origin) VALUES ($1, $2) RETURNING ${summary}`, [url, origin]);
  await start(video);
  res.status(201).json(video);
});

router.get("/videos/:id", async (req, res) => {
  const [details] = await query("SELECT transcript FROM videos WHERE id = $1", [req.video.id]);
  const messages = await query("SELECT id, role, content FROM messages WHERE video_id = $1 ORDER BY id", [req.video.id]);
  res.json({ transcript: details.transcript, messages });
});

router.post("/videos/:id/retry", videoLimits, async (req, res) => {
  if (req.video.status !== "failed") return res.status(409).json({ error: "This video is not in a failed state." });
  await query("UPDATE videos SET status = 'queued', error = NULL, done = 0, total = 0, origin = $2 WHERE id = $1", [req.video.id, origin]);
  await start(req.video);
  res.sendStatus(202);
});

router.post("/videos/:id/messages", questionLimits, async (req, res) => {
  const question = String(req.body?.question ?? "").trim();
  if (question.length > 1000) return res.status(400).json({ error: "Keep the question under 1000 characters." });
  if (!question) return res.status(400).json({ error: "Type a question first." });
  if (req.video.status !== "ready") return res.status(409).json({ error: "This video is still being processed." });
  const { answer } = await ai.ask(req.video.id, question);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const insert = "INSERT INTO messages (video_id, role, content) VALUES ($1, $2, $3) RETURNING id, role, content";
    const asked = await client.query(insert, [req.video.id, "user", question]);
    const answered = await client.query(insert, [req.video.id, "assistant", answer]);
    await client.query("COMMIT");
    res.status(201).json([asked.rows[0], answered.rows[0]]);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
});

const ownerUnlessFailed = (req, res, next) => (req.video.status === "failed" ? next() : ownerOnly(req, res, next));

router.delete("/videos/:id", ownerUnlessFailed, async (req, res) => {
  if (!["ready", "failed"].includes(req.video.status)) {
    return res.status(409).json({ error: "Wait for processing to finish before removing this video." });
  }
  await ai.remove(req.video.id).catch(() => null);
  await query("DELETE FROM videos WHERE id = $1", [req.video.id]);
  res.sendStatus(204);
});
