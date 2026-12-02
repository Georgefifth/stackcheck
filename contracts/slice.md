# Contract: slice

Written by the builder, reviewed by the evaluator BEFORE any code is written. Agree on what "done" means.
Each line is a behaviour the evaluator can check in a real browser or with a command. Use Given / When / Then.
Tick a box only when the evaluator's report says the behaviour passed.

## Scope

One flow: paste a compose file (or use the labelled example) and get per-service upgrade-risk cards built from verbatim, quote-verified user reports with maintainer verdicts and re-pin steps. Covers the instant demo, the committed representative case, and the bad-input and error paths. Findings semantics: a report renders on a card only when its affected version is newer than the pinned tag and within the pinned-to-newest-covered range (version-matched, never repo-wide).

## Checks

- [ ] Given a first-time visitor with no data and no account, when they click "Check this stack" on the labelled example, then the report appears with the summary line and one card per service in the example stack within 10 seconds of the click, and no login, account or token is requested anywhere on the page.
- [ ] Given the example stack's Jellyfin card, when it renders, then it reads "2 users reported" (per the counting rule in project/claims.md), shows at least two quotes that each link to https://github.com/jellyfin/jellyfin/issues/18584 or its comments with the line "quote checked against the issue body, word for word" under each, shows the red "Not in the release notes" flag directly beside evidence of what the notes do say (the 63-word v12.4 notes rendered on the card or one click away), and shows a re-pin step naming the pinned tag jellyfin/jellyfin:12.3 and the file to back up (/config/encoding.xml); any other matching accounts appear as related report lines and are not counted; the quotes, flag and re-pin step are visible without expanding the row.
- [ ] Given a user-pasted compose file with exact pinned image tags, when they run the check, then one card appears per pinned service; every finding's quote appears in its linked source word for word under the matching rule stated in the report footer (contiguous substring of the stored raw source after collapsing whitespace runs, per project/claims.md); each card that carries a finding also carries a re-pin step naming the pinned tag to return to; and no finding renders for a report whose affected version falls outside the pinned-to-newest-covered range.
- [ ] Given the gate self-test run with the command `npm run test -- --run gate`, when its output shows that a seeded corrupted quote is rejected, then the same seeded input pasted into the app renders without the corrupted claim and the report's drop counter shows the real number of claims dropped during that check, computed from actual gate decisions and never a decorative constant.
- [ ] Given the representative stack's paperless-ngx card, when it renders, then the verdict line states "maintainers classified this as a user configuration error", the finding carries the "weak signal" chip ("reported once, not confirmed") and it is excluded from any confirmed-break count. And given the example stack's Gitea card, when it renders, then its verdict line reads "maintainers and reporters disagree here" with both sides' positions shown as linked quotes.
- [ ] Given any result served from cached data, when it renders, then the report footer reads "cached as of 2026-12-02" beside the token control; when a read-only token is supplied, the check re-runs against live GitHub and every result is re-labelled "live, checked <time>", while an invalid or failed token attempt says so plainly and keeps the cached labels; and no element of a cached result carries a live indicator (no "live" badge, no timestamp newer than the cached date, no "just checked" wording).

## Edge cases

- [ ] Given empty or non-compose input, when they run the check, then the message "Paste a docker compose file — the part with image: lines" appears and what they typed stays in the box.
- [ ] Given a compose mixing one fixture service with one uncached pinned service such as nginx:1.27, when checked, then the uncached service's row shows "No saved reports for this service yet" while the fixture service's card completes normally.
- [ ] Given the committed representative compose file `evidence/representative-stack.yml` (exact image tag strings with the expected reports per service), when pasted and checked, then one card renders per service; every report named in its expected list surfaces on its service's card with a quote that appears word for word in its linked source: grafana/grafana#138872, jellyfin/jellyfin#18584 ("2 users reported"), immich-app/immich#33194, dani-garcia/vaultwarden#7530, paperless-ngx/paperless-ngx#14747; paperless-ngx#14795 appears only as a maintainer-rejected weak signal, never as a confirmed break (the manifest marks it as deliberately included despite its out-of-range version); and the summary line's counts equal the cards actually shown.
- [ ] Given the representative compose file with the Jellyfin pin changed to a tag newer than every fixture report (jellyfin/jellyfin:12.5), when checked, then the Jellyfin card shows no 12.4 findings and a no-reports-for-this-upgrade message, proving findings are version-matched rather than repo-wide.
- [ ] Given any completed check, then the summary line's counts equal the number of cards and the number of cards with findings actually rendered.
- [ ] Given the Check screen with no user edits, then the compose box is preloaded and its content is labelled "Example" on screen.
- [ ] Given a pasted compose whose services all lack cached data (nginx:1.27 and redis:7.2 only), when checked, then the report shows "Nothing reported for these versions" with the cached-as-of note and no invented findings.
- [ ] Given the check endpoint stopped, when a check is run, then the UI says the check failed in plain words and offers to retry.
- [ ] Given a 390px viewport, when the report renders, then the layout is one column with no horizontal scrolling, the compose box and pill are full width, the pill is at least 44px tall, and body type is at least 16px.
- [ ] Given a finding card, when "Copy the re-pin step" is clicked, then the step text is placed on the clipboard (verified by pasting into a target).
- [ ] Given a check that takes over 1 second, while it runs, a progress line names each service as it is checked; a cached check returning in under 1 second may skip it.

## Not in this contract

- Performing or scheduling upgrades; the product is advisory and never touches Docker
- Automatic rollback execution; only written re-pin and restore guidance
- Live GitHub fetching as the default or judged path (the token control is optional enrichment, tested above)
- Non-compose inputs (Kubernetes, systemd, docker run)
- Accounts, saved history, notifications or metrics dashboards
- The "Sort by risk" toggle's ordering preference (styling, left to visual review)
