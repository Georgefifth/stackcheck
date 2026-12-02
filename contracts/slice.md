# Contract: slice

Written by the builder, reviewed by the evaluator BEFORE any code is written. Agree on what "done" means.
Each line is a behaviour the evaluator can check in a real browser or with a command. Use Given / When / Then.
Tick a box only when the evaluator's report says the behaviour passed.

## Scope

One flow: paste a compose file (or use the labelled example) and get per-service upgrade-risk cards built from verbatim, quote-verified user reports with maintainer verdicts and re-pin steps. Covers the instant demo, the representative 5-service recall-check case, and the bad-input/error paths.

## Checks

- [ ] Given a first-time visitor with no data and no account, when they click "Check this stack" on the labelled example, then result cards appear within 10 seconds and the page never asks for a login.
- [ ] Given the example results, when the Jellyfin v12.4 card renders, then it reads "2 users reported" with verbatim quotes linking to real issues, a "not in the release notes" flag with the 63-word notes as evidence, and a re-pin step naming v12.3 and the file to back up.
- [ ] Given a user-pasted compose file with exact pinned image tags, when they run the check, then one card appears per pinned service and findings appear only where a quote matched a real fetched issue body verbatim.
- [ ] Given a proposed finding whose quote cannot be traced verbatim to a fetched source, when results render, then the claim is dropped and a visible count says how many unverifiable claims were dropped.
- [ ] Given a report maintainers rejected or disputed (labels, close reason, or in-thread dispute), when its card renders, then the maintainer verdict is shown on the card and the finding is visibly downgraded, never presented as a confirmed regression.
- [ ] Given any result served from cached data, when it renders, then its "cached as of 2026-12-02" label is visible with the option to add a read-only GitHub token for live data, and no output implies live freshness it does not have.

## Edge cases

- [ ] Given empty or non-compose input, when they run the check, then a plain-language message says what the app needs (a compose file with `image:` lines) and what they typed stays in the box.
- [ ] Given a pinned service with no cached data, when results render, then its card says no cached reports were found for that service yet, and the rest of the stack still completes normally.
- [ ] Given the representative 5-service recall-check stack (grafana, jellyfin, immich, vaultwarden, paperless-ngx at their fixture pins), when checked, then every known report from evidence/recall-check.md surfaces with its user count, and paperless-ngx#14795 shows only as a maintainer-rejected weak signal, never as a confirmed break.

## Not in this contract

- Performing or scheduling upgrades; the product is advisory and never touches Docker
- Automatic rollback execution; only written re-pin/restore guidance
- Live GitHub fetching on the judged path (token path is optional enrichment)
- Non-compose inputs (Kubernetes, systemd, docker run)
- Accounts, saved history, or notifications
