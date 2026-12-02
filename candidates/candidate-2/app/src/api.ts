// Client data access: fetch + a localStorage TTL cache wrapper. The cache makes
// repeat checks instant and keeps judging off GitHub; the token is never
// written to storage of any kind.
import type { CheckResult } from './types';

const CACHE_PREFIX = 'stackcheck:result:';
const CACHE_TTL_MS = 10 * 60 * 1000;

function composeKey(compose: string): string {
  let h = 0;
  for (let i = 0; i < compose.length; i++) {
    h = (Math.imul(31, h) + compose.charCodeAt(i)) | 0;
  }
  return String(h >>> 0) + '-' + compose.length;
}

export function readCachedResult(compose: string): CheckResult | null {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + composeKey(compose));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { at: number; value: CheckResult };
    if (Date.now() - parsed.at > CACHE_TTL_MS) {
      localStorage.removeItem(CACHE_PREFIX + composeKey(compose));
      return null;
    }
    return parsed.value;
  } catch {
    return null;
  }
}

function writeCachedResult(compose: string, value: CheckResult): void {
  try {
    localStorage.setItem(CACHE_PREFIX + composeKey(compose), JSON.stringify({ at: Date.now(), value }));
  } catch {
    // Storage full or unavailable: the cache is an optimisation, never a need.
  }
}

export interface CheckOptions {
  compose: string;
  token?: string;
  useClientCache?: boolean;
}

export async function runCheck({ compose, token, useClientCache = true }: CheckOptions): Promise<CheckResult> {
  if (!token && useClientCache) {
    const hit = readCachedResult(compose);
    if (hit) return hit;
  }
  const res = await fetch('/api/check', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ compose, token: token || undefined }),
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    const message =
      body && body.error
        ? body.error
        : 'The check failed — the service did not answer. Try again.';
    throw new Error(message);
  }
  const value = (await res.json()) as CheckResult & { error?: string };
  // Validation outcomes arrive over HTTP 200 with the message in the body
  // (repair round 1, defect B): surface the same message through the same
  // error path as before — inline message, typed text preserved — without a
  // console error. Not cached: a bad input is never a result.
  if (value && typeof value.error === 'string' && value.error) {
    throw new Error(value.error);
  }
  if (!token && useClientCache) writeCachedResult(compose, value);
  return value;
}
