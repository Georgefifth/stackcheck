# Evaluation: sprint-01 round 1

- contract: sprint-01
- round: 1
- verdict: PASS
- scores: function=5 clarity=5 design=4 originality=4 craft=4 truth=5
- p0: 0
- p1: 0
- stranger_test: PASS
- builder_model: vultr/mimo-v2.6-pro
- evaluator_model: vultr/glm-5.3

Scores are integers 1-5 using the anchors in `.opencode/skills/browser-verification/references/scoring.md`.
Thresholds: function>=4, clarity>=4, truth>=4, design>=3, originality>=3, craft>=3. PASS only if every threshold is met and p0=p1=0.

Method: probe on http://localhost:5173 (production build), then the stranger test before reading app code, then every contract line driven in a real browser (Playwright). Checks 7/9 and edge 3 ran against my own app instances: `GITHUB_API_BASE=http://127.0.0.1:4199` (mock default mode, port 5180), default base (port 5181, verified no `GITHUB_API_BASE` in its process env), and `--alter-comment` mock on port 4200 (port 5182). The production server on 5173 was also verified to run without `GITHUB_API_BASE`. All mock servers were started by me from `app/scripts/mock-github.mjs`; its startup banner prints the valid token `stackcheck-mock-token` and the `--alter-comment` flag as the contract requires.

## Defects first

No P0 or P1. Two P3 polish items filed (both new this round):

1. **P3 — a live-dropped card renders a bare row with no per-card explanation.** Start the mock with `--alter-comment`, run the example check, submit the valid token: the jellyfin report is correctly dropped and counted ("Claims dropped by the quote check" 0→1, "I can confirm this." gone, the gitea card that verified stays labelled live — edge 3 itself PASSES). But the jellyfin card's row now shows only "jellyfin / jellyfin/jellyfin:12.3 / what the project maintainers concluded / no maintainer verdict yet" — no count line and no note, while never-reported services get "No saved reports for this service yet". A first-time user sees a bare service row whose explanation lives only in the footer counter. Steps: repro above; expected: a per-card note tying the empty row to the live quote check. Evidence: `evidence/eval/sprint-01-r1/walk-live.json` (`edge3-altered-comment.fullText`), `evidence/eval/sprint-01-r1/edge3-altered-comment-live.png`.
2. **P3 — mobile headline renders 29.25px at 390px, under the direction's stated 32px mobile display size.** `styles.css` uses `clamp(28px, 7.5vw, 32px)` for the mobile h1; at 390px that computes to 29.25px, while `design/direction.md` pins "display 52px desktop / 32px mobile". Steps: open the landing at 390px and measure the h1. Expected: 32px at the canonical mobile width (or the deviation recorded in the direction). Evidence: `evidence/eval/sprint-01-r1/mobile-brand.json` (`edge4-390.h1FontSize: "29.25px"`).

Re-tests of the three bugs awaiting evaluator verification — all three CONFIRMED FIXED and ticked in `evaluation/bugs.md`:

- **P2 token-form shadowing: FIXED.** After a real GitHub 401 ("GitHub did not accept that token. Showing saved results instead."), clicking "Check GitHub now" with an empty field renders the fresh "Add a read-only token first." message (the new `tokenMessage` state renders ahead of the stale `result.token_error`). Evidence: `evidence/eval/sprint-01-r1/retest-p2-empty-token-message.png`, `walk-live.json` (`retest-p2-token-shadowing.passes: true`).
- **P3 example taller than the box: FIXED.** The textarea now holds the entire 11-line example without scrolling: clientHeight 268px, scrollHeight 268px, 12 whole 21px rows (16px mono, 8+8 padding, 2px borders) — `scrollHeight === clientHeight`, no clipped service line, and `postgres:16.4` is visibly the last row in the 1366x625 screenshot. The earlier bug state (9 visible rows, postgres hidden) is gone. Evidence: `evidence/eval/sprint-01-r1/walk-persistence.json` (`landing.textarea`), `evidence/eval/sprint-01-r1/check5-landing.png`.
- **P3 refresh discarding the pasted compose: FIXED.** A pasted unchecked draft survives F5 (`stackcheck.compose`, no TTL), a mid-check F5 (check response deliberately delayed 2.5s, reload at 600ms) keeps the paste with no report, and a completed check restores report plus paste. Evidence: `evidence/eval/sprint-01-r1/walk-persistence.json` (`edge5a`, `edge5b`), `pasted-restore-gap.json`, `edge5-draft-f5.png`, `edge5-midcheck-f5.png`.

## Contract checks

All 11 checks PASS, all 5 edges PASS. Evidence paths below exist under `evidence/eval/sprint-01-r1/`.

| # | Check | Result | Evidence |
|---|---|---|---|
| 1 | F5 with report on screen re-renders same report, compose restored in the box, no new check, no flash, labels byte-identical, cached label kept | PASS | `walk-persistence.json` (`check1-f5`: 0 `/api/check` requests during reload, MutationObserver flash log's first heading mutation is the report H1 at t=17ms, the check-screen H1 never appears, `labelsIdenticalAfterF5: true`); pasted-compose variant in `pasted-restore-gap.json` (`f5-restore-pasted-compose`); screenshots `check1-report-before-f5.png` / `check1-report-after-f5.png` / `check1-compose-restored.png` |
| 2 | TTL expiry: record older than TTL → check screen, no report, record removed, compose kept | PASS | `walk-persistence.json` (`check2-ttl`: savedAt set back 31min + expiresAt back 60s → check screen, `expiredRecordRemoved: true`, paste kept); savedAt-only variant (expiresAt in the future) in `pasted-restore-gap.json` (`savedat-only-expiry`); TTL 30min and record fields documented in `app/README.md` §Session persistence; `check2-after-expired-reload.png` |
| 3 | "Reset to Example" restores labelled Example, clears saved report (F5 → Example check screen, no report), quiet secondary pill | PASS | `walk-persistence.json` (`check3-reset`: transparent bg + 1px hairline border = outlined pill; box shows Example; Example badge back; F5 → check screen, no report, session record gone); `check3-reset-button.png` / `check3-after-reset.png` / `check3-after-reset-f5.png` |
| 4 | Crisp geometric SVG brand mark beside the wordmark, same on both screens, legible at 24px | PASS | `mobile-brand.json` (`check4-brandmark`): identical inline SVG (24px viewBox, flat rect + single stroke path, no gradient/image/photo) on check and report screens, rendered at exactly 24x24; vision-checked crops `check4-brandmark-check-4x.png`, `check4-brandmark-report-4x.png` (reads as a checkmark at rendered size in both `stranger/00-landing-5s.png` and `stranger/02-report-top.png`) |
| 5 | At 1366x625 the whole pill above the fold, entire 5-service Example visible without scrolling, ink pill the only filled pill | PASS | `walk-persistence.json` (`landing`): pill bottom edge y=617.56 ≤ 625; textarea scrollHeight===clientHeight (268px), 12 content lines all rendered, no clipped line — `postgres:16.4` visible in `check5-landing.png`; pill audit: only `Check this stack` carries a fill (`rgb(25,23,19)` ink), the Example badge is transparent with a hairline border |
| 6 | Long paste scrolls with a visible cue; the Example never needs the cue | PASS | `walk-persistence.json` (`check6-long-paste`): 36-line paste → scrollHeight 751 > clientHeight 268 with cue "More lines below — scroll inside the box."; Example needs no cue (scrollHeight === clientHeight); `check6-long-paste-cue.png` |
| 7 | Mock base + valid token → every result relabels "live, checked \<time\>", no "cached as of" remains, quotes still match sources, verified end to end in a real browser | PASS | `walk-live.json` (`check7-mock-live`): footer label "cached as of 2026-12-02" → "live, checked 15:05 UTC"; zero occurrences of "cached" after relabel; drop counter stays 0; 3 "quote checked against the issue body, word for word" lines; 5 cards. Empty-state note verified with a nothing-reported stack in `check7b-empty-state-note`: "Results come from saved data fetched 2026-12-02." → "Results are live, checked 15:05 UTC."; screenshots `check7-live-relabel.png`, `check7b-quiet-stack-cached.png` / `check7b-quiet-stack-live.png` |
| 8 | Default base + invalid token → real GitHub 401 → exact plain message, cached labels kept, no live indicator | PASS | `walk-live.json` (`check8-real-github-401`): message exactly "GitHub did not accept that token. Showing saved results instead."; "cached as of 2026-12-02" kept; no `.data-live` element and no "live, checked" text; quotes still render. Server env verified: port 5181 and production 5173 run without `GITHUB_API_BASE`; `curl` with an invalid token against `https://api.github.com/rate_limit` returns real 401 from this environment; `check8-real-github-401.png` |
| 9 | Mock default mode serves only captured payloads; byte-identical; 401 without valid token | PASS | `check9-mock-fidelity.json`: 51/51 issues served deep-equal to a payload captured in `evidence/fixtures-raw/` (title and body byte-identical), 4/4 comment threads byte-identical (every body matched to a captured comment), 401 without a token and with a wrong token, `/rate_limit` also 401s without a token |
| 10 | Both READMEs: plain what-it-is, 10-second instant demo path, 3-command run, prior-art credit (4 tools), real-vs-optional section with the three required statements | PASS | Read both: `README.md` and `app/README.md` each carry "Try it in 10 seconds (instant demo)" (no account, no token, no key), the 3-command run (`cd app` / `npm install` / `npm run dev`), all four prior-art credits (UpgradeRiskAnalyzer, augur, landmines, palier), and the real-vs-optional section stating the loopback-verified live relabel, the real-GitHub-401 invalid-token test, and the LLM classifier key the judged path never uses |
| 11 | `python3 scripts/audit_claims.py` exits 0, READMEs written, claims.md current, loopback-mock live test as a claim row | PASS | `check11-audit-claims.txt`: exit 0, "CLAIMS AUDIT OK"; `project/claims.md` rows 17-19 record the loopback live relabel, the real-GitHub 401, and the altered-comment drop; row 35 states the live relabel was NOT tested against real GitHub with a valid token |

### Edge cases

| # | Edge | Result | Evidence |
|---|---|---|---|
| 1 | Token submitted on the F5-restored report behaves like a fresh report: same compose, no duplicate cards, no stale label | PASS | `walk-live.json` (`edge1-token-after-f5`): report restored before token (labels identical), live relabel after token, 5 cards after live (no duplicates), no "cached as of" remaining, drop counter 0; `edge1-token-after-f5.png` |
| 2 | localStorage unavailable → check completes in-session without errors, no persistence, Reset still restores the Example | PASS | `edge2-storage-blocked.json`: every storage access throws (init script); check completed, zero console errors, Reset visible and restored the labelled Example (`postgres:16.4` back in the box); `edge2-storage-blocked-*.png` |
| 3 | `--alter-comment` mock: mismatched claim dropped and counted, verified cards stay live | PASS | `walk-live.json` (`edge3-altered-comment`): counter 0→1, "I can confirm this." dropped with the whole jellyfin report (its supporting quote failed the gate — the report is the unit of drop), gitea card verified and kept, live label present, summary honestly recomputed to "Checked 5 services — 1 with reports"; `edge3-altered-comment-live.png` / `-full.png` (P3 above about the bare row) |
| 4 | 390px: no horizontal scrolling, pill full width and ≥44px, body type ≥16px | PASS | `mobile-brand.json` (`edge4-390`): scrollWidth 390 = innerWidth 390 (no overflow, also verified on the report screen in `design-390-report`); pill 324px wide (full content column) × 48px; lede and pill text 16px; textarea content is the direction's 14px small/data size (floor respected, never below 14px); reset control 44px at 390 (36px is the deliberate desktop-only refinement at ≥641px); `edge4-landing-390.png` |
| 5 | Unchecked pasted compose + F5 keeps the paste with no report; same mid-check | PASS | `walk-persistence.json` (`edge5a-draft-f5`, `edge5b-midcheck-f5` — check response delayed 2.5s, F5 at 600ms): paste kept, no report, check screen; `edge5-draft-f5.png`, `edge5-midcheck-f5.png` |

## Stranger test

Protocol: URL + one-sentence pitch only ("STACKCHECK shows what users actually reported after upgrading each pinned image: verbatim quotes, dispute flags and re-pin steps before you touch your stack"). Task: "Check the example stack and tell me what to skip tonight."

Desktop 1366x625 (`stranger/timeline.json`, `stranger/00-landing-5s.png`):

- 0-1.0s: page loads to networkidle. Landing shows: wordmark + mark, "See what actually broke when people upgraded each pinned image", one sentence ("Paste a docker compose file and see what users reported after each upgrade, with the exact words and the version to go back to"), a labelled Example compose, one black pill "Check this stack".
- 5 seconds: my one sentence — "Paste a docker compose file and it checks what real users reported broke when they upgraded those exact pinned versions." Matches the pitch. No jargon; the only filled element is the pill, so the one action is unambiguous. Hesitations: none. Words not understood: none.
- 1.1s: clicked "Check this stack" (bottom edge y=617.6, inside the fold).
- ~1.2s: report on screen ("Checked 5 services — 2 with reports"). Separate timing run: click → report in 86ms.
- Reading the answer: jellyfin card — "2 users reported hardware acceleration silently reset", red "Not in the release notes" stamp over the 63-word release-note fact, two verbatim linked quotes each carrying "quote checked against the issue body, word for word", and the re-pin step "stay on jellyfin/jellyfin:12.3 and back up /config/encoding.xml before upgrading to 12.4" with a copy button; gitea shows the dispute with both sides.
- What to skip tonight: don't move jellyfin off 12.3. Task completed with zero hesitations and zero wrong clicks. Zero console errors.

390x760 rerun (`stranger-390/`): same flow, pill at y=703 (bottom 751.5, inside the viewport), report renders, zero console errors.

stranger_test: PASS (understood at 5 seconds, task well inside the time budget, zero hesitations on both viewports).

## Design review

Against `design/direction.md` (Swiss Signal meets evidence room) — followed faithfully: warm paper `#F7F5F0` ground, white card, ink pill `#191713` as the single primary action, hairline `#E4E0D6` rules, the one red signal reserved for the "Not in the release notes" stamp (dashed red border, letterpress feel), green reserved for the quote-verification line, Schibsted Grotesk for prose + Geist Mono for the evidence voice. The signature element lands: a card that looks like filed evidence (red stamp + mono verbatim quote + "quote checked against the issue body, word for word" + issue links), not a generated summary. One icon set (lucide) throughout; no illustration-as-imagery; the only drawn element is the flat geometric brand mark. 30% mono share is the data voice doing its job, not the monospace-everywhere default look.

Side-by-side with `taste/mine/` at 1366x625 (`design-1366-landing.png` / `design-1366-report.png` vs `chatgpt-web.png`, `kiro-site.png`): the landing would not look out of place next to ChatGPT's — one card, one heading, one input, one black pill, calm paper. Where it looks less finished than the references: ChatGPT's input carries its affordances inside the bar; Stackcheck's compose box is a plain stock textarea. Kiro shows real content at high polish; Stackcheck's report cards get there, the landing less so.

The three most generic things I see: (1) the stock bordered textarea as the product's primary surface; (2) the helper line under the box stacking four instructions into one fine-print sentence ("Enter checks, Shift+Enter adds a line. No account or token needed. Saved data fetched 2026-12-02.") where the references keep one short line; (3) the brand mark is the most generic possible "checker" mark — a black rounded square with a checkmark, crisp but carrying no identity beyond the name. Design 4: coherent, complete, direction-true; not 5 because a designer would tighten the landing input treatment and helper copy.

## Truth review

- On-screen data: "cached as of 2026-12-02" is the real capture date of `evidence/fixtures-raw/`; counts, maintainer verdicts, the release-note flag and the drop counter are computed from that data (verified live: the mock serving the identical payloads reproduces the same quotes, and one altered comment moves the counter 0→1 with the claim visibly dropped). The example stack is labelled "Example". No decorative numbers.
- Token handling: "Used for this check only. Never saved." verified — the token lives in React state, is cleared after submit, and live/token-error results are excluded from both the client result cache (`api.ts`) and the session record (`session.ts`); the server uses it per request only.
- READMEs and claims: both READMEs state exactly the split the contract demands (live relabel verified against the loopback GitHub-compatible server serving real captured payloads; invalid-token path tested against real GitHub's 401; the LLM classifier key the judged path never uses), and `project/claims.md` records the loopback tests as claim rows plus the caveat that the live relabel was NOT tested against real GitHub with a valid token. `audit_claims.py` exits 0.
- The mock in default mode is honest: 51/51 issues and 4/4 comment threads byte-identical to captured payloads; it 401s like GitHub without the valid token.
- Not tested (stated, not assumed): the valid-token relabel against real GitHub (no credentials exist here — the contract and READMEs route this through the loopback mock and say so); real Chrome Ctrl+Plus zoom (a body-zoom 200% proxy reflowed cleanly with no overlap or horizontal overflow; content scrolls below the halved fold, which is normal); concurrent multi-user load (out of contract scope).

## Measurements

Probe (`latest.json`, all three viewports, production build): zero console errors, zero failed requests, no horizontal overflow at 1440/1366/390, 0% of text under 12px, small-14 share 1.2%, low-contrast share 0 (worst-contrast list empty), all-caps share 2.8% (the `STACKCHECK` tab title; the on-screen wordmark is "Stackcheck"), 0 identifier-style labels, 0 unnamed interactive elements, 0 images without alt, both controls in the fold on every viewport, 85 words above the fold at desktop. Load ~2.5s to networkidle (Google Fonts fetch), report in 86ms after click. Hostile probes (`hostile-probes.json`, `hostile-followup.json`, `offline-probe.json`, `sort-toggle.json`): empty and garbage input both yield the plain message "Paste a docker compose file — the part with image: lines" with aria-invalid and typed text kept; a 250-service paste returns a full report in 83ms; double-click yields exactly 5 cards; back-then-forward restores the report via session; keyboard-only works (Enter submits from the textarea, `:focus-visible` gives the pill a 2px ink outline); aborting `/api/check` yields "The check could not finish. The server may be offline. Try again." with no stack trace and a working Try again; the Sort by risk toggle genuinely re-orders (verified with a compose whose risk order differs from its paste order: jellyfin/nginx swap with aria-pressed tracking).

## What to fix first

1. **Give a live-dropped card an honest empty-row note** (P3 above): after a live drop the affected row shows only the maintainer-verdict section, while never-reported services get "No saved reports for this service yet" — one line like "Dropped by the live quote check — the issue text changed" closes the gap and strengthens the trust story the product is built on.
2. **Align the mobile headline with the direction's 32px** (P3 above): `clamp(28px, 7.5vw, 32px)` computes 29.25px at 390px; either pin 32px at ≤640px or record the deviation in `design/direction.md`.
3. **Landing craft for design 5:** make the compose box feel like the product's primary surface (the references integrate affordances into the input) and cut the four-instruction helper line to one short line plus a detail.

## Evidence

All under `evidence/eval/sprint-01-r1/`:

- `latest.json` — probe, three viewports
- `stranger/` (timeline.json, 00-landing-5s.png, 00-landing-text.txt, 02-report-top.png, 04-localstorage.json), `stranger-390/`
- `walk-persistence.json` — checks 1, 2, 3, 5, 6 + edges 5a/5b; screenshots `check1-*.png`, `check2-*.png`, `check3-*.png`, `check5-landing.png`, `check6-long-paste-cue.png`, `edge5-*.png`
- `walk-live.json` — checks 7, 7b, 8, edge 1, edge 3, P2 re-test; screenshots `check7-*.png`, `check8-real-github-401.png`, `edge1-token-after-f5.png`, `edge3-*.png`, `retest-p2-empty-token-message.png`
- `check9-mock-fidelity.json` — 51/51 + 4/4 byte-identical, 401s
- `check11-audit-claims.txt` — audit exit 0
- `edge2-storage-blocked.json` + `edge2-storage-blocked-*.png`
- `mobile-brand.json` — edge 4 measurements at 390, brand-mark comparison; `check4-brandmark-*-4x.png`
- `pasted-restore-gap.json` + `check1-pasted-*.png`, `check2-savedat-only-expiry.png`
- `hostile-probes.json`, `hostile-followup.json`, `hostile-*-*.png`, `offline-probe.json`, `hostile-offline.png`, `sort-toggle.json`, `zoom-sort.json`, `zoom200-landing.png`, `focus-backforward.json`, `focus-pill.png`
- `design-1366-landing.png`, `design-1366-report.png`, `design-390-landing.png`, `design-390-report.png`

Reproduction scripts under `evaluation/scripts/` (`walk-part1.mjs`, `walk-part2.mjs`, `walk-part3.mjs`, `check9-mock-fidelity.mjs`, `edge2-storage-blocked.mjs`, `mobile-brand.mjs`, `hostile-probes.mjs`, `hostile-followup.mjs`, `offline-probe.mjs`, `pasted-restore-gap.mjs`, `sort-toggle.mjs`, `zoom-sort.mjs`, `stranger-sprint01.mjs`).
