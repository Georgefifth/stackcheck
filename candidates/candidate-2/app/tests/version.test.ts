import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compareVersions, isVersionMatched, runCheck } from '../server/lib/check.mjs';

const appRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const store = JSON.parse(
  fs.readFileSync(path.join(appRoot, 'server', 'fixtures', 'store.json'), 'utf8')
);

describe('version matching (never repo-wide)', () => {
  it('a jellyfin pin at 12.3 matches the 12.4 reports', () => {
    expect(isVersionMatched('12.4', '12.3', '12.4')).toBe(true);
  });

  it('a jellyfin pin at 12.5 matches none — the M1 case', () => {
    const result = runCheck({
      compose: 'services:\n  jellyfin:\n    image: jellyfin/jellyfin:12.5',
      store,
    });
    const card = result.cards[0];
    expect(card.known).toBe(true);
    expect(card.findings).toHaveLength(0);
    expect(card.weakSignals).toHaveLength(0);
    expect(card.noReportsForUpgrade).toBe(true);
    expect(card.message).toBe('Nothing reported for these versions');
    expect(result.summary.withReports).toBe(0);
  });

  it('a report at the pinned tag itself is not version-matched (affected must be newer)', () => {
    expect(isVersionMatched('12.3', '12.3', '12.4')).toBe(false);
  });

  it('a report older than the pin is not version-matched', () => {
    expect(isVersionMatched('12.2', '12.3', '12.4')).toBe(false);
  });

  it('a report beyond the covered range is not version-matched', () => {
    expect(isVersionMatched('3.5.0', '3.3.0', '3.4.2')).toBe(false);
  });

  it('v-prefixed immich tags compare numerically', () => {
    expect(compareVersions('v3.4.0', 'v3.1.0')).toBeGreaterThan(0);
    expect(isVersionMatched('v3.4.0', 'v3.1.0', 'v3.4.2')).toBe(true);
    expect(isVersionMatched('v3.4.2', 'v3.1.0', 'v3.4.2')).toBe(true);
    expect(isVersionMatched('v3.4.2', 'v3.1.0', 'v3.4.0')).toBe(false);
  });
});
