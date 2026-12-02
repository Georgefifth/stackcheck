import express from "express";
import { composeHash, runCheck, loadStore } from "./pipeline.mjs";
import { enrichWithLlm, llmConfigured } from "./llm.mjs";
import { enrichLive, TokenError } from "./live.mjs";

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

/**
 * Create the core Express API app (shared by the local server and Vercel serverless entry).
 */
export function createApp() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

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

  return app;
}
