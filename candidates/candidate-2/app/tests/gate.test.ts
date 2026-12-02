// The gate self-test (contracts/slice.md check 4, project/claims.md).
// `npm run test -- --run gate` selects this file by filename.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml } from 'yaml';
import { quoteMatches, normalizeWhitespace, runCheck } from '../server/lib/check.mjs';

const appRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const seededPath = path.join(appRoot, '..', 'evidence', 'gate-selftest', 'seeded-corrupted-stack.yml');
const storePath = path.join(appRoot, 'server', 'fixtures', 'store.json');

// Load the seeded fixture with a stock YAML parser. The file carries prose
// before the first top-level key, so parse from there.
const seededText = fs.readFileSync(seededPath, 'utf8');
const lines = seededText.split('\n');
const start = lines.findIndex((l) => /^(compose|services|report|expected):/.test(l));
const seeded = parseYaml(lines.slice(start).join('\n'));
const store = JSON.parse(fs.readFileSync(storePath, 'utf8'));

const grafanaEntry = store.services['grafana/grafana:13.1.4'];
const rawBody = grafanaEntry.reports[0].rawSource;

describe('quote-or-drop gate (seeded corrupted fixture)', () => {
  it('the real quote from the seeded fixture PASSES the matching rule against the stored raw body', () => {
    expect(quoteMatches(seeded.report.real_quote, rawBody)).toBe(true);
  });

  it('the seeded corrupted quote FAILS the matching rule against the stored raw body', () => {
    expect(quoteMatches(seeded.report.corrupted_quote, rawBody)).toBe(false);
    // and the corruption is exactly an altered middle clause, not whitespace:
    expect(normalizeWhitespace(seeded.report.corrupted_quote)).not.toBe(
      normalizeWhitespace(seeded.report.real_quote)
    );
  });

  it('running the seeded compose drops exactly one claim — the seeded corrupted one — and renders the real report', () => {
    const result = runCheck({ compose: seeded.compose, store });
    expect(result.drops).toHaveLength(1);
    expect(result.drops[0].source).toBe(seeded.report.source);
    expect(result.drops[0].reason).toMatch(/word for word/);
    const card = result.cards.find((c) => c.service === seeded.service);
    expect(card).toBeTruthy();
    expect(card!.findings).toHaveLength(1);
    expect(card!.findings[0].quote).toBe(seeded.report.real_quote);
    // the corrupted text never renders anywhere on the card
    expect(JSON.stringify(card)).not.toContain('returns HTTP 404');
  });
});
