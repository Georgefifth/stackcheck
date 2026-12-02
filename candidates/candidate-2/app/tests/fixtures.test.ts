import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml } from 'yaml';
import { quoteMatches, runCheck } from '../server/lib/check.mjs';

const appRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const evidenceDir = path.join(appRoot, '..', 'evidence');
const store = JSON.parse(
  fs.readFileSync(path.join(appRoot, 'server', 'fixtures', 'store.json'), 'utf8')
);

function parseManifest(rel: string): any {
  const text = fs.readFileSync(path.join(evidenceDir, rel), 'utf8');
  const lines = text.split('\n');
  const start = lines.findIndex((l) => /^(compose|services|report|expected):/.test(l));
  // The manifests carry prose annotations (non-YAML lines) before the first
  // top-level key and inside expected_card values; parse only machine data.
  const kept = lines.slice(start).filter((l) => !/^\s*expected_card:/.test(l));
  return parseYaml(kept.join('\n'));
}

describe('generated fixture store', () => {
  it('every stored quote is a contiguous substring of its raw source after whitespace normalization', () => {
    const checked: Array<[string, string]> = [];
    for (const entry of Object.values<any>(store.services)) {
      for (const r of entry.reports) {
        checked.push([r.quote, r.rawSource]);
        for (const c of r.confirmations || []) checked.push([c.quote, (c as any).rawSource]);
        for (const rel of r.related || []) checked.push([rel.quote, (rel as any).rawSource]);
        if (r.sides) {
          checked.push([r.sides.reporter.quote, (r.sides.reporter as any).rawSource]);
          checked.push([r.sides.maintainer.quote, (r.sides.maintainer as any).rawSource]);
        }
        if (r.verdict && (r.verdict as any).quote) {
          checked.push([r.verdict.quote, (r.verdict as any).rawSource]);
        }
      }
      if (entry.releaseNotes && entry.releaseNotes.excerpt) {
        checked.push([entry.releaseNotes.excerpt, entry.releaseNotes.excerpt]);
      }
    }
    // 7 reports + 1 confirmation + 1 related + 2 dispute sides + 1 maintainer
    // quote + 1 release-notes excerpt = 13 stored quotes (the generator
    // additionally verifies the gate self-test's real quote).
    expect(checked.length).toBe(13);
    for (const [quote, raw] of checked) {
      expect(quoteMatches(quote, raw)).toBe(true);
    }
  });

  it('the counting rule yields exactly 2 distinct accounts for the jellyfin report', () => {
    const jellyfin = store.services['jellyfin/jellyfin:12.3'].reports[0];
    expect([...new Set(jellyfin.countedAccounts)]).toHaveLength(2);
    expect(jellyfin.countedAccounts).toContain(jellyfin.reporter);
    expect(jellyfin.confirmations).toHaveLength(1);
    expect(jellyfin.confirmations[0].quote).toBe('I can confirm this.');
    // the VA-API-to-AMF variant is related, never counted
    expect(jellyfin.related).toHaveLength(1);
  });

  it('the paperless reports classify as maintainer-rejected weak signals, never findings', () => {
    const paperless = store.services['ghcr.io/paperless-ngx/paperless-ngx:3.3.0'];
    expect(paperless.reports.map((r: any) => r.classification)).toEqual(['rejected', 'rejected']);
    const result = runCheck({ compose: store.representativeCompose, store });
    const card = result.cards.find((c: any) => c.service === 'paperless-ngx')!;
    expect(card.findings).toHaveLength(0);
    expect(card.weakSignals).toHaveLength(2);
    expect(card.weakSignals.map((w: any) => w.verdict.text)).toEqual([
      'maintainers could not reproduce this and closed it as not a bug',
      'maintainers classified this as a user configuration error',
    ]);
  });

  it('the committed representative manifest expectation holds: 4 cards with confirmed findings', () => {
    const manifest = parseManifest('representative-stack.yml');
    const result = runCheck({ compose: store.representativeCompose, store });
    expect(result.summary.services).toBe(manifest.expected_summary.cards);
    expect(result.summary.withReports).toBe(manifest.expected_summary.cards_with_confirmed_findings);
    expect(
      result.cards
        .filter((c: any) => c.findings.length > 0)
        .map((c: any) => c.service)
        .join(', ')
    ).toBe(String(manifest.expected_summary.cards_with_confirmed_findings_names));
  });

  it('the example manifest expectation holds: 5 cards, 2 with reports', () => {
    const manifest = parseManifest('example-stack.yml');
    const result = runCheck({ compose: store.exampleCompose, store });
    expect(result.summary.services).toBe(manifest.expected_summary.cards);
    expect(result.summary.withReports).toBe(manifest.expected_summary.cards_with_findings);
    expect(
      result.cards
        .filter((c: any) => c.findings.length > 0)
        .map((c: any) => c.service)
        .join(', ')
    ).toBe(String(manifest.expected_summary.cards_with_findings_names));
  });
});
