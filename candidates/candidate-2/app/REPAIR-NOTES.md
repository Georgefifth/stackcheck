# Repair notes — round 1 (2026-12-02), candidate-2

Source defect report: `candidates/repair-round-1.md` (from `evidence/review/slice-attempt-01`).
Budget: ~10 minutes of edits. All changes inside `app/`.

## Defect A — primary pill clipped at the fold (1366x625)

Tightened the first state's vertical rhythm in `src/styles.css`:

- `.column` page padding: 48px top/bottom → 24px (`--space-5`).
- `.headline`: 52px → 40px, line-height 1.1 → 1.15 (two lines at 1366; mobile keeps 32px). Margin under heading: 12px → 8px.
- `.lede` margin below: 16px → 12px.
- `.compose-box`: capped at `max-height: 224px` with internal scroll (long pastes can no longer push the pill below the fold); `rows` 10 → 9 in `App.tsx` so the visible box sits just under the cap.
- `.btn-primary` margin-top: 16px → 12px.

Body text stays ≥ 16px, the pill stays 48px tall (≥ 44px), and the 390px mobile layout is unchanged (mobile still passes its 44px + no-horizontal-scroll assertions).

Measured after repair (Playwright, 1366x625): pill spans y=528..576 (bottom 576 of 625) — fully inside the fold. Heading now 2 lines.

## Defect B — POST /api/check returned HTTP 400 on bad input

- `server/index.mjs`: the validation branch (empty / non-compose input) now returns **HTTP 200** with `{ error: 'Paste a docker compose file — the part with image: lines' }` in the body. 4xx/5xx are reserved for transport and server faults (the 500 on a fixture-read failure is untouched). Message text unchanged.
- `src/api.ts`: `runCheck` detects the `error` field on a 200 body and throws the same message through the existing error path, so the UI behavior is identical (inline message, typed text preserved in the box). The error body is never written to the result cache.

This removes the browser console error ("Failed to load resource: ... 400") that failed the state explorer's zero-console-errors gate.

## Secondary fixes (from the visual specialist)

- Result state first viewport (desktop 1366x625 and mobile 390x760) now shows the summary line, the red "Not in the release notes" flag and the first card's maintainer verdict line without scrolling (tightened rhythm above; measured: desktop summary bottom 64, flag 122..148, verdict 216..237; mobile flag 241..267, verdict 355..397 of 760).
- "Sort by risk" on mobile is now a small quiet toggle (`.btn-sort`: transparent border/background, muted text, 8px 12px padding) instead of a full-width bordered button — per `design/direction.md`, which borrowed the severity sort toggle as a quiet control. It keeps its 44px tap height and gains ink/border while pressed.

## Acceptance after repair (from the project root /home/yap/Test/Zyrelyx)

- `npm install`, `npm run typecheck`, `npm run test -- --run` (18/18), `npm run build` — all green in `app/`.
- Production server: `PORT=4184 npm run start` from this app.
- `node scripts/browser/shared-check.mjs http://127.0.0.1:4184 evidence/repair-round-1/candidate-2 evidence/representative-stack.yml` — **SHARED CHECK OK**, 21/21 PASS, including v4 "primary pill FULLY visible without scrolling (1366x625)" and the bad-input path (message shown, typed text preserved).
- `python3 scripts/precheck.py --root candidates/candidate-2 --url http://127.0.0.1:4184 --explore` — **PRECHECK OK** (code_lint, ui_lint, typecheck, tests, build, gate self-test, explore).
- Bad-input HTTP check: `POST /api/check` with `"hello world"` and with `""` → 200 + message in body; valid compose → 200 with a real result.

Fresh captures of the first state at 1366x625 (plus result/mobile) are in
`/home/yap/Test/Zyrelyx/evidence/repair-round-1/candidate-2/` (`desktop.png`, `desktop-result.png`, `mobile.png`, `mobile-result.png`).
