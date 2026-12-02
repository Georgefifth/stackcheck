/*
 * Deterministic server pipeline: compose parsing, version matching,
 * quote-or-drop verification and card assembly.
 *
 * Findings semantics are the ones in contracts/slice.md and project/claims.md.
 * Nothing here invents report data: every rendered quote is checked against the
 * stored raw source before it can render.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import YAML from "yaml";

const here = path.dirname(fileURLToPath(import.meta.url));
export const AS_OF = "2026-12-02";
export const QUOTE_RULE =
  "Every claim shown here matches a real issue word for word: a quote is kept only if it is a contiguous substring of the stored raw source text after whitespace runs are collapsed to single spaces.";
export const BAD_INPUT_MESSAGE = "Paste a docker compose file — the part with image: lines";
export const UNPINNED_MESSAGE =
  "No exact version pinned — use an exact tag like 1.2.3 after the image name to check reports";
const ROLLING_TAGS = new Set(["latest", "main", "master", "stable", "edge", "nightly", "develop", "current", "release", "trunk", "test"]);

let cachedStore = null;
export function loadStore() {
  if (!cachedStore) {
    cachedStore = JSON.parse(fs.readFileSync(path.join(here, "fixtures", "store.json"), "utf8"));
  }
  return cachedStore;
}

export function normalizeWhitespace(text) {
  return String(text ?? "").replace(/\s+/g, " ").trim();
}

export function quoteMatches(sourceText, quote) {
  const needle = normalizeWhitespace(quote);
  if (!needle) return false;
  return normalizeWhitespace(sourceText).includes(needle);
}

/*
 * gateClaims is the quote-or-drop gate. Each claim carries the source text it
 * must match. Returns the accepted claims and the number actually dropped.
 */
export function gateClaims(sourceText, claims) {
  const accepted = [];
  let dropped = 0;
  for (const claim of claims) {
    const source = claim.source_text ?? sourceText;
    if (quoteMatches(source, claim.quote)) accepted.push(claim);
    else dropped += 1;
  }
  return { accepted, dropped };
}

export function compareVersions(a, b) {
  const split = (value) =>
    String(value ?? "")
      .trim()
      .replace(/^v/i, "")
      .split(/[.+-]/)
      .filter((part) => part !== "");
  const left = split(a);
  const right = split(b);
  const length = Math.max(left.length, right.length);
  for (let i = 0; i < length; i += 1) {
    const l = left[i] ?? "0";
    const r = right[i] ?? "0";
    const ln = Number(l);
    const rn = Number(r);
    const lNum = Number.isFinite(ln) && /^\d+$/.test(l);
    const rNum = Number.isFinite(rn) && /^\d+$/.test(r);
    if (lNum && rNum) {
      if (ln !== rn) return ln < rn ? -1 : 1;
    } else if (!lNum && !rNum) {
      if (l !== r) return l < r ? -1 : 1;
    } else {
      // A numeric release segment is newer than a pre-release text segment.
      return lNum ? 1 : -1;
    }
  }
  return 0;
}

export function parseImage(image) {
  const text = String(image ?? "").trim();
  if (!text) return { repository: "", tag: null };
  // A digest is not a version: `name:9@sha256:...` checks `9`, `name@sha256:...`
  // has no version at all.
  const at = text.indexOf("@");
  const withoutDigest = at >= 0 ? text.slice(0, at) : text;
  const lastSlash = withoutDigest.lastIndexOf("/");
  // The tag separator is the first ":" after the name — NOT the last ":" in the
  // string: a compose variable like ${IMMICH_VERSION:-release} contains colons.
  const separator = withoutDigest.indexOf(":", lastSlash + 1);
  let repository = withoutDigest;
  let tag = null;
  if (separator >= 0) {
    repository = withoutDigest.slice(0, separator);
    tag = withoutDigest.slice(separator + 1) || null;
  }
  // Only concrete tags can be version-matched: a rolling alias or a compose
  // variable (`${IMMICH_VERSION:-release}`) names no exact version to check.
  if (tag && (tag.includes("$") || ROLLING_TAGS.has(tag.toLowerCase()))) tag = null;
  return { repository, tag };
}

export function parseCompose(text) {
  if (!String(text ?? "").trim()) {
    return { error: BAD_INPUT_MESSAGE, services: [] };
  }
  let document;
  try {
    document = YAML.parse(String(text));
  } catch {
    return { error: BAD_INPUT_MESSAGE, services: [] };
  }
  if (!document || typeof document !== "object" || !document.services || typeof document.services !== "object") {
    return { error: BAD_INPUT_MESSAGE, services: [] };
  }
  const services = [];
  for (const [name, value] of Object.entries(document.services)) {
    if (!value || typeof value !== "object") continue;
    const rawImage = value.image;
    if (typeof rawImage !== "string" || !rawImage.trim()) continue;
    // Only exact pins are checked: an untagged latest cannot be version-matched.
    const { repository, tag } = parseImage(rawImage);
    services.push({ name, image: rawImage.trim(), repository, tag });
  }
  if (!services.length) return { error: BAD_INPUT_MESSAGE, services: [] };
  return { services };
}

function resolveData(store, repository) {
  if (store.services[repository]) return store.services[repository];
  // Image name aliases that appear in the committed manifests.
  const aliases = {
    "immich-app/immich-server": "ghcr.io/immich-app/immich-server",
    "paperless-ngx/paperless-ngx": "ghcr.io/paperless-ngx/paperless-ngx",
  };
  const key = aliases[repository];
  return key ? store.services[key] : null;
}

function reportIsVersionMatched(report, pinned, coveredUntil) {
  if (report.deliberately_out_of_range) return true;
  if (!pinned || !coveredUntil) return false;
  return compareVersions(report.affected_version, pinned) > 0 && compareVersions(report.affected_version, coveredUntil) <= 0;
}

function classify(report) {
  const labels = (report.issue?.labels || []).map((label) => String(label).toLowerCase());
  const rejected =
    labels.includes("not a bug") ||
    labels.includes("not planned") ||
    report.issue?.state_reason === "not_planned" ||
    report.verdict?.kind === "rejected";
  if (rejected) return "weak";
  if (report.deliberately_out_of_range) return "weak";
  if (report.verdict?.kind === "dispute") return "dispute";
  return report.classification === "weak" ? "weak" : report.classification || "finding";
}

function verdictFor(report) {
  if (report.verdict?.kind === "rejected") {
    return {
      kind: "rejected",
      line: report.verdict.line,
      quote: report.verdict.quote || null,
      state: report.verdict.state,
      state_reason: report.verdict.state_reason,
      labels: report.verdict.labels || [],
      source: report.verdict.source || report.issue.url,
    };
  }
  if (report.verdict?.kind === "dispute") {
    return {
      kind: "dispute",
      line: "maintainers and reporters disagree here",
      reporter: report.verdict.reporter,
      maintainer: report.verdict.maintainer,
    };
  }
  if (report.verdict?.kind === "closed") {
    return { kind: "closed", line: report.verdict.line, source: report.verdict.source || report.issue.url };
  }
  return { kind: "none", line: "no maintainer verdict yet" };
}

function gateReport(report) {
  const mainSource = report.quote.kind === "issue title" ? report.raw_title : report.raw_text;
  const claims = [
    { quote: report.quote.text, source_text: mainSource, kind: "main" },
    ...report.supporting_quotes.map((quote) => ({
      quote: quote.text,
      source_text: quote.raw_text,
      kind: "supporting",
    })),
  ];
  const main = gateClaims(mainSource, claims);
  if (main.accepted.length !== claims.length) {
    return { accepted: false, dropped: main.dropped, related: [] };
  }
  const related = [];
  let dropped = main.dropped;
  for (const item of report.related || []) {
    const source = item.quote.raw_text ?? "";
    if (quoteMatches(source, item.quote.text)) related.push(item);
    else dropped += 1;
  }
  return { accepted: true, dropped, related };
}

function publicReport(report, related) {
  const classification = classify(report);
  return {
    id: report.id,
    service: report.service,
    issue: report.issue,
    quote: report.quote,
    supporting_quotes: report.supporting_quotes,
    related,
    affected_version: report.affected_version,
    count: report.count,
    count_label: report.count_label,
    symptom: report.symptom,
    classification,
    verdict: verdictFor(report),
    re_pin: report.re_pin || null,
    release_notes: report.release_notes || null,
  };
}

function buildCard(store, pin) {
  const card = {
    service: pin.name,
    image: pin.image,
    repository: pin.repository,
    pinned: pin.tag,
    repo: null,
    status: "uncached",
    message: "No saved reports for this service yet",
    confirmed_count: 0,
    weak_count: 0,
    count_label: null,
    confirmed: [],
    weak: [],
    drop_count: 0,
  };
  if (!pin.tag) {
    card.status = "unpinned";
    card.message = UNPINNED_MESSAGE;
    card.drop_count = 0;
    return card;
  }
  const data = resolveData(store, pin.repository);
  if (!data) {
    // Unknown service: honestly absent, never an invented finding.
    return card;
  }
  card.repo = data.repo;
  const matched = data.reports.filter((report) => reportIsVersionMatched(report, pin.tag, data.covered_until));
  let dropped = 0;
  const confirmed = [];
  const weak = [];

  for (const report of matched) {
    const gate = gateReport(report);
    dropped += gate.dropped;
    if (!gate.accepted) continue;
    const shaped = publicReport(report, gate.related);
    // The re-pin step must name the tag the user actually has pinned — their
    // compose is the truth, not the fixture store's own example pin.
    if (shaped.re_pin && report.pin_image && report.pin_image !== `${pin.repository}:${pin.tag}`) {
      shaped.re_pin = shaped.re_pin.split(report.pin_image).join(`${pin.repository}:${pin.tag}`);
    }
    if (shaped.classification === "weak") weak.push(shaped);
    else confirmed.push(shaped);
  }

  for (const claim of data.extra_claims || []) {
    const matchedReport = matched.some((report) => report.id === claim.report_id);
    if (!matchedReport) continue;
    const gate = gateClaims(claim.source_text, [{ quote: claim.quote }]);
    dropped += gate.dropped;
  }

  card.drop_count = dropped;
  card.confirmed = confirmed;
  card.weak = weak;
  card.confirmed_count = confirmed.reduce((sum, report) => sum + report.count, 0);
  card.weak_count = weak.reduce((sum, report) => sum + report.count, 0);
  if (confirmed.length) {
    card.status = confirmed.some((report) => report.classification === "dispute") ? "dispute" : "finding";
    card.count_label = `${card.confirmed_count} user${card.confirmed_count === 1 ? "" : "s"} reported`;
    card.message = null;
  } else if (weak.length) {
    card.status = "weak";
    card.count_label = `${weak.length} report${weak.length === 1 ? "" : "s"}, not confirmed`;
    card.message = null;
  } else {
    card.status = "none";
    if (data.covered_until && compareVersions(pin.tag, data.covered_until) >= 0) {
      card.message = `No reports for this upgrade. The newest saved report is for ${data.covered_until}.`;
    } else if (data.covered_until) {
      card.message = `No reports for this upgrade. Saved reports cover ${pin.tag} to ${data.covered_until}.`;
    } else {
      card.message = "No reports for this upgrade.";
    }
  }
  return card;
}

function riskRank(card) {
  if (card.status === "dispute") return 40;
  if (card.status === "finding") return 30 + Math.min(card.confirmed_count, 9);
  if (card.status === "weak") return 20;
  if (card.status === "none") return 10;
  return 0;
}

export function summarizeCards(cards, asOf = AS_OF) {
  const dropCount = cards.reduce((sum, card) => sum + card.drop_count, 0);
  const confirmedCards = cards.filter((card) => card.confirmed_count > 0).length;
  const weakOnlyCards = cards.filter((card) => card.confirmed_count === 0 && card.weak.length > 0).length;
  const serviceWord = cards.length === 1 ? "service" : "services";
  return {
    as_of: asOf,
    summary: {
      services: cards.length,
      confirmed_cards: confirmedCards,
      weak_only_cards: weakOnlyCards,
      cards_with_reports: confirmedCards,
      drop_count: dropCount,
      text: `Checked ${cards.length} ${serviceWord} — ${confirmedCards} with reports`,
      nothing_reported: confirmedCards === 0,
    },
    drop_count: dropCount,
  };
}

export function runCheck(composeText, options = {}) {
  const store = options.store || loadStore();
  const parsed = parseCompose(composeText);
  if (parsed.error) {
    return { error: parsed.error, bad_input: true, as_of: AS_OF, quote_rule: QUOTE_RULE };
  }
  const cards = parsed.services.map((pin) => buildCard(store, pin));
  return {
    ...summarizeCards(cards),
    mode: "cached",
    quote_rule: QUOTE_RULE,
    cards,
  };
}

export function sortByRisk(cards) {
  return [...cards].sort((a, b) => riskRank(b) - riskRank(a));
}

export function composeHash(composeText) {
  return crypto.createHash("sha256").update(String(composeText)).digest("hex").slice(0, 24);
}
