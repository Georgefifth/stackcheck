# Claims ledger: STACKCHECK

Every public claim (README, Devpost, video, UI) must trace to evidence here. `python3 scripts/audit_claims.py` runs each row's evidence: `cmd` must exit 0, `file` must exist, `url` must return HTTP 200.

| Claim | Evidence | Kind |
| --- | --- | --- |
| Release notes under-report breaking changes; the real reports live in issues (two verified omissions: Jellyfin v12.4's 63-word notes, Immich v3.4.0's 1,909-word notes) | evidence/recall-check.md | file |
| The Jellyfin v12.4 card reads "2 users reported hardware acceleration silently reset", counted per the rule below | evidence/fixtures-raw/jellyfin-18584-comments.json | file |
| Every rendered quote appears word for word in its linked source under the matching rule below | evidence/recall-check.md | file |
| The quote-or-drop gate rejects a seeded corrupted quote (3 tests pass) | cd app && npm run test -- --run gate | cmd |
| The example report appears 99 ms after the click (measured at slice evaluation; the sprint-01 re-check still completes in well under a second) | evaluation/slice-round-1.md | file |
| Uncurated recall: 24 of 50 issue candidates tied breakage to an upgrade on the initial read (48%), 3 maintainer-rejected, 21 survived maintainer scrutiny (42%) across 5 uncurated services (one broad query) | evidence/recall-check.md | file |
| Maintainer disputes and rejections are shown, never hidden (Gitea #37390 dispute, paperless-ngx #14795 maintainer rejection) | evidence/fixtures-raw/gitea-37390-comments.json | file |
| The instant demo works with no account, no token and no key, on the labelled example stack | evidence/example-stack.yml | file |
| The representative product-use case is reproducible from a committed input and expected list | evidence/representative-stack.yml | file |
| GitHub's unauthenticated REST limit is 60 requests per hour, so the judged path never calls GitHub | https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api | url |
| Issue-mining prior art is credited openly (UpgradeRiskAnalyzer, augur, landmines, palier); this build is the compose-native, zero-install, quote-or-drop packaging | evaluation/idea-cross-check.md | file |
| Live re-check re-labels every result "live, checked <time>" — verified end to end in a real browser against a loopback GitHub-compatible server serving real captured payloads | evidence/live-mock/live-relabel.json | file |
| The invalid-token path fails against real GitHub's 401 with a plain message and keeps the cached labels | evidence/live-mock/real-github-401.json | file |
| On live re-check the quote-or-drop gate drops and counts a claim whose source text changed | evidence/live-mock/altered-comment.json | file |
| A completed check survives F5 (report and compose restored within a 30-minute TTL) and "Reset to Example" clears it | evidence/sprint-01/persistence.json | file |
| 69% of the demo video is real product footage (101.1 s live of 145.7 s, measured from the render timeline) | demo/remotion/src/timeline.json | file |
| Final rendered demo MP4 (`submission/assets/demo.mp4`, 31.8 MiB / 33.4 MB, 145.7 s, 1920x1080) passes decode and silence audit | evidence/demo-audit/verification.json | file |
| Deployed live on Vercel and reachable with zero login | https://stackcheck-zyrelyx.vercel.app | url |
| Public GitHub repository reachable with MIT LICENSE and README | https://github.com/Georgefifth/stackcheck | url |
| All 14 unit tests pass (parse, version matching, fixtures, quote-or-drop gate) | cd app && npm run test -- --run | cmd |
| 10 of 10 real-input fixture cases pass (5 public compose sources + 5 edge/negative cases) | evaluation/fixture-results.md | file |
| Zero console errors or warnings on the live Vercel URL via headless Chromium | evidence/probe/latest.json | file |

## Definitions (rules the on-screen quotes and numbers must follow)

- Quote matching rule: a rendered quote must be a contiguous substring of the stored raw source text (issue body, issue title, or issue comment) after both sides have whitespace runs collapsed to single spaces. On-screen, each quote carries the line "quote checked against the issue body, word for word", and the report footer states the rule. Verbatim issue titles are a valid quote source and are labelled "issue title".
- Counting rule: a card's "N users reported" is the number of distinct GitHub accounts, reporter included, whose issue or comment text matched the same symptom. The Jellyfin v12.4 count of 2 is the reporter plus the exact "I can confirm this." confirmation; the VA-API-to-AMF variant renders as a related report line and is not counted. Cards never count anonymous or unverifiable sources.
- Findings definition (mirrored from contracts/slice.md Scope so on-screen summary counts cannot drift from the graded semantics): a report is version-matched when its affected version is newer than the pinned tag and within the pinned-to-newest-covered range; a version-matched report whose quote passes the matching rule renders as a finding when maintainers have not rejected or closed it as not planned, and as a disputed finding when maintainers disagree with the reporters; a maintainer-rejected or closed-not-planned report — and any deliberately included out-of-range fixture — renders only as a weak signal, always excluded from confirmed-break counts.

## Measured figures kept out of public copy

- The "about 20 minutes" current-workflow figure for a 12-service stack is an unmeasured estimate. It stays out of README, Devpost and video copy until timed, or is labelled an estimate where it appears.

## Status notes (kept current)

- Verified 2026-12-02: the two release-note omissions, the recall counts, the dispute and rejection fixtures, the rate-limit figure (re-fetched by the round-4 cross-check and the contract review).
- Verified 2026-12-02 (sprint-01): the F5 session restore and Reset to Example (evidence/sprint-01/persistence.json); the live relabel against the loopback GitHub-compatible mock and the real-GitHub 401 invalid-token path (evidence/live-mock/). The live relabel was NOT tested against real GitHub with a valid token — no credentials exist in this environment; the READMEs state this split exactly.
- To be shown at slice evaluation: the quote-or-drop gate behavior on the seeded corrupted quote, the zero-call judged path, and the on-screen counts equal to the cards shown.
