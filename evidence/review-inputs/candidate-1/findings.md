# Browser findings (this build, lane QA)

Method: `python3 scripts/precheck.py --root . --url http://127.0.0.1:4183 --explore` and `node scripts/browser/shared-check.mjs <url> <outDir> evidence/representative-stack.yml` (shared-check v4, identical for both builds), 2026-12-02. State of record: after repair round 1 (defect A fixed — the primary pill is fully inside the 1366x625 fold, measured y=490.8..542.8; defect B never applied here — bad input returns 200 with the message). No lane or model identifiers appear in the captures.

## Static precheck

- code_lint: ok (warnings only)
- ui_lint: ok (0 warnings)
- typecheck: ok
- tests: ok (13 tests / 4 files, including the gate self-test)
- build: ok (fixture generation first; generation verifies every quote against its raw source and fails the build on mismatch)
- gate self-test command: ok (3/3)
- browser state exploration: ok (no crashes, error literals or mobile overflow)

## Shared browser task — 21/21 assertions PASS

Instant example (core outcome): primary pill visible without scrolling at 1366x625; example labelled "Example"; summary "Checked 5 services — 2 with reports"; Jellyfin card reads "2 users reported"; red "Not in the release notes" flag rendered; "quote checked against the issue body, word for word" line rendered; re-pin step names pinned tag 12.3 and /config/encoding.xml; dispute line "maintainers and reporters disagree here" rendered with both sides; "cached as of 2026-12-02" rendered.

Representative product-use case (user-pasted input from the committed manifest): 5 service cards; grafana #138872 quote rendered; immich #33194 quote rendered; vaultwarden #7530 quote rendered; #14747 verdict "maintainers could not reproduce this and closed it as not a bug" rendered; #14795 verdict "maintainers classified this as a user configuration error" rendered; weak-signal chips rendered; per-card report counts rendered.

Error path: non-compose input shows the plain message and the typed text is preserved in the box.

Mobile 390x760: primary action >= 44px tall; no horizontal scrolling.

Captures (1366x625 and 390x760): desktop.png, desktop-result.png, mobile.png, mobile-result.png in this directory.
