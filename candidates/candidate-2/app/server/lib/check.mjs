// STACKCHECK check pipeline — pure, deterministic, no I/O. Shared by the
// Express server and the vitest suites. Everything here runs whether or not an
// LLM key or a GitHub token is configured: the judged path is this module plus
// the generated fixture store only.
import { parse as parseYaml } from 'yaml';

// ---- Quote matching rule (project/claims.md Definitions) --------------------
// A rendered quote must be a contiguous substring of the stored raw source text
// (issue body, issue title, or issue comment) after both sides have whitespace
// runs collapsed to single spaces.
export function normalizeWhitespace(s) {
  return String(s).replace(/\s+/g, ' ').trim();
}
export function quoteMatches(quote, rawSource) {
  if (typeof quote !== 'string' || !quote.trim()) return false;
  if (typeof rawSource !== 'string' || !rawSource.trim()) return false;
  return normalizeWhitespace(rawSource).includes(normalizeWhitespace(quote));
}

// ---- Compose image-pin parsing ----------------------------------------------
// Handles `repo/name:tag`, `repo/name` and `registry/repo/name:tag` forms with
// an exact pinned tag. Uses the yaml library over the whole file, not regex.
export function parsePins(composeText) {
  let doc;
  try {
    doc = parseYaml(composeText);
  } catch {
    return [];
  }
  const services = doc && typeof doc === 'object' ? doc.services : null;
  if (!services || typeof services !== 'object') return [];
  const pins = [];
  for (const [name, cfg] of Object.entries(services)) {
    const image = cfg && typeof cfg === 'object' ? cfg.image : null;
    if (typeof image !== 'string' || !image.trim()) continue;
    pins.push({ service: name, image: image.trim(), ...splitImage(image.trim()) });
  }
  return pins;
}

export function splitImage(image) {
  // registry = first path segment when it looks like a host (has a dot, a port
  // or is localhost), e.g. ghcr.io/immich-app/immich-server:v3.1.0
  const segs = String(image).split('/');
  let registry = null;
  if (segs.length >= 2 && (segs[0].includes('.') || segs[0].includes(':') || segs[0] === 'localhost')) {
    registry = segs[0];
    segs.shift();
  }
  const name = segs.pop();
  const colon = name.lastIndexOf(':');
  const tag = colon === -1 ? 'latest' : name.slice(colon + 1);
  const nameNoTag = colon === -1 ? name : name.slice(0, colon);
  // repo excludes the registry host but keeps the org:
  // ghcr.io/immich-app/immich-server -> immich-app/immich-server
  const repo = segs.length ? segs.join('/') + '/' + nameNoTag : nameNoTag;
  return { registry, repo, tag };
}

// ---- Version rules -----------------------------------------------------------
// Tags like 12.3, v3.1.0, 1.26.0 compare numerically; a leading v is ignored.
export function compareVersions(a, b) {
  const pa = String(a).replace(/^v/, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b).replace(/^v/, '').split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d !== 0) return d < 0 ? -1 : 1;
  }
  return 0;
}

// Findings semantics (contracts/slice.md Scope): a report is version-matched
// when its affected version is NEWER than the pinned tag and within the
// pinned-to-newest-covered range. Never repo-wide.
export function isVersionMatched(affectedVersion, pinnedTag, coveredUntil) {
  return compareVersions(affectedVersion, pinnedTag) > 0 && compareVersions(affectedVersion, coveredUntil) <= 0;
}

// ---- Classification ----------------------------------------------------------
// finding             -> confirmed break, counts
// disputed            -> maintainers and reporters disagree, counts
// rejected            -> maintainer-rejected weak signal, NEVER counts
//                        (renders even when out of range, per the contract's
//                        deliberately-included out-of-range fixture)
export function classifyReport(report) {
  if (report.classification === 'rejected') return 'weak-signal';
  if (report.classification === 'disputed') return 'disputed';
  return 'finding';
}

// ---- The gate ------------------------------------------------------------------
// Every candidate claim must pass quoteMatches against its stored raw source or
// it is dropped and counted. The gate is deterministic and always runs.
function gateReport(report, drops) {
  const ok =
    quoteMatches(report.quote, report.rawSource) &&
    (report.confirmations || []).every((c) => quoteMatches(c.quote, c.rawSource)) &&
    (report.related || []).every((r) => quoteMatches(r.quote, r.rawSource)) &&
    (!report.sides || (quoteMatches(report.sides.reporter.quote, report.sides.reporter.rawSource) && quoteMatches(report.sides.maintainer.quote, report.sides.maintainer.rawSource)));
  if (!ok) {
    drops.push({
      source: report.source,
      reason: 'quote not found word for word in the stored source text',
    });
    return false;
  }
  return true;
}

function publicQuote(q) {
  // Never ship rawSource blobs to the client: the client re-verifies against
  // the API endpoint instead. Ship only what the card renders.
  const { rawSource, ...rest } = q;
  return rest;
}

function toCardReport(report, drops) {
  if (!gateReport(report, drops)) return null;
  return {
    id: report.id,
    source: report.source,
    title: report.title,
    reporter: report.reporter,
    affectedVersion: report.affectedVersion,
    classification: report.classification,
    rendered: classifyReport(report),
    symptom: report.symptom || null,
    quote: report.quote,
    quoteKind: report.quoteKind,
    countedAccounts: [...new Set(report.countedAccounts || [])],
    confirmations: (report.confirmations || []).map(publicQuote),
    related: (report.related || []).map(publicQuote),
    sides: report.sides
      ? {
          reporter: publicQuote(report.sides.reporter),
          maintainer: publicQuote(report.sides.maintainer),
        }
      : null,
    verdict: report.verdict ? publicQuote(report.verdict) : { text: 'no maintainer verdict yet' },
  };
}

// ---- Check runner ---------------------------------------------------------------
// store: the generated server/fixtures/store.json shape. candidatesForPin may
// be injected by the live/LLM paths; the cached path resolves from the store.
export function runCheck({ compose, store, extraCandidates = undefined }) {
  const pins = parsePins(compose);
  const drops = [];
  // Services are matched by their docker image path (gitea/gitea) and by their
  // GitHub repo (go-gitea/gitea) — the two differ for several projects.
  const repoIndex = {};
  for (const [key, entry] of Object.entries(store.services)) {
    repoIndex[entry.repo] = entry;
    const imageRepo = splitImage(key).repo;
    if (!repoIndex[imageRepo]) repoIndex[imageRepo] = entry;
  }

  const cards = pins.map((pin) => {
    const entry = repoIndex[pin.repo];
    if (!entry) {
      return {
        service: pin.service,
        image: pin.image,
        pinnedTag: pin.tag,
        repo: pin.repo,
        known: false,
        noReportsForUpgrade: false,
        message: 'No saved reports for this service yet',
        findings: [],
        weakSignals: [],
        releaseNotes: null,
        rePin: null,
      };
    }

    const candidates = [...entry.reports];
    // The gate self-test seed: one deliberately corrupted claim stored beside
    // the real grafana report. The gate evaluates it like any candidate and
    // must drop it, so the drop counter on every grafana check is a real gate
    // decision, never a constant.
    if (entry.seededCorruptedClaim) {
      candidates.push({ ...entry.seededCorruptedClaim, classification: 'seeded-corrupted' });
    }
    if (extraCandidates && extraCandidates[pin.repo]) {
      candidates.push(...extraCandidates[pin.repo]);
    }

    const findings = [];
    const weakSignals = [];
    for (const report of candidates) {
      const gated = toCardReport(report, drops);
      if (!gated) continue;
      if (gated.rendered === 'weak-signal') {
        weakSignals.push(gated);
        continue;
      }
      // Findings and disputes must be version-matched; out-of-range reports
      // render nothing (they are not gate drops — the gate only judges quotes).
      if (!isVersionMatched(report.affectedVersion, pin.tag, entry.coveredUntil)) {
        continue;
      }
      findings.push(gated);
    }

    const countedAccounts = new Set();
    for (const f of findings) for (const a of f.countedAccounts) countedAccounts.add(a);
    const count = countedAccounts.size;
    const symptom = findings.length ? findings[0].symptom : null;

    return {
      service: pin.service,
      image: pin.image,
      pinnedTag: pin.tag,
      repo: pin.repo,
      known: true,
      coveredUntil: entry.coveredUntil,
      noReportsForUpgrade: findings.length === 0 && weakSignals.length === 0,
      message:
        findings.length === 0 && weakSignals.length === 0
          ? 'Nothing reported for these versions'
          : null,
      countLabel: count === 1 ? '1 user reported' : count + ' users reported',
      symptom,
      findings: findings.map((f) => ({ ...f, countLabel: f.countLabel || (f.countedAccounts.length === 1 ? '1 user reported' : f.countedAccounts.length + ' users reported') })),
      weakSignals: weakSignals.map((w) => ({ ...w, countLabel: w.countLabel || (w.countedAccounts.length === 1 ? '1 user reported' : w.countedAccounts.length + ' users reported') })),
      releaseNotes: entry.releaseNotes,
      rePin: findings.length > 0 ? entry.rePin : null,
    };
  });

  const withReports = cards.filter((c) => c.findings.length > 0).length;
  return {
    asOf: store.asOf,
    dataSource: 'cached',
    summary: { services: cards.length, withReports },
    cards,
    drops,
    quoteRule:
      'Every claim shown here matches a real issue word for word: a rendered quote must be a contiguous substring of its stored source text (issue body, issue title or issue comment) after collapsing whitespace runs. Claims that fail are dropped, never reworded.',
  };
}
