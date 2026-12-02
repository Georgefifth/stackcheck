# Repair round 1 (2026-12-02) — defects from evidence/review/slice-attempt-01

Both lanes failed attempt 01 on shared defect A (visual specialist FAIL, candidate-1; same evidence visible in candidate-2's capture). Candidate-2 additionally failed the hard checks on defect B. Fix BOTH defects in your own implementation (each lane's report is below; both were confirmed in the A/B review and by the operator's captures). Budget: at most 25 minutes of edits, then re-run your acceptance. Harness note: shared-check.mjs is now v4 — its primary-pill assertion measures the FULL bounding box inside the 625px fold (the old assertion only checked "top edge visible"; a visual specialist caught that).

## Defect A — primary pill clipped at the fold (BOTH lanes; visual FAIL)

At desktop 1366x625 with no scrolling, the "Check this stack" pill is cut off at the viewport bottom (candidate-1: label sliced mid-text at y≈604 of 625; candidate-2: only the pill's top curve visible). The approved expectations require the pill fully visible without scrolling at 1366x625.

Fix: tighten the first state's vertical rhythm so the ENTIRE first-state content — heading, sentence, compose label + Example chip, compose box, helper text, and the full pill — fits in 625px at 1366 width. Reduce heading size and line breaks (e.g. max 2 lines at 1366), shorten/space the compose box (fixed max-height ~220-240px with internal scroll is acceptable), trim inter-element margins to the 4px spacing scale. Do not shrink body text below 16px or the pill below 44px tall. Keep the mobile layout working (mobile currently passes: pill >= 44px, no horizontal scroll — do not regress it).

Also from the visual specialist (secondary, fix if cheap): on the RESULT state at both viewports, the first viewport should show the summary line AND at least the red "Not in the release notes" flag and the maintainer verdict line of the first flagged card (they currently sit below the fold). And on mobile result, "Sort by risk" is a full-width bordered button but direction.md calls for a small toggle — make it small/quiet.

## Defect B — bad input returns HTTP 400 (candidate-2 only)

`POST /api/check` with empty/invalid/non-compose input returns 400 with the correct message in the body, so the browser logs a console error on the error path and the state explorer's zero-console-errors gate fails (deterministic; verified solo in production and dev). The message text itself is right ("Paste a docker compose file — the part with image: lines"); the status code is wrong.

Fix: return HTTP 200 for validation outcomes and carry the message in the response body (a check that ran and found bad input is a successful check). Reserve 5xx for server faults. Keep the UI behavior identical (message + typed text preserved). Candidate-1 has no defect B (it returns 200) — if you are candidate-1, no action needed.

## Acceptance before you stop (both lanes)

`npm install && npm run typecheck && npm run test -- --run && npm run build` all green in `app/`, then start your production server (`PORT=418<N> npm run start`) and run:
- `node scripts/browser/shared-check.mjs http://127.0.0.1:418<N> evidence/repair-round-1/candidate-<N> evidence/representative-stack.yml` (from the project ROOT; v4 asserts the pill is FULLY inside the fold — it must PASS)
- `python3 scripts/precheck.py --root candidates/candidate-<N> --url http://127.0.0.1:418<N> --explore` (must be PRECHECK OK, including explore)

Write a short repair note to `app/REPAIR-NOTES.md` (what changed, new screenshots of the first state at 1366x625 saved under `evidence/repair-round-1/candidate-<N>/`). Ports: candidate-1 = 4183, candidate-2 = 4184. Do not touch anything outside `app/` in your workspace.
