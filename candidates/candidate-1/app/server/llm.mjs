/*
 * Optional LLM classifier. It is a classifier, never an author: it may only
 * propose a finding by returning a quote from the supplied source text, and the
 * deterministic quote-or-drop gate still decides whether that quote renders.
 *
 * Called only when OPENAI_API_KEY is configured in the server environment.
 */
import { compareVersions, summarizeCards } from "./pipeline.mjs";

export function llmConfigured() {
  return Boolean(process.env.OPENAI_API_KEY);
}

function endpoint() {
  const base = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  return `${base}/chat/completions`;
}

export async function classifyCandidate({ title, body }) {
  const response = await fetch(endpoint(), {
    method: "POST",
    signal: AbortSignal.timeout(8000),
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You classify GitHub issue text for a docker upgrade checker. Return JSON only: " +
            '{"is_upgrade_breakage": boolean, "affected_version": string|null, "quote": string|null, "symptom": string|null}. ' +
            "The quote must be a contiguous substring of the supplied text, copied exactly; return null if you cannot quote it.",
        },
        {
          role: "user",
          content: `Issue title: ${title}\n\nIssue body:\n${body}`,
        },
      ],
    }),
  });
  if (!response.ok) throw new Error(`LLM request failed with ${response.status}`);
  const payload = await response.json();
  const content = payload?.choices?.[0]?.message?.content;
  if (!content) throw new Error("LLM returned no structured content");
  const parsed = JSON.parse(content);
  return {
    isUpgradeBreakage: Boolean(parsed.is_upgrade_breakage),
    affectedVersion: parsed.affected_version ?? null,
    quote: typeof parsed.quote === "string" ? parsed.quote : null,
    symptom: typeof parsed.symptom === "string" ? parsed.symptom : null,
  };
}


function inRange(version, pinned, coveredUntil) {
  if (!version || !pinned || !coveredUntil) return false;
  return compareVersions(version, pinned) > 0 && compareVersions(version, coveredUntil) <= 0;
}

/*
 * Optional enrichment for the cached path only. Candidate issues are the raw
 * search results that are not already curated fixtures. The model may only
 * propose a finding with a quote; quoteMatches is the gate. Failures are
 * ignored so the deterministic result always stands.
 */
export async function enrichWithLlm(result, store) {
  if (!llmConfigured() || result.error || !Array.isArray(result.cards)) return result;
  let added = 0;
  for (const card of result.cards) {
    if (!card.repo || !card.pinned) continue;
    const data = Object.values(store.services).find((service) => service.repo === card.repo);
    if (!data) continue;
    for (const candidate of (data.candidate_issues || []).slice(0, 4)) {
      try {
        const proposal = await classifyCandidate({ title: candidate.title, body: candidate.body });
        if (!proposal.isUpgradeBreakage || !proposal.quote) continue;
        if (!quoteMatches(candidate.body, proposal.quote)) continue;
        if (!inRange(proposal.affectedVersion, card.pinned, data.covered_until)) continue;
        if (card.confirmed.some((report) => report.id === `llm-${data.repo}-${candidate.number}`)) continue;
        const rePin = `set the version back to ${card.image} before upgrading to ${proposal.affectedVersion}.`;
        card.confirmed.push({
          id: `llm-${data.repo}-${candidate.number}`,
          service: card.service,
          issue: {
            number: candidate.number,
            url: candidate.url,
            title: candidate.title,
            author: undefined,
            created_at: undefined,
            state: candidate.state,
            labels: candidate.labels,
          },
          quote: { text: proposal.quote, kind: "issue body", source: candidate.url, user: undefined },
          supporting_quotes: [],
          related: [],
          affected_version: proposal.affectedVersion,
          count: 1,
          count_label: "1 user reported",
          symptom: proposal.symptom || "reported after an upgrade",
          classification: "finding",
          verdict: { kind: "none", line: "no maintainer verdict yet" },
          re_pin: rePin,
          release_notes: null,
          llm_classified: true,
        });
        added += 1;
      } catch {
        // A classifier failure is not a product failure: keep deterministic results.
      }
    }
    const confirmedCount = card.confirmed.reduce((sum, report) => sum + report.count, 0);
    card.confirmed_count = confirmedCount;
    card.count_label = confirmedCount ? `${confirmedCount} user${confirmedCount === 1 ? "" : "s"} reported` : null;
    if (card.confirmed.length) card.status = "finding";
  }
  if (!added) return result;
  return { ...result, ...summarizeCards(result.cards, result.as_of) };
}
