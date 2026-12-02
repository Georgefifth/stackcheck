// Live GitHub fetch — used ONLY when the request carries a user-supplied
// read-only token. Never on the judged path. Fetches the same issue-search
// probe the recall check used and turns results into candidate reports for the
// deterministic classifier and (when configured) the LLM classifier. Every
// candidate quote is the verbatim issue title; the quote-or-drop gate still
// runs on it downstream, so a candidate can never render without matching its
// raw source word for word.
const SEARCH_URL = 'https://api.github.com/search/issues';
const QUERY_SUFFIX = encodeURIComponent('is:issue "after upgrading" created:>2025-01-01 sort=created desc');

// Extract a version-like token (12.4, v3.1.0, 1.26.0) from an issue title.
export function extractVersion(title) {
  const matches = String(title).match(/v?\d+\.\d+(?:\.\d+)?/g);
  return matches ? matches[matches.length - 1] : null;
}

// Deterministic classification of a live candidate: state_reason not_planned or
// a "not a bug" label makes it maintainer-rejected; otherwise a finding.
export function classifyLiveCandidate(issue) {
  const labels = (issue.labels || []).map((l) => (typeof l === 'string' ? l : l.name));
  if (issue.state_reason === 'not_planned' || labels.includes('not a bug')) {
    return {
      classification: 'rejected',
      verdict: {
        text: 'maintainers closed this as not planned' + (labels.includes('not a bug') ? ' with the label "not a bug"' : ''),
        link: issue.html_url,
        closeState: 'closed not_planned',
      },
    };
  }
  const verdictText =
    issue.state === 'closed'
      ? 'maintainers closed this issue as ' + (issue.state_reason || 'completed')
      : 'no maintainer verdict yet';
  return {
    classification: 'finding',
    verdict: { text: verdictText, link: issue.html_url },
  };
}

export async function fetchLiveCandidates({ compose, store, token }) {
  const headers = {
    Authorization: 'Bearer ' + token,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'stackcheck-slice',
  };

  // Which repos to ask about: the pinned services that parsed out of the compose.
  const { parsePins } = await import('./lib/check.mjs');
  const pins = parsePins(compose);
  const known = {};
  for (const [key, entry] of Object.entries(store.services)) {
    known[entry.repo] = entry;
    const imageRepo = splitImageSafe(key);
    if (!known[imageRepo]) known[imageRepo] = entry;
  }

  const candidates = {};
  const errors = [];
  const seenRepos = new Set();
  for (const pin of pins) {
    const repo = known[pin.repo] ? pin.repo : pin.repo; // ask GitHub about the docker repo path either way
    if (seenRepos.has(repo)) continue;
    seenRepos.add(repo);
    let data;
    try {
      const res = await fetch(SEARCH_URL + '?q=' + encodeURIComponent('repo:' + repo + ' ') + QUERY_SUFFIX + '&per_page=5', {
        headers,
      });
      if (!res.ok) {
        errors.push(repo + ': HTTP ' + res.status);
        continue;
      }
      data = await res.json();
    } catch {
      errors.push(repo + ': network error');
      continue;
    }
    const entry = known[pin.repo];
    const list = [];
    for (const issue of (data.items || []).slice(0, 5)) {
      const title = String(issue.title || '');
      const affectedVersion = extractVersion(title);
      const base = classifyLiveCandidate(issue);
      list.push({
        id: 'live-' + repo + '-' + issue.number,
        source: issue.html_url,
        title,
        reporter: issue.user?.login || 'unknown',
        affectedVersion,
        classification: base.classification,
        quote: title,
        quoteKind: 'issue title',
        rawSource: title,
        verdict: base.verdict,
        countedAccounts: [issue.user?.login || 'unknown'].filter(Boolean),
        confirmations: [],
        related: [],
        live: true,
        needsLlmClassification: !affectedVersion,
      });
    }
    if (list.length) candidates[entry ? entry.repo : repo] = list;
  }
  return { candidates, errors };
}

function splitImageSafe(key) {
  // Local copy to avoid a circular import at module load.
  const segs = String(key).split('/');
  if (segs.length >= 2 && (segs[0].includes('.') || segs[0].includes(':') || segs[0] === 'localhost')) segs.shift();
  const name = segs.pop();
  const colon = name.lastIndexOf(':');
  const nameNoTag = colon === -1 ? name : name.slice(0, colon);
  return segs.length ? segs.join('/') + '/' + nameNoTag : nameNoTag;
}
