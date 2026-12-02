import type { CheckResult } from "./types";

const CACHE_PREFIX = "stackcheck:check:";
const CACHE_TTL_MS = 10 * 60 * 1000;

function hash(text: string): string {
  let value = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    value ^= text.charCodeAt(i);
    value = Math.imul(value, 16777619);
  }
  return (value >>> 0).toString(36);
}

export function readClientCache(compose: string): CheckResult | null {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + hash(compose));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { at: number; result: CheckResult };
    if (!parsed?.at || Date.now() - parsed.at > CACHE_TTL_MS) {
      localStorage.removeItem(CACHE_PREFIX + hash(compose));
      return null;
    }
    return parsed.result;
  } catch {
    return null;
  }
}

export function writeClientCache(compose: string, result: CheckResult): void {
  // Live or token-attempt results are never cached.
  if (result.mode === "live" || result.token_error) return;
  try {
    localStorage.setItem(CACHE_PREFIX + hash(compose), JSON.stringify({ at: Date.now(), result }));
  } catch {
    // Storage can be unavailable; the check still works without it.
    return;
  }
}

export async function checkStack(compose: string, token?: string): Promise<CheckResult> {
  const response = await fetch("/api/check", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ compose, token: token || undefined }),
  });
  if (!response.ok) throw new Error("The check did not finish.");
  return (await response.json()) as CheckResult;
}
