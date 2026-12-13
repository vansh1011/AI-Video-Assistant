import { createHash, timingSafeEqual } from "node:crypto";

const digest = (value) => createHash("sha256").update(value).digest();

export function ownerOnly(req, res, next) {
  const expected = process.env.ADMIN_KEY;
  if (!expected || timingSafeEqual(digest(req.get("x-admin-key") || ""), digest(encodeURIComponent(expected)))) return next();
  res.status(401).json({ error: "Only the owner can do this." });
}

function isOwner(req) {
  const expected = process.env.ADMIN_KEY;
  return Boolean(expected) && timingSafeEqual(digest(req.get("x-admin-key") || ""), digest(encodeURIComponent(expected)));
}

function limiter(max, windowMs, keyOf, message) {
  const hits = new Map();
  return (req, res, next) => {
    if (!process.env.RENDER || isOwner(req)) return next();
    const now = Date.now();
    for (const [key, entry] of hits) if (entry.resetAt <= now) hits.delete(key);
    const key = keyOf(req);
    const entry = hits.get(key) ?? { count: 0, resetAt: now + windowMs };
    if (entry.count >= max) {
      return res.status(429).json({ error: message });
    }
    entry.count += 1;
    hits.set(key, entry);
    next();
  };
}

const tooManyQuestions = "Too many questions for now. Try again later.";
const tooManyVideos = "The limit for adding videos on this demo is reached. You can still ask about the videos already added.";
const hour = 60 * 60 * 1000;

export const questionLimits = [
  limiter(10, hour / 6, (req) => req.ip, tooManyQuestions),
  limiter(200, 24 * hour, () => "everyone", tooManyQuestions),
];

export const videoLimits = [
  limiter(2, hour, (req) => req.ip, tooManyVideos),
  limiter(10, 24 * hour, () => "everyone", tooManyVideos),
];
