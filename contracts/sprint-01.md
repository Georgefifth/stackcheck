# Contract: sprint-01

Written by the builder, reviewed by the evaluator BEFORE any code is written. Agree on what "done" means.
Each line is a behaviour the evaluator can check in a real browser or with a command. Use Given / When / Then.
Tick a box only when the evaluator's report says the behaviour passed.

## Scope

Three additions to the one existing flow: (1) session persistence — the compose and the completed report survive an F5 via localStorage with a TTL, plus a clean "Reset to Example" control; (2) a design craft lift — geometric SVG brand mark beside the Stackcheck wordmark, clearer primary-vs-secondary pill hierarchy, and the 5-service Example fitting the compose box with the primary pill above the 1366x625 fold; (3) closing contracts/slice.md check 7 — `GITHUB_API_BASE` env support in `app/server/live.mjs` (default `https://api.github.com`), the valid-token "live, checked <time>" relabel verified end to end in a real browser against a loopback GitHub-compatible mock that serves only the real captured payloads in `evidence/fixtures-raw/`, with the real GitHub 401 invalid-token path kept intact. Plus judge-ready docs: repo-root `README.md` and `app/README.md`, and `project/claims.md` kept current.

## Checks

- [x] Given a completed check (the labelled example or a pasted compose), when the user presses F5 while the report is on screen, then the same report re-renders with the compose that produced it restored into the box — no new check runs, no flash of the check screen, and every label still reads exactly what it read before the reload (a cached result still reads "cached as of 2026-12-02", never a live label).
- [x] Given the saved session record in localStorage (the record states its own expiry — an `expiresAt` field or a saved-at timestamp plus the TTL, the TTL value documented in `app/README.md`), when the record is older than that TTL (simulate by setting its expiry — or saved-at — timestamp back past it), then a reload lands on the check screen with no report rendered, the expired record is removed, and the compose box still holds the user's text.
- [x] Given the check screen where the compose box does not hold the Example (after a paste, or after "Check another stack" left a paste in the box), when the user clicks "Reset to Example", then the box shows the labelled Example stack again, the saved session report is cleared (F5 afterwards lands on the Example check screen with no report), and the control is a quiet secondary pill, not a primary action.
- [x] Given every screen, then the "Stackcheck" wordmark carries a crisp geometric SVG brand mark beside it (flat shapes, single mark, no illustration, no photo, no gradient), the same mark on the check and report screens, still legible rendered at 24px.
- [x] Given the landing screen at 1366x625, then the whole "Check this stack" pill renders above the fold (its bottom edge at y <= 625) and the compose box shows the entire 5-service Example without scrolling (no clipped service line). The ink-filled pill is the only filled pill on the screen; secondary controls are quiet outlined pills, so a first-time user names the one action without hesitating.
- [x] Given the box is filled with content taller than itself (a long paste), then it scrolls and shows a visible cue that more content is hidden; the Example itself never needs that cue.
- [x] Given the server started with `GITHUB_API_BASE=http://127.0.0.1:<port>` pointing at the loopback mock (`node app/scripts/mock-github.mjs`, which serves only the real captured payloads in `evidence/fixtures-raw/` and answers `/rate_limit`, `/repos/:owner/:repo/issues/:number` and `.../comments` like GitHub, and serves no synthesized issue text in its default mode), when the user runs the example check and submits the mock's valid token in "Check GitHub now with a read-only token", then the check re-runs and every result re-labels to "live, checked <time>" (the footer data label and the empty-state note both), no "cached as of" wording remains anywhere, the rendered quotes still match their sources, and this is verified end to end in a real browser (evidence in `evidence/live-mock/`).
- [x] Given the server with the default base (no `GITHUB_API_BASE`), when the user submits an invalid token, then real GitHub's 401 produces the plain message "GitHub did not accept that token. Showing saved results instead.", the cached labels are kept ("cached as of 2026-12-02"), and no element carries a live indicator.
- [x] Given the loopback mock running in its default mode, then it serves no synthesized issue text: every issue body, title and comment it returns is byte-identical to a payload captured in `evidence/fixtures-raw/`, and a request without the valid token gets a 401, like GitHub. (The one sanctioned exception is the altered-comment mode of the edge case below, entered only through the flag the mock names in its startup banner and `app/README.md`, where the mock's valid token is also stated.)
- [x] Given `README.md` at the repo root and `app/README.md`, then each says in plain words what Stackcheck is, the instant demo path a judge runs in 10 seconds (no account, no token, no key), the 3-command local run, prior-art credit to UpgradeRiskAnalyzer, augur, landmines and palier, and a real-vs-optional section stating in substance exactly: live relabeling ("live, checked <time>") was tested against a loopback GitHub-compatible server serving real captured payloads, the invalid-token path was tested against real GitHub's 401, and the optional LLM classifier needs a key the judged path never uses.
- [x] Given the repo, when `python3 scripts/audit_claims.py` runs, then it exits 0 with both READMEs written and `project/claims.md` updated (every number in public copy traceable to the ledger; the loopback-mock live test recorded as a claim row).

## Edge cases

- [x] Given the report restored after F5, when the user then submits a token, then the live check runs against the same compose and behaves exactly as on a fresh report (no duplicate cards, no stale label).
- [x] Given localStorage unavailable (an init script or blocked site data that makes storage access throw), then the app still completes a check in-session without errors, simply without persistence, and "Reset to Example" still restores the Example.
- [x] Given a live re-check where one report's quote no longer matches its source (start the mock with its altered-comment flag, named in the startup banner and `app/README.md`), then that claim is dropped and counted in "Claims dropped by the quote check", and the cards that verified stay labelled live.
- [x] Given the landing screen at 390px, then the new mark, pills and box do not break the existing one-column layout: no horizontal scrolling, the pill stays full width and at least 44px tall, body type stays at least 16px.
- [x] Given a pasted compose that has not been checked, when the user presses F5, then the check screen reloads with their paste still in the box and no report rendered; and given a check still running when F5 is pressed, the same holds.

## Not in this contract

- Anything contracts/slice.md already excludes: performing upgrades, automatic rollback execution, non-compose inputs, accounts/history/dashboards
- Deployment, the public repo and Devpost (human-only, stage 7)
- LLM classifier behaviour beyond "not broken and not claimed"
- New report content, new services in the fixture store, or changes to findings semantics
