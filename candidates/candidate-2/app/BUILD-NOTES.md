# BUILD-NOTES — STACKCHECK slice, candidate-2

- Start (UTC): 2026-12-02T11:56:34Z
- Stop (UTC): 2026-12-02T12:07:00Z
- Budget: single 45-minute build pass from the frozen prompt; no features beyond it.

## Acceptance status (all run in `app/`)

| Command | Result |
| --- | --- |
| `npm install` | green (npm warns about esbuild's blocked postinstall; build verified unaffected) |
| `npm run typecheck` | green (tsc --noEmit) |
| `npm run test -- --run` | green — 18 tests / 4 files; `npm run test -- --run gate` selects `tests/gate.test.ts` |
| `npm run build` | green — fixtures generated first, then vite build (155 kB js) |
| `PORT=4184 npm run dev` | verified: full app (UI + `/api`) served at http://localhost:4184; `NODE_ENV=production` prod mode also verified |

## What was built (exactly the frozen scope)

- **Pipeline** (`server/lib/check.mjs`, pure, no I/O): yaml-based compose `image:` pin parsing
  (registry/org/tag forms), repo matching by docker image path AND GitHub repo (gitea, immich,
  vaultwarden differ), version matching (affected newer than pin, within pinned-to-covered range,
  never repo-wide), the quote-or-drop gate (contiguous-substring-after-whitespace-collapse rule),
  classification into finding / disputed / weak signal per contracts/slice.md Scope.
- **Fixture store** (`scripts/build-fixtures.mjs` → `server/fixtures/store.json`): generated from
  `../evidence/fixtures-raw/*.json` + the three committed manifests; every quote is extracted or
  asserted against its raw source at generation time (the build FAILS on any mismatch); counting
  rule (jellyfin = 2 distinct accounts) and paperless weak-signal classification asserted at
  generation. Also generates `src/example-compose.generated.ts` and copies `design/tokens.css`
  into `src/` as the only style/font source.
- **Server** (`server/index.mjs`, plain ESM Express, one port): `POST /api/check` with in-memory
  TTL response cache (sha256 of compose, 10 min); dev = Vite middleware, prod = `dist/`. Zero
  GitHub calls on the judged path.
- **Optional live path** (`server/github.mjs`): a user-supplied read-only token (request body only,
  never stored/logged/persisted) re-runs the same pipeline with live search results as verbatim
  title-quote candidates; every result re-labelled "live, checked <time>"; any failure returns the
  cached labels with a plain message.
- **Optional LLM path** (`server/llm.mjs`): real OpenAI-compatible chat-completions JSON-mode call,
  only when `STACKCHECK_LLM_KEY`/`OPENAI_API_KEY` is configured server-side; it classifies
  live candidates the deterministic rules could not version-match; its output keeps the verbatim
  candidate quote so the gate still runs. No key → deterministic classifier only; nothing fabricated.
- **UI** (`src/`): Check state (preloaded example labelled "Example", ink pill "Check this stack",
  EXACT bad-input message, text preserved) and Report state (summary line whose counts equal the
  rendered cards, hairline rows, findings expanded by default, red "Not in the release notes" flag
  beside the notes evidence with the 63-word notes excerpt, mono quote blocks with the green
  "quote checked…" line and source links, related-not-counted lines, dispute card with both sides,
  weak-signal chips, "Set the version back" re-pin step + working "Copy the re-pin step",
  "Sort by risk" toggle, footer with cached-as-of, drop counter, quote rule, token control).
  All styles bind to `var(--…)` tokens; body 17px, labels ≥12px, pills ≥44px; verified no
  horizontal scroll at 390px in a real browser.

## Real vs optional

- Real: pin parsing, version matching, quote gate, drop counter (computed from actual gate
  decisions — the seeded corrupted claim is stored beside the real grafana report and gated live on
  every grafana check), classification, caches, UI states, tests.
- Optional and dormant by default: live GitHub path (needs user token), LLM classification (needs
  server env key). With neither, the demo is fully functional from cached fixtures.

## Verified demo paths (curl + headless Chrome)

- Example stack: "Checked 5 services — 2 with reports" (jellyfin flagship card + gitea dispute).
- Representative stack: 5 cards, 4 with confirmed findings, paperless = 2 weak signals with the
  exact verdict lines, drop counter = 1 (the seeded corrupted claim, gated).
- M1: jellyfin 12.5 → "Nothing reported for these versions", no 12.4 findings.
- All-uncached and mixed stacks, bad input, seeded compose paste: all per contract.
- Clipboard verified by reading back the pasted re-pin step in headless Chrome.

## Known gaps

- The optional immich report #33743 (manifest `optional_reports`, "not required by the contract")
  is not in the store.
- Live-path version extraction is deterministic from issue titles (regex token); with an LLM key
  configured it classifies the rest — this path is enrichment only and was smoke-checked by code
  review, not exercised against live GitHub (no token used during the build).
- The progress line cycles parsed service names client-side after 1s (display only; real parsing is
  server-side). Cached checks return faster than 1s, so it usually skips, as allowed.
- Deployment is a human-only action; nothing was deployed.
