import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import { composeHash, runCheck, loadStore } from "./pipeline.mjs";
import { enrichWithLlm, llmConfigured } from "./llm.mjs";
import { enrichLive, TokenError } from "./live.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const appDir = path.resolve(here, "..");
const isProduction = process.env.NODE_ENV === "production";
const port = Number(process.env.PORT || 5173);

const app = express();
app.use(express.json({ limit: "1mb" }));

const responseCache = new Map();
const CACHE_TTL_MS = 5 * 60 * 1000;

function cachedResponse(key) {
  const hit = responseCache.get(key);
  if (!hit) return null;
  if (Date.now() - hit.at > CACHE_TTL_MS) {
    responseCache.delete(key);
    return null;
  }
  return hit.value;
}

function remember(key, value) {
  responseCache.set(key, { at: Date.now(), value });
  if (responseCache.size > 100) {
    const oldest = [...responseCache.entries()].sort((a, b) => a[1].at - b[1].at)[0];
    if (oldest) responseCache.delete(oldest[0]);
  }
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, as_of: loadStore().as_of });
});

app.post("/api/check", async (req, res) => {
  const compose = typeof req.body?.compose === "string" ? req.body.compose : "";
  const token = typeof req.body?.token === "string" ? req.body.token.trim() : "";
  try {
    const key = composeHash(compose);
    let result = token ? null : cachedResponse(key);
    if (!result) {
      result = runCheck(compose);
      if (!result.error && !token) remember(key, result);
    }
    if (!token && !result.error && llmConfigured()) {
      result = await enrichWithLlm(result, loadStore());
    }
    if (token && !result.error) {
      try {
        result = await enrichLive(result, token);
      } catch (error) {
        if (error instanceof TokenError) {
          result = { ...result, token_error: error.message };
        } else {
          result = { ...result, token_error: "GitHub could not be reached. Showing saved results instead." };
        }
      }
    }
    res.json(result);
  } catch {
    res.status(500).json({ error: "The check could not finish. Try again." });
  }
});

if (isProduction) {
  const dist = path.join(appDir, "dist");
  app.use(express.static(dist));
  app.use((_req, res) => {
    res.sendFile(path.join(dist, "index.html"));
  });
} else {
  const { createServer } = await import("vite");
  const vite = await createServer({
    root: appDir,
    server: { middlewareMode: true },
    appType: "spa",
  });
  app.use(vite.middlewares);
  app.use(async (req, res, next) => {
    try {
      const template = fs.readFileSync(path.join(appDir, "index.html"), "utf8");
      const html = await vite.transformIndexHtml(req.originalUrl, template);
      res.status(200).set({ "Content-Type": "text/html" }).end(html);
    } catch (error) {
      next(error);
    }
  });
}

app.listen(port, () => {
  process.stdout.write(
    `STACKCHECK listening on http://localhost:${port} (${isProduction ? "production" : "dev"})\n`,
  );
});
