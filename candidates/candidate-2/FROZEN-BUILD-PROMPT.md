# FROZEN BUILD PROMPT — identical for both slice candidates (stage 3, slice-comparison)

You are building the STACKCHECK vertical slice in `app/` of this workspace. This prompt is frozen: both candidate workspaces receive byte-identical instructions and the same time budget. Implement exactly what the frozen inputs require — no features beyond them.

## Frozen inputs (read all of these first, in this order)

1. `project/brief.md` — the product in one sentence and what is out of scope.
2. `project/spec.md` — architecture, Product value, risks. The Architecture section is binding.
3. `contracts/slice.md` — THE AUTHORITATIVE ACCEPTANCE CONTRACT. 9 checks + 16 edge cases. Every behavior it names must work. Its Scope section defines finding / disputed finding / weak signal — use those exact semantics.
4. `project/claims.md` — Definitions section: the quote matching rule (contiguous substring after collapsing whitespace runs), the title rule, the counting rule ("N users reported"), the findings definition. Binding on every on-screen number and quote.
5. `design/direction.md` + `design/ux-contract.md` + `design/tokens.css` — the look and every label. Wire ALL styles to the `var(--...)` tokens; no ad-hoc colors, radii or fonts. Use the ux-contract's Plain-language glossary strings VERBATIM in the UI.
6. `evidence/recall-check.md` — provenance context.
7. `evidence/fixtures-raw/*.json` — the REAL cached source data (issue search results with bodies/labels/closure states, release notes, comment threads). The fixture store must be generated from these — never hand-typed.
8. `evidence/representative-stack.yml`, `evidence/example-stack.yml`, `evidence/gate-selftest/seeded-corrupted-stack.yml` — committed manifests whose expected outputs define the demo, the representative case and the gate self-test.

## Stack (boring, one process)

- Vite + React + TypeScript UI in `app/` + a plain ESM Express server `app/server/index.mjs` that mounts Vite middleware in dev and serves `dist/` in production. One port for everything.
- `app/package.json` scripts (exact names): `dev` = `node server/index.mjs` (dev mode with Vite middleware; MUST honor `process.env.PORT`, default 5173), `start` = `NODE_ENV=production node server/index.mjs`, `build` = `npm run fixtures && vite build`, `typecheck` = `tsc --noEmit`, `test` = `vitest run`, `fixtures` = `node scripts/build-fixtures.mjs`.
- Dependencies kept minimal and pinned: `yaml` (compose + manifest parsing), `express`, `react`, `react-dom`, dev: `vite`, `@vitejs/plugin-react`, `typescript`, `vitest`, `js-yaml` or `yaml` for tests. Icons: `lucide-react` if you need icons (one set only, paired with labels). No component frameworks.

## Pipeline (server-side, real logic — this is the product)

`app/scripts/build-fixtures.mjs` generates `app/server/fixtures/store.json` FROM `../evidence/fixtures-raw/*.json` + the three manifests: raw source texts (issue bodies, titles, comments, release notes), per-report quotes with their source attribution, maintainer verdicts (labels, state_reason, close states, maintainer comments — e.g. paperless #14747/#14795 are closed not_planned with "not a bug"; gitea #37390 is a maintainer/reporter dispute), as-of date 2026-12-02, and the manifest expectations. Assert during generation that every quote is a contiguous substring of its raw source after whitespace normalization (fail the build if not).

`/api/check` (POST, body: compose YAML text) runs: parse `image:` pins (service -> image, exact tag; handle a pinned tag, and `image: repo/name:tag` forms) -> repo match via fixture store -> version matching (a report is version-matched when its affected version is newer than the pinned tag and within the pinned-to-newest-covered range; never repo-wide) -> quote-or-drop gate (drop any claim whose quote fails the matching rule; count drops) -> classification per claims.md (finding / disputed finding / weak signal; weak signals ALWAYS excluded from confirmed-break counts) -> response with per-service cards, summary counts that equal the cards rendered, the drop counter (real gate rejections only), and "cached as of 2026-12-02" data-source labels.

- Server response cache: in-memory Map with TTL keyed by compose hash. Client cache: localStorage TTL wrapper. Zero GitHub calls unless a token is supplied.
- Optional live path: if the request carries a user-provided read-only GitHub token, the server fetches live and every result is re-labelled "live, checked <time>"; an invalid/failed token attempt shows a plain message and keeps the cached labels. Never persist the token.
- Optional LLM classification: `app/server/llm.mjs` — a real structured-output HTTP call (OpenAI-compatible chat completions, JSON mode) used ONLY when an API key is configured in the server environment; it classifies unmatched candidate reports and its output still passes the quote-or-drop gate (the LLM classifies, never authors). When no key is configured, the deterministic classifier handles everything. Never fabricate LLM output.

## UI (two screens per design/ux-contract.md; its First-30-seconds arc is binding)

- Check state: one centered card — heading, one sentence, compose box preloaded with the example stack labelled "Example", ink pill "Check this stack".
- Report state: summary line ("Checked 5 services — 2 with reports" style; counts MUST equal rendered cards), one hairline finding row per service, cards with findings EXPANDED by default. Each card: service name + pinned tag (mono), count per the counting rule ("2 users reported"), quotes in mono with the green line "quote checked against the issue body, word for word" and source links, the red "Not in the release notes" flag beside evidence of what the notes DO say (the 63-word jellyfin notes rendered on the card or one click away), a maintainer verdict line on EVERY card ("what maintainers concluded" with linked quote/close state, or "no maintainer verdict yet"; dispute line "maintainers and reporters disagree here" with both sides; rejection lines exactly as in the manifests), the "weak signal" chip ("reported once, not confirmed") on downgraded reports, and a re-pin step naming the pinned tag and the file to back up. "Copy the re-pin step" button (clipboard). "Sort by risk" toggle in the results header. Footer: "cached as of 2026-12-02" + the token control with the exact behavior above + the drop counter + the quote rule sentence.
- States exactly as `design/ux-contract.md` States table. Bad-input message EXACT: "Paste a docker compose file — the part with image: lines" and typed text stays in the box. Uncached service row EXACT: "No saved reports for this service yet". All-uncached report: "Nothing reported for these versions" + the cached-as-of note. Failed check: plain words + retry. Loading over 1s: "Checking <service>…" progress line (may skip under 1s).
- Mobile 390px: one column, no horizontal scroll, compose box + pill full width, pill >= 44px tall, body >= 16px. Keyboard: tab order follows visual order, focus visible, Enter submits. Inputs have labels. Never color alone for meaning. No emoji, no ALL-CAPS labels, no codenames, no jargon (glossary strings only).

## Tests (vitest; `npm run test -- --run gate` must select `tests/gate.test.ts` by filename)

- `tests/gate.test.ts` — loads `../evidence/gate-selftest/seeded-corrupted-stack.yml` with a stock YAML parser; asserts the real quote PASSES and the seeded corrupted quote FAILS the matching rule against the stored raw body; asserts the drop counter increments by exactly one for the seeded claim.
- `tests/parse.test.ts`, `tests/version.test.ts` (jellyfin pin 12.3 matches 12.4 reports; pin 12.5 matches none — the M1 case), `tests/fixtures.test.ts` (every manifest quote is a substring of its raw source; the counting rule yields exactly 2 for jellyfin; paperless reports classify as weak signals).

## Hard rules (linters enforce these)

- Never fabricate data, metrics or status. No fake scores, no decorative numbers. Example data labelled.
- No stubs returning dummy results (a lint rule blocks them) — every code path does real work or is honestly absent.
- No `eval`/dynamic code. No purple gradients, no glassmorphism, no neon, no model-drawn SVG illustrations. Fonts only via `design/tokens.css`.
- Body text >= 16px, labels >= 12px (lint fails under 12px), contrast >= 4.5:1, tap targets >= 44px.

## Acceptance before you stop

In `app/`: `npm install`, `npm run typecheck`, `npm run test -- --run`, `npm run build` ALL green; `PORT=4183 npm run dev` serves the full app (UI + /api) at that port. Then write `app/BUILD-NOTES.md`: start/stop UTC timestamps, key decisions, what is real vs optional (LLM/token), known gaps.

## Scope discipline

Work ONLY inside `candidates/candidate-1/` (your workspace; candidate-2 is the other lane — never open it). Do not modify anything outside `app/` except creating `app/`. Budget: stop building at most 45 minutes after your recorded start; if incomplete, write the current state and gaps to `app/BUILD-NOTES.md` and stop.
