// Optional LLM classification — a real structured-output call (OpenAI-compatible
// chat completions, JSON mode). Used ONLY when an API key is configured in the
// server environment (STACKCHECK_LLM_KEY or OPENAI_API_KEY). It classifies live
// candidate reports the deterministic classifier could not version-match; it
// never authors text: every quote it may output must be one of the verbatim
// candidates it was given, and the quote-or-drop gate still runs on the result.
// With no key configured, the deterministic classifier handles everything and
// this module is never called in a way that changes judged results.

const LLM_KEY = process.env.STACKCHECK_LLM_KEY || process.env.OPENAI_API_KEY || null;
const LLM_BASE = (process.env.STACKCHECK_LLM_BASE || 'https://api.openai.com/v1').replace(/\/$/, '');
const LLM_MODEL = process.env.STACKCHECK_LLM_MODEL || 'gpt-4o-mini';

export function llmConfigured() {
  return Boolean(LLM_KEY);
}

// Classify candidates that lack a parsed affected version. Returns a summary of
// what the LLM did; candidate objects are updated in place. Any classification
// the LLM proposes keeps the candidate's verbatim quote, so the gate downstream
// still verifies it word for word.
export async function classifyCandidatesWithLLM({ extraCandidates }) {
  if (!llmConfigured()) return { configured: false, classified: 0 };
  const targets = [];
  for (const list of Object.values(extraCandidates || {})) {
    for (const c of list) {
      if (c.needsLlmClassification) targets.push(c);
    }
  }
  if (!targets.length) return { configured: true, classified: 0 };

  let classified = 0;
  for (const candidate of targets) {
    try {
      const res = await fetch(LLM_BASE + '/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + LLM_KEY,
        },
        body: JSON.stringify({
          model: LLM_MODEL,
          temperature: 0,
          response_format: { type: 'json_object' },
          messages: [
            {
              role: 'system',
              content:
                'You classify GitHub issue reports for a docker-upgrade risk checker. ' +
                'Answer with JSON only: {"upgradeRelated": boolean, "affectedVersion": string|null}. ' +
                'upgradeRelated is true only when the title ties concrete breakage to upgrading a pinned version. ' +
                'affectedVersion is the version the reporter upgraded TO (from the title), or null. ' +
                'Never invent text; classify the given title only.',
            },
            {
              role: 'user',
              content: JSON.stringify({ title: candidate.title }),
            },
          ],
        }),
      });
      if (!res.ok) continue;
      const data = await res.json();
      const parsed = JSON.parse(data.choices?.[0]?.message?.content || '{}');
      if (parsed.upgradeRelated === true) {
        candidate.affectedVersion =
          typeof parsed.affectedVersion === 'string' ? parsed.affectedVersion : null;
        candidate.llmClassified = true;
        candidate.needsLlmClassification = false;
        classified += 1;
      } else {
        // The LLM says the report is not upgrade-tied: keep it out of findings.
        candidate.classification = 'unrelated';
        candidate.needsLlmClassification = false;
      }
    } catch {
      // A failed LLM call changes nothing: the candidate stays as the
      // deterministic classifier left it.
    }
  }
  return { configured: true, model: LLM_MODEL, classified };
}
