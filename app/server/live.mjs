/*
 * Optional live enrichment. Only runs when the request carries a user-supplied
 * read-only GitHub token. The token is used for this request only: it is never
 * written to disk, logged, cached or returned.
 */
import { quoteMatches, summarizeCards } from "./pipeline.mjs";

// GITHUB_API_BASE exists so the live path can be verified end to end against a
// loopback GitHub-compatible mock (app/scripts/mock-github.mjs). It defaults to
// real GitHub. Nothing but this base URL changes between the two.
const API = process.env.GITHUB_API_BASE || "https://api.github.com";

class TokenError extends Error {}

async function github(url, token) {
  const response = await fetch(url, {
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "stackcheck-slice",
    },
  });
  return response;
}

function issueNumberFromUrl(url) {
  const match = String(url).match(/\/issues\/(\d+)/);
  return match ? match[1] : null;
}

async function liveIssue(card, report, token) {
  const number = issueNumberFromUrl(report.issue.url);
  if (!number) return null;
  const response = await github(`${API}/repos/${card.repo}/issues/${number}`, token);
  if (!response.ok) return null;
  const issue = await response.json();
  const mainSource = report.quote.kind === "issue title" ? issue.title : issue.body;
  if (!quoteMatches(mainSource, report.quote.text)) return { ok: false, issue };
  if (report.supporting_quotes?.length) {
    const commentsResponse = await github(`${API}/repos/${card.repo}/issues/${number}/comments`, token);
    if (!commentsResponse.ok) return { ok: false, issue };
    const comments = await commentsResponse.json();
    for (const supporting of report.supporting_quotes) {
      if (!comments.some((comment) => quoteMatches(comment.body, supporting.text))) {
        return { ok: false, issue };
      }
    }
  }
  return { ok: true, issue };
}

export async function enrichLive(result, token) {
  if (!result || !Array.isArray(result.cards)) return result;
  const check = await github(`${API}/rate_limit`, token);
  if (check.status === 401 || check.status === 403) {
    throw new TokenError("GitHub did not accept that token. Showing saved results instead.");
  }
  if (!check.ok) {
    throw new TokenError("GitHub could not be reached with that token. Showing saved results instead.");
  }
  const checkedAt = new Date();
  const cards = [];
  let liveDrops = 0;
  for (const card of result.cards) {
    if (!card.repo || (!card.confirmed.length && !card.weak.length)) {
      cards.push(card);
      continue;
    }
    let cardDrops = 0;
    const confirmed = [];
    const weak = [];
    for (const report of card.confirmed) {
      const live = await liveIssue(card, report, token);
      if (live?.ok) confirmed.push({ ...report, live_verified: true });
      else cardDrops += 1;
    }
    for (const report of card.weak) {
      const live = await liveIssue(card, report, token);
      if (live?.ok) weak.push({ ...report, live_verified: true });
      else cardDrops += 1;
    }
    liveDrops += cardDrops;
    const confirmedCount = confirmed.reduce((sum, report) => sum + report.count, 0);
    const weakCount = weak.reduce((sum, report) => sum + report.count, 0);
    let status = card.status;
    let countLabel = card.count_label;
    let message = card.message;
    if (confirmed.length) {
      status = confirmed.some((report) => report.classification === "dispute") ? "dispute" : "finding";
      countLabel = `${confirmedCount} user${confirmedCount === 1 ? "" : "s"} reported`;
    } else if (weak.length) {
      status = "weak";
      countLabel = `${weak.length} report${weak.length === 1 ? "" : "s"}, not confirmed`;
    } else if (card.repo) {
      status = "none";
      countLabel = null;
    }
    if (cardDrops > 0 && !confirmed.length && !weak.length) {
      // The saved report existed but no longer matches its source. Say so on the
      // row itself — the footer counter alone reads as a bare, unexplained row.
      message = "Dropped by the live quote check — the issue text changed since the saved data.";
    }
    cards.push({ ...card, confirmed, weak, confirmed_count: confirmedCount, weak_count: weakCount, status, count_label: countLabel, message });
  }
  const summarized = summarizeCards(cards, result.as_of);
  return {
    ...result,
    ...summarized,
    cards,
    mode: "live",
    live_checked_at: checkedAt.toISOString(),
    live_label: `live, checked ${checkedAt.toISOString().slice(11, 16)} UTC`,
    drop_count: (result.drop_count || 0) + liveDrops,
    summary: {
      ...summarized.summary,
      drop_count: (result.drop_count || 0) + liveDrops,
    },
  };
}

export { TokenError };
