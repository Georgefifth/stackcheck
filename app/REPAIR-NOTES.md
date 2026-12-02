# Repair round 1 — candidate-1

Date: 2026-12-02. Scope: `app/src/styles.css` only (plus a rebuilt `dist/`). No contracts, fixtures or tests changed.

## Defect A — primary pill clipped at 1366x625 (fixed)

The first state was taller than the 625px fold, so the bottom of the primary pill was cut off. I tightened the desktop rhythm inside a `@media (min-width: 641px)` block, leaving the mobile layout untouched:

- Heading: 52px → 38px, line-height 1.05 → 1.08, bottom margin 12px → 8px. Measured: 2 lines at 1366px.
- Lede: allows the full 782px card width (`max-width: none`), 17px → 16px, margin 16px → 12px, so it wraps to 2 lines instead of 3.
- Compose label row: margin 8px → 4px.
- Compose box: fixed `height: 176px` (was `min-height: 180px` and content-driven) with internal scroll, per the repair note.
- Helper text margin 8px → 4px.
- Primary pill margin 12px → 8px; height stays 52px.
- Card padding reduced vertically (16px top / 16px bottom), brand 20px → 18px, shell top padding 16px → 12px, note margin 16px → 8px.

Measured result with the production build at 1366x625: pill spans y=490.8..542.8, i.e. **fully inside the 625px fold with 82px to spare**. Heading is 2 lines. Body text stays 16px, pill stays 52px tall.

Mobile: the `max-width: 640px` rules are unchanged for the first state, so the pill stays 48px tall and there is no horizontal scroll (shared-check v4 confirms).

## Defect B — bad input status (already correct, re-confirmed)

`POST /api/check` with `{"compose":"hello world"}` returns **HTTP 200** with `{"error":"Paste a docker compose file — the part with image: lines","bad_input":true,...}`. The UI still shows the message and preserves the typed text. No change needed; the shared-check error-path assertions pass.

## Secondary fixes

- **Mobile "Sort by risk"** (done): removed the full-width rule. It is now a small quiet toggle — auto width (measured 109px), transparent background/transparent border, 14px/500 text, still 44px tall for the tap target. The pressed state gets the bordered surface.
- **Result state first viewport showing the red flag + first maintainer verdict** (not done): measured positions at 1366x625 are flag y=795 and verdict line y=903, i.e. ~300px below the fold. Bringing them into the first viewport would require restructuring the card (e.g. moving verdict/flag ahead of the evidence quotes or duplicating them in the header), which is a content/UX change rather than a cheap rhythm tweak. Left as-is.

## Acceptance (all run from the real project root with the workspace's production server)

- `npm install`, `npm run typecheck`, `npm run test -- --run` (13/13), `npm run build`: green.
- Production server: `PORT=4183 npm run start` from `candidates/candidate-1/app`.
- `node scripts/browser/shared-check.mjs http://127.0.0.1:4183 evidence/repair-round-1/candidate-1 evidence/representative-stack.yml`: **SHARED CHECK OK** (21/21, including "primary pill FULLY visible without scrolling (1366x625)").
- `python3 scripts/precheck.py --root candidates/candidate-1 --url http://127.0.0.1:4183 --explore`: **PRECHECK OK** (code_lint, ui_lint, typecheck, tests, build, gate tests, explore).

Screenshots: `evidence/repair-round-1/candidate-1/desktop.png` (fresh 1366x625 first state), plus `desktop-result.png`, `mobile.png`, `mobile-result.png` from the same v4 run.
