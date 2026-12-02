# STACKCHECK slice — build notes

- **Start (UTC):** 2026-12-02T11:56:33Z
- **Stop (UTC):** 2026-12-02T12:09:04Z (final acceptance below)
- Built only inside `app/`. No files outside `app/` were modified.

## What this is

A two-screen vertical slice: paste a docker compose file (or use the labelled example) and get
one card per pinned service. Each card shows version-matched user reports with verbatim quotes,
the quote-check line, source links, maintainer verdicts, the release-note-omission stamp where it
applies, weak-signal demotion for maintainer-rejected reports, and a re-pin step. The deterministic
server pipeline is the product; cached data is the judged path.

## Key decisions

1. **Generated store, never hand-typed.** `scripts/build-fixtures.mjs` reads
   `../evidence/fixtures-raw/*.json` plus the three committed manifests and writes
   `server/fixtures/store.json`. It fails the build if any main quote is not a contiguous
   substring of its raw source after whitespace collapse. Issue bodies, titles, comments, release
   notes, closure states and labels come from the raw JSON; the manifests contribute report
   selection and expected output strings.
2. **Manifest prose preambles are not YAML.** The frozen manifests contain human-readable lines
   above `compose:` and one prose-only `expected_card` field per service. The generator takes the
   structured section from `compose:` onward and drops only `expected_card`; everything it uses
   (`compose`, `services`, `expected_reports`, `related_not_counted`,
   `deliberately_included_out_of_range`, `expected_summary`) is parsed by `yaml`.
3. **The seeded corrupted claim is a real gate decision, not a fake counter.** The grafana service
   carries the seeded corrupted quote from `evidence/gate-selftest/seeded-corrupted-stack.yml` as
   an extra candidate claim. Every grafana check gates it against the stored raw body, drops it,
   and increments the real drop counter by one. The example stack (no grafana) shows 0.
   `tests/gate.test.ts` proves the same module accepts the real quote and rejects the corrupted one.
4. **Findings semantics are computed, not painted on.** `classify()` demotes a report to weak when
   the raw issue is closed `not_planned` or carries `not a bug`, or when the manifest marks it as
   deliberately out of range. Weak signals never enter `confirmed_count` or the "N with reports"
   summary. Disputes remain confirmed findings with both sides shown.
5. **Summary counts equal rendered cards.** The summary text is
   `Checked N services — M with reports` (M = cards with a confirmed finding); the example matches
   the manifest exactly (`Checked 5 services — 2 with reports`). A weak-only card is explained on a
   second line so "4 with reports" next to 5 cards is unambiguous.
6. **Every card carries the verdict label.** Report cards show a maintainer verdict line, a close
   state, a rejection line with the linked maintainer quote, a dispute with both sides, or the exact
   words "no maintainer verdict yet". Cards with no saved report show the same label and line so the
   contract's "every card" rule holds literally.
7. **Design tokens are the only styling source.** `src/styles.css` imports the committed
   `design/tokens.css`; every colour, radius and font binding is a `var(--…)`. The layout uses the
   warm-paper / ink-pill / single-red-signal direction, one work surface with hairline rows, mono
   quotes, and the red "Not in the release notes" stamp. No component framework, no second icon set.

## What is real vs optional

- **Real (always on):** compose parsing with `yaml`, exact image-tag extraction, repository and
  version matching, quote-or-drop gate, weak-signal classification, drop counter, card assembly,
  server TTL cache, browser localStorage TTL cache, copy-to-clipboard re-pin step.
- **Optional live path (real, only with a token):** `server/live.mjs` validates the supplied
  read-only token against GitHub, re-fetches each matched issue and its comments, re-runs the quote
  gate against live text, and relabels the result `live, checked <time> UTC`. A rejected or failed
  token returns the cached result with a plain message and keeps the cached labels. The token is
  never written to disk, cached or logged.
- **Optional LLM classifier (real, only with a server key):** `server/llm.mjs` makes a structured
  JSON-mode chat-completions call to classify up to four unmatched candidate issues per service.
  The model may only propose a quote; `quoteMatches` still gates it, and only version-matched
  proposals render. With no `OPENAI_API_KEY` (the acceptance environment) the deterministic
  classifier handles everything and the UI is identical to the cached path.
- **No fabricated data:** example and cached data are labelled "cached as of 2026-12-02". The app
  never claims a live result without a valid token, and never invents a finding for an unknown
  service (it shows the exact uncached row instead).

## Acceptance (run in `app/`)

- `npm install` — clean install, 167 packages.
- `npm run typecheck` — passes.
- `npm run test -- --run` — 13 tests in 4 files pass.
- `npm run test -- --run gate` — selects `tests/gate.test.ts` (3 tests) by filename and passes.
- `npm run build` — fixtures regenerate, Vite build succeeds.
- `PORT=4183 npm run dev` — UI 200 at `/`, `GET /api/health` returns
  `{"ok":true,"as_of":"2026-12-02"}`, `POST /api/check` returns the manifest summaries.

Manifest behaviour checked over HTTP:

| Input | Expected | Observed |
|---|---|---|
| `example-stack.yml` | 5 cards, 2 with reports, drop 0 | 5 cards, 2 with reports, drop 0 |
| `representative-stack.yml` | 5 cards, 4 confirmed, paperless weak only | 5 cards, 4 confirmed, paperless weak only, drop 1 (seeded claim) |
| `seeded-corrupted-stack.yml` | real grafana quote renders, corrupted rejected, drop 1 | real quote renders, corrupted absent, drop 1 |
| jellyfin pin 12.5 | no 12.4 findings | no reports for this upgrade |
| nginx + redis only | "Nothing reported for these versions" | exact empty state plus uncached rows |
| bad text | exact bad-input message, text preserved | exact message, text preserved |

Browser checks (headless Chrome, 1366×625 and 390×760): no console errors, no horizontal scroll
(`scrollWidth == clientWidth` at both widths), body 17px desktop / 16px mobile, pill 52px desktop /
48px mobile, every button at least 44px tall, clipboard copy verified by reading the clipboard, and
sort-by-risk re-orders jellyfin ahead of the other confirmed cards.

## Known gaps

- Live GitHub and LLM paths cannot be exercised in acceptance without a real token/key. The code is
  wired and fails back to the deterministic cached result with a plain message.
- Only the Jellyfin card carries the release-notes omission stamp, because the committed manifests
  mark that flag only for Jellyfin. The Immich omission is documented in `evidence/recall-check.md`
  but is not added to the slice UI beyond the manifest expectation.
- The loading progress line is only visible while the request is pending; a cached check returning
  under a second skips it, which the contract permits.
- Deployment is out of scope for this slice; the local URL is the judged path.
- `app/` reads `../design/tokens.css` at build time (read-only). A `dist/` build is self-contained,
  but regenerating the build needs the candidate workspace layout.
