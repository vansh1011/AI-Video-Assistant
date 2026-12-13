import express from "express";
import { migrate } from "./db.js";
import { router } from "./routes.js";

const app = express();
const port = process.env.PORT || 5000;
const host = process.env.RENDER ? "0.0.0.0" : "127.0.0.1";

app.set("trust proxy", true);

app.use(express.json({ limit: "100kb" }));
app.use("/api", router);

app.use((error, req, res, next) => {
  console.error(error);
  if (res.headersSent) return next(error);
  res.status(error.status || 500).json({ error: error.status ? error.message : "Something went wrong on the server." });
});

if (process.env.RENDER && !(process.env.ADMIN_KEY && process.env.AI_KEY)) {
  throw new Error("Set ADMIN_KEY and AI_KEY before running online.");
}

await migrate();
app.listen(port, host, () => console.log(`Server running on http://localhost:${port}`));
