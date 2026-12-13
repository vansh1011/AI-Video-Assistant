import express from "express";
import { migrate } from "./db.js";
import { router } from "./routes.js";

const app = express();
const port = process.env.PORT || 5000;

app.use(express.json({ limit: "100kb" }));
app.use("/api", router);

app.use((error, req, res, next) => {
  console.error(error);
  if (res.headersSent) return next(error);
  res.status(error.status || 500).json({ error: error.status ? error.message : "Something went wrong on the server." });
});

await migrate();
app.listen(port, "127.0.0.1", () => console.log(`Server running on http://localhost:${port}`));
