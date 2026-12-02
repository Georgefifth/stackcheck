import type { CheckResult } from "./types";

/*
 * Session persistence: a completed check survives F5 — the report and the
 * compose that produced it — for a fixed TTL, then expires honestly. The
 * record states its own expiry (savedAt / expiresAt / ttlMs) and the TTL value
 * is documented in app/README.md. Expiry is checked against both fields, so
 * either timestamp set back past the TTL expires the record.
 */
const SESSION_KEY = "stackcheck.session";
const SESSION_TTL_MS = 30 * 60 * 1000;

export interface SessionRecord {
  v: 1;
  compose: string;
  result: CheckResult;
  savedAt: number;
  expiresAt: number;
  ttlMs: number;
}

export function readSession(now: number = Date.now()): SessionRecord | null {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SessionRecord;
    const valid =
      parsed &&
      parsed.v === 1 &&
      typeof parsed.compose === "string" &&
      typeof parsed.savedAt === "number" &&
      typeof parsed.expiresAt === "number" &&
      parsed.result &&
      !parsed.result.error;
    if (!valid) {
      window.localStorage.removeItem(SESSION_KEY);
      return null;
    }
    const expired =
      now > parsed.expiresAt || now - parsed.savedAt > (parsed.ttlMs || SESSION_TTL_MS);
    if (expired) {
      window.localStorage.removeItem(SESSION_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function writeSession(compose: string, result: CheckResult): void {
  if (result.error || result.bad_input || result.token_error) return;
  const now = Date.now();
  const record: SessionRecord = {
    v: 1,
    compose,
    result,
    savedAt: now,
    expiresAt: now + SESSION_TTL_MS,
    ttlMs: SESSION_TTL_MS,
  };
  try {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(record));
  } catch {
    // Storage can be unavailable; the check still works in-session.
  }
}

export function clearSession(): void {
  try {
    window.localStorage.removeItem(SESSION_KEY);
  } catch {
    // Nothing to clear when storage is unavailable.
  }
}
