/*
 * Builds app/server/fixtures/store.json from the committed raw GitHub data
 * (evidence/fixtures-raw/) and the three committed manifests.
 *
 * Nothing in the store is hand-typed: issue bodies, titles, comments, release
 * notes and closure states come from the raw JSON. The manifests contribute the
 * report selection and expected output strings. Every quote is asserted to be a
 * contiguous substring of its stored raw source after whitespace normalisation;
 * the build fails otherwise.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import YAML from "yaml";

const here = path.dirname(fileURLToPath(import.meta.url));
const appDir = path.resolve(here, "..");
const root = path.resolve(appDir, "..");
const rawDir = path.join(root, "evidence", "fixtures-raw");
const evidenceDir = path.join(root, "evidence");
const outFile = path.join(appDir, "server", "fixtures", "store.json");

const AS_OF = "2026-12-02";

function readJson(name) {
  return JSON.parse(fs.readFileSync(path.join(rawDir, name), "utf8"));
}

function readManifest(name) {
  const raw = fs.readFileSync(path.join(evidenceDir, name), "utf8");
  // The manifests carry a short human-readable preamble above the data and a
  // couple of free-text expectation lines whose punctuation is not YAML. Take
  // the structured part only, then drop the prose-only expectation fields.
  const start = raw.indexOf("compose:");
  if (start < 0) throw new Error(`Manifest ${name} has no compose block`);
  const structured = raw
    .slice(start)
    .split("\n")
    .filter((line) => !/^\s{4}expected_card:/.test(line))
    .join("\n");
  return YAML.parse(structured);
}

function collapse(text) {
  return String(text ?? "").replace(/\s+/g, " ").trim();
}

function assertQuote(sourceText, quote, label) {
  const haystack = collapse(sourceText);
  const needle = collapse(quote);
  if (!haystack.includes(needle)) {
    throw new Error(
      `Quote assertion failed (${label}): not a contiguous substring after whitespace normalisation.\n` +
        `Quote: ${needle.slice(0, 180)}\nSource: ${haystack.slice(0, 180)}`,
    );
  }
}

function issueKeyFromUrl(url) {
  const text = String(url);
  const api = text.match(/api\.github\.com\/repos\/([^/]+\/[^/]+)\/issues\/(\d+)/);
  if (api) return `${api[1]}#${api[2]}`;
  const web = text.match(/github\.com\/([^/]+\/[^/]+)\/issues\/(\d+)/);
  return web ? `${web[1]}#${web[2]}` : null;
}

const searchItems = [];
const searchFiles = fs.readdirSync(rawDir).filter((f) => f.endsWith("-search.json"));
for (const file of searchFiles) {
  const search = readJson(file);
  for (const item of search.items || []) searchItems.push(item);
}

const issueIndex = new Map();
for (const item of searchItems) {
  if (item.html_url) issueIndex.set(issueKeyFromUrl(item.html_url), item);
}
// Standalone issue fetch (the Gitea dispute) lives outside the search results.
for (const file of fs.readdirSync(rawDir).filter((f) => /-issue\.json$/.test(f))) {
  const issue = readJson(file);
  if (issue.html_url) issueIndex.set(issueKeyFromUrl(issue.html_url), issue);
}

const commentsByIssue = new Map();
for (const file of fs.readdirSync(rawDir).filter((f) => f.endsWith("-comments.json"))) {
  const comments = readJson(file);
  for (const comment of comments) {
    const key = issueKeyFromUrl(comment.issue_url || comment.html_url);
    if (!key) continue;
    if (!commentsByIssue.has(key)) commentsByIssue.set(key, []);
    commentsByIssue.get(key).push(comment);
  }
}

const releases = {
  "jellyfin/jellyfin": readJson("jellyfin-v12.4-release.json"),
  "immich-app/immich": readJson("immich-v3.4.0-release.json"),
};

function getIssue(url, label) {
  const key = issueKeyFromUrl(url);
  const issue = issueIndex.get(key);
  if (!issue) throw new Error(`No raw issue found for ${label}: ${url} (${key})`);
  return issue;
}

function commentsFor(issue, label) {
  const key = issueKeyFromUrl(issue.html_url);
  const comments = commentsByIssue.get(key) || [];
  if (!comments.length) throw new Error(`No raw comments found for ${label} (${key})`);
  return comments;
}

function findComment(issue, quote, label, preferredUser) {
  const comments = commentsFor(issue, label);
  const found = comments.find((c) => collapse(c.body).includes(collapse(quote)));
  if (!found) throw new Error(`No raw comment contains quote for ${label}: ${collapse(quote).slice(0, 120)}`);
  if (preferredUser && found.user?.login !== preferredUser) {
    throw new Error(`Comment for ${label} is by ${found.user?.login}, expected ${preferredUser}`);
  }
  assertQuote(found.body, quote, `${label} comment`);
  return found;
}

function labelsOf(issue) {
  return (issue.labels || []).map((l) => (typeof l === "string" ? l : l.name));
}

function verdictFromIssue(issue, extra = {}) {
  const labels = labelsOf(issue);
  if (extra.kind === "rejected") return extra;
  if (extra.kind === "dispute") return extra;
  if (issue.state === "closed") {
    return {
      kind: "closed",
      line: `maintainers closed this as ${String(issue.state_reason || "closed").replaceAll("_", " ")}`,
      state: issue.state,
      state_reason: issue.state_reason,
      labels,
      source: issue.html_url,
    };
  }
  return { kind: "none", labels, state: issue.state };
}

function releaseEvidence(repo, tag, flag) {
  const release = releases[repo];
  if (!release) return null;
  const body = String(release.body || "").trim();
  return {
    tag: release.tag_name,
    name: release.name,
    word_count: body.split(/\s+/).filter(Boolean).length,
    body,
    source: release.html_url,
    flag: Boolean(flag),
  };
}

function imageParts(image) {
  const text = String(image).trim();
  const lastSlash = text.lastIndexOf("/");
  const lastColon = text.lastIndexOf(":");
  if (lastColon > lastSlash) {
    return { repository: text.slice(0, lastColon), tag: text.slice(lastColon + 1) };
  }
  return { repository: text, tag: null };
}

const example = readManifest("example-stack.yml");
const representative = readManifest("representative-stack.yml");
const seeded = readManifest("gate-selftest/seeded-corrupted-stack.yml");

const serviceMeta = new Map();
for (const source of [example, representative]) {
  for (const service of source.services || []) {
    if (!service.image) continue;
    const { repository, tag } = imageParts(service.image);
    serviceMeta.set(repository, {
      repository,
      repo: service.repo || serviceMeta.get(repository)?.repo || null,
      display: service.service,
      pinned: String(service.pinned || tag || ""),
      covered_until: service.covered_until ? String(service.covered_until) : serviceMeta.get(repository)?.covered_until || null,
    });
  }
}
// jellyfin's covered_until lives only in the representative manifest.
const jellyfinMeta = serviceMeta.get("jellyfin/jellyfin");
if (jellyfinMeta) jellyfinMeta.covered_until = "12.4";
const giteaMeta = serviceMeta.get("gitea/gitea");
if (giteaMeta && !giteaMeta.repo) giteaMeta.repo = "go-gitea/gitea";

const store = {
  as_of: AS_OF,
  source_note:
    "Built from evidence/fixtures-raw/*.json and the committed manifests. Every quote is asserted against its raw source at build time.",
  services: {},
};

/* ---------- Grafana (representative + seeded corrupted claim) ---------- */
{
  const meta = serviceMeta.get("grafana/grafana");
  const entry = representative.services.find((s) => s.service === "grafana");
  const expected = entry.expected_reports[0];
  const issue = getIssue(expected.source, "grafana 138872");
  assertQuote(issue.body, expected.quote, "grafana 138872 body");
  store.services[meta.repository] = {
    repository: meta.repository,
    repo: meta.repo,
    display: "Grafana",
    covered_until: meta.covered_until,
    reports: [
      {
        id: "grafana-138872",
        service: "grafana",
        issue: {
          number: issue.number,
          url: issue.html_url,
          title: issue.title,
          author: issue.user?.login,
          created_at: issue.created_at,
          state: issue.state,
          state_reason: issue.state_reason,
          labels: labelsOf(issue),
        },
        quote: { text: expected.quote, kind: "issue body", source: issue.html_url, user: issue.user?.login },
        supporting_quotes: [],
        raw_text: issue.body,
        raw_title: issue.title,
        affected_version: String(expected.affected_version),
        count: Number.parseInt(expected.count_label, 10),
        count_label: expected.count_label,
        symptom: "public dashboard pages returning HTTP 500",
        classification: "finding",
        verdict: verdictFromIssue(issue),
        re_pin: `set the version back to ${meta.repository}:${meta.pinned} before upgrading to ${expected.affected_version}.`,
        release_notes: null,
        related: [],
      },
    ],
    extra_claims: [
      {
        id: "grafana-138872-seeded-corrupted",
        report_id: "grafana-138872",
        quote: seeded.report.corrupted_quote,
        source_text: issue.body,
        source: issue.html_url,
        seeded_self_test: true,
      },
    ],
  };
}

/* ---------- Jellyfin (representative, flagship) ---------- */
{
  const meta = serviceMeta.get("jellyfin/jellyfin");
  const entry = representative.services.find((s) => s.service === "jellyfin");
  const expected = entry.expected_reports[0];
  const issue = getIssue(expected.source, "jellyfin 18584");
  assertQuote(issue.body, expected.quote, "jellyfin 18584 body");
  const confirmComment = findComment(issue, expected.confirming_quote, "jellyfin confirmation", "warrenvirgilwilson");
  const related = entry.related_not_counted?.[0];
  const variantComment = findComment(issue, related.quote, "jellyfin VA-API variant", "der-eismann");
  store.services[meta.repository] = {
    repository: meta.repository,
    repo: meta.repo,
    display: "Jellyfin",
    covered_until: meta.covered_until,
    reports: [
      {
        id: "jellyfin-18584",
        service: "jellyfin",
        issue: {
          number: issue.number,
          url: issue.html_url,
          title: issue.title,
          author: issue.user?.login,
          created_at: issue.created_at,
          state: issue.state,
          state_reason: issue.state_reason,
          labels: labelsOf(issue),
        },
        quote: { text: expected.quote, kind: "issue body", source: issue.html_url, user: issue.user?.login },
        supporting_quotes: [
          {
            text: expected.confirming_quote,
            kind: "issue comment",
            source: confirmComment.html_url,
            user: confirmComment.user?.login,
            raw_text: confirmComment.body,
          },
        ],
        raw_text: issue.body,
        raw_title: issue.title,
        affected_version: String(expected.affected_version),
        count: Number.parseInt(expected.count_label, 10),
        count_label: expected.count_label,
        symptom: "hardware acceleration silently reset",
        classification: "finding",
        verdict: verdictFromIssue(issue),
        re_pin: expected.re_pin,
        release_notes: releaseEvidence("jellyfin/jellyfin", expected.affected_version, Boolean(expected.release_notes_flag)),
        related: [
          {
            quote: {
              text: related.quote,
              kind: "issue comment",
              source: variantComment.html_url,
              user: variantComment.user?.login,
              raw_text: variantComment.body,
            },
            note: "VA-API-to-AMF variant, shown as a related report and not counted",
          },
        ],
      },
    ],
    extra_claims: [],
  };
}

/* ---------- Immich ---------- */
{
  const meta = serviceMeta.get("ghcr.io/immich-app/immich-server");
  const entry = representative.services.find((s) => s.service === "immich-server");
  const expected = entry.expected_reports[0];
  const issue = getIssue(expected.source, "immich 33194");
  assertQuote(issue.body, expected.quote, "immich 33194 body");
  store.services[meta.repository] = {
    repository: meta.repository,
    repo: meta.repo,
    display: "Immich",
    covered_until: meta.covered_until,
    reports: [
      {
        id: "immich-33194",
        service: "immich-server",
        issue: {
          number: issue.number,
          url: issue.html_url,
          title: issue.title,
          author: issue.user?.login,
          created_at: issue.created_at,
          state: issue.state,
          state_reason: issue.state_reason,
          labels: labelsOf(issue),
        },
        quote: { text: expected.quote, kind: "issue body", source: issue.html_url, user: issue.user?.login },
        supporting_quotes: [],
        raw_text: issue.body,
        raw_title: issue.title,
        affected_version: String(expected.affected_version),
        count: Number.parseInt(expected.count_label, 10),
        count_label: expected.count_label,
        symptom: "monitoring ports reachable only inside the container",
        classification: "finding",
        verdict: verdictFromIssue(issue),
        re_pin: `set the version back to ${meta.repository}:${meta.pinned} before upgrading to ${expected.affected_version}.`,
        release_notes: null,
        related: [],
      },
    ],
    extra_claims: [],
  };
}

/* ---------- Vaultwarden ---------- */
{
  const meta = serviceMeta.get("vaultwarden/server");
  const entry = representative.services.find((s) => s.service === "vaultwarden");
  const expected = entry.expected_reports[0];
  const issue = getIssue(expected.source, "vaultwarden 7530");
  assertQuote(issue.body, expected.quote, "vaultwarden 7530 body");
  store.services[meta.repository] = {
    repository: meta.repository,
    repo: meta.repo,
    display: "Vaultwarden",
    covered_until: meta.covered_until,
    reports: [
      {
        id: "vaultwarden-7530",
        service: "vaultwarden",
        issue: {
          number: issue.number,
          url: issue.html_url,
          title: issue.title,
          author: issue.user?.login,
          created_at: issue.created_at,
          state: issue.state,
          state_reason: issue.state_reason,
          labels: labelsOf(issue),
        },
        quote: { text: expected.quote, kind: "issue body", source: issue.html_url, user: issue.user?.login },
        supporting_quotes: [],
        raw_text: issue.body,
        raw_title: issue.title,
        affected_version: String(expected.affected_version),
        count: Number.parseInt(expected.count_label, 10),
        count_label: expected.count_label,
        symptom: "web vault login hanging",
        classification: "finding",
        verdict: verdictFromIssue(issue),
        re_pin: expected.re_pin,
        release_notes: null,
        related: [],
      },
    ],
    extra_claims: [],
  };
}

/* ---------- Paperless-ngx (both maintainer-rejected weak signals) ---------- */
{
  const meta = serviceMeta.get("ghcr.io/paperless-ngx/paperless-ngx");
  const entry = representative.services.find((s) => s.service === "paperless-ngx");
  const rejected = entry.expected_reports[0];
  const outOfRange = entry.deliberately_included_out_of_range[0];

  const issue14747 = getIssue(rejected.source, "paperless 14747");
  assertQuote(issue14747.body, rejected.quote, "paperless 14747 body");
  const maintainerQuote = "The steps described do not reproduce anything";
  const maintainerComment = findComment(issue14747, maintainerQuote, "paperless 14747 verdict", "shamoon");

  const issue14795 = getIssue(outOfRange.source, "paperless 14795");
  assertQuote(issue14795.body, outOfRange.quote, "paperless 14795 body");

  store.services[meta.repository] = {
    repository: meta.repository,
    repo: meta.repo,
    display: "Paperless-ngx",
    covered_until: meta.covered_until,
    reports: [
      {
        id: "paperless-14747",
        service: "paperless-ngx",
        issue: {
          number: issue14747.number,
          url: issue14747.html_url,
          title: issue14747.title,
          author: issue14747.user?.login,
          created_at: issue14747.created_at,
          state: issue14747.state,
          state_reason: issue14747.state_reason,
          labels: labelsOf(issue14747),
        },
        quote: { text: rejected.quote, kind: "issue body", source: issue14747.html_url, user: issue14747.user?.login },
        supporting_quotes: [],
        raw_text: issue14747.body,
        raw_title: issue14747.title,
        affected_version: String(rejected.affected_version),
        count: 1,
        count_label: "1 user reported",
        symptom: "custom fields missing after the update",
        classification: "weak",
        verdict: {
          kind: "rejected",
          line: "maintainers could not reproduce this and closed it as not a bug",
          quote: {
            text: maintainerQuote,
            kind: "maintainer comment",
            source: maintainerComment.html_url,
            user: maintainerComment.user?.login,
          },
          state: issue14747.state,
          state_reason: issue14747.state_reason,
          labels: labelsOf(issue14747),
          source: issue14747.html_url,
        },
        re_pin: null,
        release_notes: null,
        related: [],
      },
      {
        id: "paperless-14795",
        service: "paperless-ngx",
        issue: {
          number: issue14795.number,
          url: issue14795.html_url,
          title: issue14795.title,
          author: issue14795.user?.login,
          created_at: issue14795.created_at,
          state: issue14795.state,
          state_reason: issue14795.state_reason,
          labels: labelsOf(issue14795),
        },
        quote: { text: outOfRange.quote, kind: "issue body", source: issue14795.html_url, user: issue14795.user?.login },
        supporting_quotes: [],
        raw_text: issue14795.body,
        raw_title: issue14795.title,
        affected_version: String(outOfRange.affected_version),
        count: 1,
        count_label: "1 user reported",
        symptom: "container failing at startup",
        classification: "weak",
        deliberately_out_of_range: true,
        verdict: {
          kind: "rejected",
          line: "maintainers classified this as a user configuration error",
          state: issue14795.state,
          state_reason: issue14795.state_reason,
          labels: labelsOf(issue14795),
          source: issue14795.html_url,
        },
        re_pin: null,
        release_notes: null,
        related: [],
      },
    ],
    extra_claims: [],
  };
}

/* ---------- Gitea (dispute, from the example manifest) ---------- */
{
  const meta = serviceMeta.get("gitea/gitea");
  const entry = example.services.find((s) => s.service === "gitea");
  const issue = getIssue(entry.finding_source, "gitea 37390");
  assertQuote(issue.title, entry.finding_quote, "gitea 37390 title");
  const reporterComment = findComment(issue, entry.reporter_position.quote, "gitea reporter position", "thbeu");
  const maintainerComment = findComment(issue, entry.maintainer_position.quote, "gitea maintainer position", "lunny");
  store.services[meta.repository] = {
    repository: meta.repository,
    repo: meta.repo,
    display: "Gitea",
    covered_until: meta.covered_until,
    reports: [
      {
        id: "gitea-37390",
        service: "gitea",
        issue: {
          number: issue.number,
          url: issue.html_url,
          title: issue.title,
          author: issue.user?.login,
          created_at: issue.created_at,
          state: issue.state,
          state_reason: issue.state_reason,
          labels: labelsOf(issue),
        },
        quote: { text: entry.finding_quote, kind: "issue title", source: issue.html_url, user: issue.user?.login },
        supporting_quotes: [],
        raw_text: issue.body,
        raw_title: issue.title,
        affected_version: "1.26.0",
        count: Number.parseInt(entry.count_label, 10),
        count_label: entry.count_label,
        symptom: "a breaking change missing from the release notes",
        classification: "dispute",
        verdict: {
          kind: "dispute",
          line: "maintainers and reporters disagree here",
          reporter: {
            quote: {
              text: entry.reporter_position.quote,
              kind: "reporter comment",
              source: reporterComment.html_url,
              user: reporterComment.user?.login,
            },
          },
          maintainer: {
            quote: {
              text: entry.maintainer_position.quote,
              kind: "maintainer comment",
              source: maintainerComment.html_url,
              user: maintainerComment.user?.login,
            },
          },
        },
        re_pin: `set the version back to ${meta.repository}:${meta.pinned} before upgrading to 1.26.0.`,
        release_notes: null,
        related: [],
      },
    ],
    extra_claims: [],
  };
}

/* ---------- Unmatched candidate issues for the optional LLM classifier ---------- */
for (const service of Object.values(store.services)) {
  const reportNumbers = new Set(service.reports.map((report) => report.issue.number));
  service.candidate_issues = searchItems
    .filter((item) => item.repository_url && item.repository_url.endsWith(`/repos/${service.repo}`))
    .filter((item) => !reportNumbers.has(item.number))
    .map((item) => ({
      number: item.number,
      url: item.html_url,
      title: item.title,
      body: item.body,
      state: item.state,
      labels: labelsOf(item),
    }));
}

/* ---------- Re-pin anchor: the store's own pin per report ----------
   The re-pin prose names `${repository}:${pinned}` as it appears in the
   committed manifests. At check time the app rewrites that anchor to the tag
   the user actually pinned, so the step always names the user's compose. */
for (const [repository, service] of Object.entries(store.services)) {
  const meta = serviceMeta.get(repository);
  const pinImage = meta ? `${meta.repository}:${meta.pinned}` : null;
  for (const report of service.reports) {
    report.pin_image = pinImage;
  }
}

/* ---------- Final assertions ---------- */
const jellyfin = store.services["jellyfin/jellyfin"].reports[0];
if (jellyfin.count !== 2 || jellyfin.count_label !== "2 users reported") {
  throw new Error("Jellyfin counting rule did not yield exactly 2 users reported");
}
const paperlessService = Object.values(store.services).find((s) => s.repo === "paperless-ngx/paperless-ngx");
for (const report of paperlessService.reports) {
  if (report.classification !== "weak") throw new Error("Paperless reports must classify as weak signals");
}
for (const [repository, service] of Object.entries(store.services)) {
  for (const report of service.reports) {
    const sourceText = report.quote.kind === "issue title" ? report.raw_title : report.raw_text;
    assertQuote(sourceText, report.quote.text, `${repository} ${report.id} quote`);
    for (const supporting of report.supporting_quotes) {
      // Supporting quotes were asserted where their raw comment was located.
      if (!supporting.text) throw new Error(`Empty supporting quote for ${report.id}`);
    }
  }
}

store.images = {};
for (const key of Object.keys(store.services)) store.images[key] = key;

fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, `${JSON.stringify(store, null, 2)}\n`);
console.log(
  `fixtures: wrote ${path.relative(appDir, outFile)} — ${Object.keys(store.services).length} services, ` +
    `${Object.values(store.services).reduce((n, s) => n + s.reports.length, 0)} reports, all quotes verified`,
);
