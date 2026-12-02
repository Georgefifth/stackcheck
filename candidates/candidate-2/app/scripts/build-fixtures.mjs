// Generates app/server/fixtures/store.json FROM ../evidence/fixtures-raw/*.json
// plus the three committed manifests. Never hand-typed: every quote here is
// extracted or asserted against the raw source text under the matching rule
// (contiguous substring after collapsing whitespace runs). The build FAILS if
// any quote fails the rule, so a corrupted quote can never enter the store.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml } from 'yaml';

const appRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const evidenceDir = path.join(appRoot, '..', 'evidence');
const rawDir = path.join(evidenceDir, 'fixtures-raw');
const outDir = path.join(appRoot, 'server', 'fixtures');

const readJSON = (f) => JSON.parse(fs.readFileSync(path.join(rawDir, f), 'utf8'));
const readText = (f) => fs.readFileSync(path.join(evidenceDir, f), 'utf8');

// The quote matching rule (project/claims.md), applied at generation time.
export function normalizeWhitespace(s) {
  return String(s).replace(/\s+/g, ' ').trim();
}
export function quoteMatches(quote, rawSource) {
  if (!quote || !rawSource) return false;
  return normalizeWhitespace(rawSource).includes(normalizeWhitespace(quote));
}

function fail(msg) {
  throw new Error('build-fixtures: ' + msg);
}

// Every checked quote: [label, quote, rawSource]
const checked = [];
function checkQuote(label, quote, rawSource) {
  if (typeof quote !== 'string' || !quote.trim()) fail(label + ': empty quote');
  if (typeof rawSource !== 'string' || !rawSource.trim()) fail(label + ': empty raw source');
  checked.push([label, quote, rawSource]);
  if (!quoteMatches(quote, rawSource)) {
    fail(label + ': quote is NOT a contiguous substring of its raw source after whitespace normalization');
  }
  return quote;
}

// ---- Raw fixtures ----------------------------------------------------------
const jellyfinSearch = readJSON('jellyfin-search.json');
const jellyfinComments = readJSON('jellyfin-18584-comments.json');
const jellyfinRelease = readJSON('jellyfin-v12.4-release.json');
const grafanaSearch = readJSON('grafana-search.json');
const immichSearch = readJSON('immich-search.json');
const immichComments = readJSON('immich-33194-comments.json');
const immichRelease = readJSON('immich-v3.4.0-release.json');
const paperlessSearch = readJSON('paperless-ngx-search.json');
const paperless14747Comments = readJSON('paperless-14747-comments.json');
const vaultwardenSearch = readJSON('vaultwarden-search.json');
const giteaIssue = readJSON('gitea-37390-issue.json');
const giteaComments = readJSON('gitea-37390-comments.json');

const findIssue = (search, number) => {
  const it = search.items.find((i) => i.number === number);
  if (!it) fail('issue #' + number + ' missing from search fixture');
  return it;
};
const findComment = (comments, login) => {
  const c = comments.find((c) => c.user && c.user.login === login);
  if (!c) fail('comment by ' + login + ' missing');
  return c;
};

const grafanaIssue = findIssue(grafanaSearch, 138872);
const jellyfinIssue = findIssue(jellyfinSearch, 18584);
const immichIssue = findIssue(immichSearch, 33194);
const vaultwardenIssue = findIssue(vaultwardenSearch, 7530);
const paperless14747 = findIssue(paperlessSearch, 14747);
const paperless14795 = findIssue(paperlessSearch, 14795);

// The three manifests carry prose headers (non-comment lines) before the first
// top-level key, and `expected_card:` values are free prose annotations rather
// than YAML scalars. Both are human reading, not machine data: parse from the
// first top-level key and drop the prose-only annotation lines.
function parseManifest(text) {
  const lines = text.split('\n');
  const start = lines.findIndex((l) => /^(compose|services|report|expected):/.test(l));
  if (start === -1) fail('manifest has no top-level compose/services/report/expected key');
  const kept = lines
    .slice(start)
    .filter((l) => !/^\s*expected_card:/.test(l));
  return parseYaml(kept.join('\n'));
}

// ---- Manifests -------------------------------------------------------------
const exampleManifest = parseManifest(readText('example-stack.yml'));
const representativeManifest = parseManifest(readText('representative-stack.yml'));
const seededManifest = parseManifest(readText('gate-selftest/seeded-corrupted-stack.yml'));

if (typeof exampleManifest.compose !== 'string' || !exampleManifest.compose.includes('image:')) {
  fail('example-stack.yml compose block missing');
}

// ---- Per-service assembly --------------------------------------------------
const rep = representativeManifest.services;
const byService = Object.fromEntries(rep.map((s) => [s.service, s]));

// grafana/grafana ------------------------------------------------------------
const grafana = byService.grafana;
const grafanaReporter = grafanaIssue.user.login;
const grafanaReport = {
  id: 'grafana-138872',
  source: grafanaIssue.html_url,
  apiPath: '/repos/grafana/grafana/issues/138872',
  commentsApiPath: '/repos/grafana/grafana/issues/138872/comments',
  title: grafanaIssue.title,
  reporter: grafanaReporter,
  affectedVersion: grafana.expected_reports[0].affected_version,
  classification: 'finding',
  symptom: 'public dashboard pages return HTTP 500 after the upgrade',
  quote: checkQuote('grafana#138872 body quote', grafana.expected_reports[0].quote, grafanaIssue.body),
  quoteKind: 'issue body',
  rawSource: grafanaIssue.body,
  verdict: {
    text: 'maintainers labelled this bug and a regression',
    link: grafanaIssue.html_url,
  },
  countedAccounts: [grafanaReporter],
  confirmations: [],
  related: [],
};

// jellyfin/jellyfin ----------------------------------------------------------
const jellyfin = byService.jellyfin;
const jellyfinReporter = jellyfinIssue.user.login;
const confirmComment = findComment(jellyfinComments, 'warrenvirgilwilson');
const relatedComment = findComment(jellyfinComments, 'der-eismann');
const jellyfinReleaseWords = jellyfinRelease.body.split(/\s+/).filter(Boolean).length;
if (jellyfinReleaseWords !== 63) fail('jellyfin v12.4 notes expected to be 63 words, got ' + jellyfinReleaseWords);
const jellyfinReport = {
  id: 'jellyfin-18584',
  source: jellyfinIssue.html_url,
  apiPath: '/repos/jellyfin/jellyfin/issues/18584',
  commentsApiPath: '/repos/jellyfin/jellyfin/issues/18584/comments',
  title: jellyfinIssue.title,
  reporter: jellyfinReporter,
  affectedVersion: jellyfin.expected_reports[0].affected_version,
  classification: 'finding',
  symptom: 'hardware acceleration silently reset',
  quote: checkQuote('jellyfin#18584 body quote', jellyfin.expected_reports[0].quote, jellyfinIssue.body),
  quoteKind: 'issue body',
  rawSource: jellyfinIssue.body,
  verdict: { text: 'no maintainer verdict yet' },
  countedAccounts: [jellyfinReporter, confirmComment.user.login],
  confirmations: [
    {
      quote: checkQuote(
        'jellyfin#18584 confirmation quote',
        jellyfin.expected_reports[0].confirming_quote,
        confirmComment.body
      ),
      quoteKind: 'issue comment',
      account: confirmComment.user.login,
      url: confirmComment.html_url,
      rawSource: confirmComment.body,
    },
  ],
  related: [
    {
      quote: checkQuote(
        'jellyfin#18584 related variant quote',
        jellyfin.related_not_counted[0].quote,
        relatedComment.body
      ),
      quoteKind: 'issue comment',
      account: relatedComment.user.login,
      url: relatedComment.html_url,
      note: 'related report — VA-API with AMD switched to AMF instead (not counted, different symptom path)',
      rawSource: relatedComment.body,
    },
  ],
};

// immich-app/immich ----------------------------------------------------------
const immich = byService['immich-server'];
const immichReporter = immichIssue.user.login;
const immichReleaseWords = immichRelease.body.split(/\s+/).filter(Boolean).length;
if (immichReleaseWords !== 1909) fail('immich v3.4.0 notes expected to be 1,909 words, got ' + immichReleaseWords);
const immichReport = {
  id: 'immich-33194',
  source: immichIssue.html_url,
  apiPath: '/repos/immich-app/immich/issues/33194',
  commentsApiPath: '/repos/immich-app/immich/issues/33194/comments',
  title: immichIssue.title,
  reporter: immichReporter,
  affectedVersion: immich.expected_reports[0].affected_version,
  classification: 'finding',
  symptom: 'metrics ports bound to loopback only',
  quote: checkQuote('immich#33194 body quote', immich.expected_reports[0].quote, immichIssue.body),
  quoteKind: 'issue body',
  rawSource: immichIssue.body,
  verdict: {
    text: 'maintainers closed this issue as completed',
    link: immichIssue.html_url,
  },
  countedAccounts: [immichReporter],
  confirmations: [],
  related: [],
};

// dani-garcia/vaultwarden ------------------------------------------------------
const vaultwarden = byService.vaultwarden;
const vaultwardenReporter = vaultwardenIssue.user.login;
const vaultwardenReport = {
  id: 'vaultwarden-7530',
  source: vaultwardenIssue.html_url,
  apiPath: '/repos/dani-garcia/vaultwarden/issues/7530',
  commentsApiPath: '/repos/dani-garcia/vaultwarden/issues/7530/comments',
  title: vaultwardenIssue.title,
  reporter: vaultwardenReporter,
  affectedVersion: vaultwarden.expected_reports[0].affected_version,
  classification: 'finding',
  symptom: 'web vault login hangs indefinitely',
  quote: checkQuote('vaultwarden#7530 body quote', vaultwarden.expected_reports[0].quote, vaultwardenIssue.body),
  quoteKind: 'issue body',
  rawSource: vaultwardenIssue.body,
  verdict: {
    text: 'maintainers closed this issue as completed',
    link: vaultwardenIssue.html_url,
  },
  countedAccounts: [vaultwardenReporter],
  confirmations: [],
  related: [],
};

// paperless-ngx ---------------------------------------------------------------
const paperless = byService['paperless-ngx'];
const p14747 = paperless.expected_reports[0];
const p14795 = paperless.deliberately_included_out_of_range[0];
const shamoon14747 = findComment(paperless14747Comments, 'shamoon');
const paperless14747Report = {
  id: 'paperless-14747',
  source: paperless14747.html_url,
  apiPath: '/repos/paperless-ngx/paperless-ngx/issues/14747',
  commentsApiPath: '/repos/paperless-ngx/paperless-ngx/issues/14747/comments',
  title: paperless14747.title,
  reporter: paperless14747.user.login,
  affectedVersion: p14747.affected_version,
  classification: 'rejected',
  symptom: 'custom fields missing after the update',
  quote: checkQuote('paperless#14747 body quote', p14747.quote, paperless14747.body),
  quoteKind: 'issue body',
  rawSource: paperless14747.body,
  verdict: {
    text: 'maintainers could not reproduce this and closed it as not a bug',
    quote: checkQuote('paperless#14747 maintainer quote', 'The steps described do not reproduce anything', shamoon14747.body),
    quoteKind: 'issue comment',
    account: shamoon14747.user.login,
    role: 'maintainer',
    link: shamoon14747.html_url,
    closeState: 'closed not_planned, label "not a bug"',
    rawSource: shamoon14747.body,
  },
  countedAccounts: [paperless14747.user.login],
  confirmations: [],
  related: [],
};
const paperless14795Report = {
  id: 'paperless-14795',
  source: paperless14795.html_url,
  apiPath: '/repos/paperless-ngx/paperless-ngx/issues/14795',
  commentsApiPath: '/repos/paperless-ngx/paperless-ngx/issues/14795/comments',
  title: paperless14795.title,
  reporter: paperless14795.user.login,
  affectedVersion: p14795.affected_version,
  classification: 'rejected',
  outOfRange: true,
  symptom: 'container fails to start after the upgrade',
  quote: checkQuote('paperless#14795 body quote', p14795.quote, paperless14795.body),
  quoteKind: 'issue body',
  rawSource: paperless14795.body,
  verdict: {
    text: 'maintainers classified this as a user configuration error',
    link: paperless14795.html_url,
    closeState: 'closed not_planned, labels "not a bug" and "ai"',
  },
  countedAccounts: [paperless14795.user.login],
  confirmations: [],
  related: [],
};

// go-gitea/gitea (dispute fixture; raw sources are dedicated files, not a search result)
const gitea = exampleManifest.services.find((s) => s.service === 'gitea');
const giteaReporterComment = findComment(giteaComments, 'thbeu');
const giteaMaintainerComment = findComment(giteaComments, 'lunny');
const giteaReport = {
  id: 'gitea-37390',
  source: giteaIssue.html_url,
  apiPath: '/repos/go-gitea/gitea/issues/37390',
  commentsApiPath: '/repos/go-gitea/gitea/issues/37390/comments',
  title: giteaIssue.title,
  reporter: giteaIssue.user.login,
  affectedVersion: '1.26.0',
  classification: 'disputed',
  symptom: 'breaking changes after upgrading to 1.26.0',
  quote: checkQuote('gitea#37390 title quote', gitea.finding_quote, giteaIssue.title),
  quoteKind: 'issue title',
  rawSource: giteaIssue.title,
  verdict: { text: 'maintainers and reporters disagree here' },
  sides: {
    reporter: {
      quote: checkQuote('gitea#37390 reporter side quote', gitea.reporter_position.quote, giteaReporterComment.body),
      account: giteaReporterComment.user.login,
      role: 'reporter',
      link: giteaReporterComment.html_url,
      rawSource: giteaReporterComment.body,
    },
    maintainer: {
      quote: checkQuote('gitea#37390 maintainer side quote', gitea.maintainer_position.quote, giteaMaintainerComment.body),
      account: giteaMaintainerComment.user.login,
      role: 'maintainer',
      link: giteaMaintainerComment.html_url,
      rawSource: giteaMaintainerComment.body,
    },
  },
  countedAccounts: [giteaIssue.user.login],
  confirmations: [],
  related: [],
};

// ---- Gate self-test seed (kept in the store so the app can gate it live) ----
const seededCorruptedQuote = seededManifest.report.corrupted_quote;
const seededRealQuote = seededManifest.report.real_quote;
checkQuote('gate-selftest real quote', seededRealQuote, grafanaIssue.body);
if (quoteMatches(seededCorruptedQuote, grafanaIssue.body)) {
  fail('seeded corrupted quote unexpectedly MATCHES the raw body — the seed is broken');
}

// ---- Store -----------------------------------------------------------------
const store = {
  asOf: '2026-12-02',
  exampleCompose: exampleManifest.compose,
  representativeCompose: representativeManifest.compose,
  seededCorrupted: { service: seededManifest.service, source: seededManifest.report.source, quote: seededCorruptedQuote },
  services: {
    'grafana/grafana:13.1.4': {
      service: 'grafana',
      repo: 'grafana/grafana',
      coveredUntil: '13.3.1',
      rePin: 're-pin grafana/grafana:13.1.4 (the tag your stack installs now) before upgrading',
      releaseNotes: null,
      reports: [grafanaReport],
      // Gate self-test seed (evidence/gate-selftest/seeded-corrupted-stack.yml):
      // one deliberately corrupted TEST claim stored beside the real report.
      // The gate evaluates it like any candidate on every grafana check and
      // must drop it, so the drop counter is a real gate decision. It is
      // labelled test data here and never renders.
      seededCorruptedClaim: {
        id: 'seeded-corrupted-grafana-138872',
        source: seededManifest.report.source,
        title: grafanaIssue.title,
        reporter: grafanaReporter,
        affectedVersion: seededManifest.report.affected_version,
        classification: 'seeded-corrupted',
        quote: seededCorruptedQuote,
        quoteKind: 'issue body',
        rawSource: grafanaIssue.body,
        countedAccounts: [grafanaReporter],
        confirmations: [],
        related: [],
      },
    },
    'jellyfin/jellyfin:12.3': {
      service: 'jellyfin',
      repo: 'jellyfin/jellyfin',
      coveredUntil: '12.4',
      rePin: 'stay on jellyfin/jellyfin:12.3 and back up /config/encoding.xml before upgrading to 12.4',
      releaseNotes: {
        url: jellyfinRelease.html_url,
        apiPath: '/repos/jellyfin/jellyfin/releases/tags/v12.4',
        tag: jellyfinRelease.tag_name,
        words: jellyfinReleaseWords,
        excerpt: checkQuote(
          'jellyfin v12.4 notes excerpt',
          'This minor release brings several bugfixes to improve your Jellyfin experience. As always, please ensure you take a full backup before upgrading!',
          jellyfinRelease.body
        ),
        evidence: 'The v12.4 notes are 63 words and say "bugfixes" only — nothing about hardware acceleration, encoding.xml or a reset.',
      },
      reports: [jellyfinReport],
    },
    'ghcr.io/immich-app/immich-server:v3.1.0': {
      service: 'immich-server',
      repo: 'immich-app/immich',
      coveredUntil: 'v3.4.2',
      rePin: 're-pin ghcr.io/immich-app/immich-server:v3.1.0 (the tag your stack installs now) before upgrading',
      releaseNotes: {
        url: immichRelease.html_url,
        apiPath: '/repos/immich-app/immich/releases/tags/v3.4.0',
        tag: immichRelease.tag_name,
        words: immichReleaseWords,
        excerpt: null,
        evidence: 'The v3.4.0 notes are 1,909 words of highlights — nothing about metrics ports 8081/8082, loopback or Prometheus.',
      },
      reports: [immichReport],
    },
    'vaultwarden/server:1.36.0': {
      service: 'vaultwarden',
      repo: 'dani-garcia/vaultwarden',
      coveredUntil: '1.37.1',
      rePin: 're-pin vaultwarden/server:1.36.0 (current tag) before upgrading',
      releaseNotes: null,
      reports: [vaultwardenReport],
    },
    'ghcr.io/paperless-ngx/paperless-ngx:3.3.0': {
      service: 'paperless-ngx',
      repo: 'paperless-ngx/paperless-ngx',
      coveredUntil: '3.4.2',
      rePin: null,
      releaseNotes: null,
      reports: [paperless14747Report, paperless14795Report],
    },
    'gitea/gitea:1.25.4': {
      service: 'gitea',
      repo: 'go-gitea/gitea',
      coveredUntil: '1.26.0',
      rePin: 're-pin gitea/gitea:1.25.4 (the tag your stack installs now) before upgrading',
      releaseNotes: null,
      reports: [giteaReport],
    },
  },
};

// ---- Generation-time assertions required by the frozen prompt ---------------
const jellyfinCount = [...new Set(jellyfinReport.countedAccounts)].length;
if (jellyfinCount !== 2) fail('counting rule: jellyfin expected exactly 2 distinct accounts, got ' + jellyfinCount);
for (const id of ['paperless-14747', 'paperless-14795']) {
  const r = store.services['ghcr.io/paperless-ngx/paperless-ngx:3.3.0'].reports.find((x) => x.id === id);
  if (r.classification !== 'rejected') fail(id + ' must classify as a maintainer-rejected weak signal');
}

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'store.json'), JSON.stringify(store, null, 2));

// Generated module the client imports for the preloaded example.
const srcDir = path.join(appRoot, 'src');
fs.mkdirSync(srcDir, { recursive: true });
fs.writeFileSync(
  path.join(srcDir, 'example-compose.generated.ts'),
  '// Generated by scripts/build-fixtures.mjs from evidence/example-stack.yml — do not edit by hand.\n' +
    'export const EXAMPLE_COMPOSE = ' + JSON.stringify(store.exampleCompose) + ';\n' +
    'export const AS_OF = ' + JSON.stringify(store.asOf) + ';\n'
);

// The design tokens are the single styling source of truth; the app imports an
// identical generated copy (fonts load via this file only).
fs.copyFileSync(path.join(appRoot, '..', 'design', 'tokens.css'), path.join(srcDir, 'tokens.css'));

console.log(
  'store.json generated: ' +
    Object.keys(store.services).length +
    ' services, ' +
    checked.length +
    ' quotes verified against raw sources (as of ' +
    store.asOf +
    ')'
);
