# Spec: STACKCHECK

## Users and stories

- As a homelabber with 12 pinned images in one compose file, I paste my compose file and see what users actually reported after upgrading each service, so that I can decide what to bump tonight and what to leave pinned. Accepted when pasting a valid compose file yields one card per pinned service within 10 seconds, each finding quoting a real linked issue.
- As the same homelabber, I see who disputes each report and what maintainers concluded, so that I do not chase a user error or panic over a contested claim. Accepted when every card shows maintainer verdicts (comments, labels, close reason) and any maintainer rejection downgrades the card visibly.
- As the same homelabber, I get a concrete rollback or re-pin step per risky service, so that I can upgrade safely or decline with a plan. Accepted when each warning-level card carries a re-pin/restore step naming the exact tag or file to back up.
- As a judge with no data and no account, I click "Check this stack" on the labelled example stack and see real verified cards in seconds, so that I understand the product in ten seconds. Accepted when the example path completes in under 10 s with zero login, zero token and the Jellyfin card visible.

## Core flow

1. Land: one sentence ("See what actually broke when people upgraded each pinned image"), the example stack preloaded in the compose input, primary action "Check this stack".
2. Click check (or paste your own compose file first): services are parsed from `image:` lines — repo, image and exact pinned tag extracted.
3. Each pinned service is matched to its GitHub repo and version; release notes and issue reports are read from the server response cache first (an optional read-only GitHub token enriches live), with the data's as-of date labelled. A report is matched only when its affected version is newer than the pinned tag and within the pinned-to-newest-covered range — findings are version-matched, never repo-wide.
4. Findings pass the quote-or-drop gate: a finding renders only if its quote matches the fetched issue body verbatim; the rest are dropped and counted.
5. Result: one card per service — "N users reported …", severity and confidence (absorbed from UpgradeRiskAnalyzer's schema), verbatim quotes with links, maintainer verdicts and disputes, "not in the release notes" where notes were checked, and a re-pin/rollback step (palier-style). Weak signals stay visibly weak.

## Product value

- Current workflow: Before each update round the user opens each image's GitHub releases page, reads the changelog, hand-searches that repo's issues for the target version, and decides per service — by estimate about 20 minutes or more for a 12-service stack (unmeasured estimate; kept out of public copy per project/claims.md until timed), and it still misses breakage the notes omitted (Mealie's maintainer, verbatim: "it slipped my mind"). The 5-service version of this ritual is measured by the recall check itself: 50 issue candidates hand-classified, 24 tied to an upgrade on the initial read, 21 surviving maintainer scrutiny after 3 maintainer rejections. Repeatable for comparison: the same stack, the same version pairs, timed and itemized per service.
- Representative case: The committed 5-service stack `evidence/representative-stack.yml` (grafana 13.1.4, jellyfin 12.3, immich-server v3.1.0, vaultwarden 1.36.0, paperless-ngx 3.3.0) with its expected-reports manifest — outside the bundled example, prepared from public issue data with provenance recorded in evidence/recall-check.md and raw sources in evidence/fixtures-raw/.
- Required capabilities: parse compose `image:` pins; match pins to repos/versions; serve cached notes and issue quotes with as-of dates; run the quote-or-drop gate; render cards with counts, maintainer verdicts, disputes, release-note-omission flags and re-pin steps; degrade gracefully to "no cached data" for unknown services.
- Observable payoff: in one paste the user sees, before touching anything, which services have reported breakage and exactly how people recovered — an outcome that currently takes 20+ minutes of archaeology and still misses the two verified omissions. Falsification: if a competent homelabber cannot identify what to skip or how to roll back within one minute of results, the advantage is disproved.
- Next use or one-off payoff: the payoff is complete in one session (a go/no-go list for tonight's updates), and the re-pin step is reused after any future upgrade when the user needs to reverse one service; the compose file can be re-pasted after bumping to re-check against new versions.

## Architecture

Smallest stack that works. Each piece marked browser / our server / third party.

- Vite + React + TypeScript SPA: the entire product surface (browser). Boring, judge-runnable, one command to dev.
- Node/Express (or Vite middleware in dev) check endpoint: compose parsing, fixture/cache resolution, quote-or-drop gate, response assembly (our server).
- Compose parser: small deterministic YAML image-pin extractor (our server; real logic, no regex soup over whole file — `yaml` library, pinned).
- Verified fixture store: JSON of the recall-check data — real issue bodies, release notes, maintainer verdicts, fetched 2026-12-02 (our server, static; labelled "cached as of 2026-12-02").
- Response cache: in-memory + localStorage TTL cache so repeat checks and judging never hit GitHub (our server + browser).
- LLM classifier (optional path): one structured-output call that proposes findings from fetched text; server-side key when configured (third party). The quote-or-drop gate is deterministic and runs whether or not the LLM is configured, so the judged demo never depends on a third party.
- GitHub REST: live enrichment only, via an optional user-provided read-only token held in memory for the session, never stored (third party; never on the judged path).

## Judge-runnability

- Public URL, no login: the entire instant demo runs from cached fixtures — no account, no token, no key. The example stack is preloaded and one click runs it. (Deployment itself waits for the human's go-ahead; until then the identical build runs at the local URL.)
- Local run: `npm install` → `npm run dev` → open http://localhost:5173.
- External services, their quotas and the fallback if they fail: GitHub REST unauthenticated is 60 req/h per IP — the fallback is the design: cached fixtures + server/client response cache mean judging makes zero GitHub calls. With a user token (5,000 req/h) live enrichment is possible and every result stays labelled with its data source and as-of date. The LLM (optional) has a fallback: deterministic quote-and-extract classification from cached data.

## Data

Stored: the verified fixture store (issue bodies, quotes, links, maintainer verdicts, release notes, all public data, fetched 2026-12-02), and a TTL response cache. Computed: parsed service pins, quote-verification results, report counts ("2 users reported"), severity/confidence labels, release-note-omission flags. Example data: the bundled example stack is labelled "Example" on screen. User-pasted compose files are processed in memory per request and never persisted. Nothing is fabricated: every rendered quote traces to a real fetched issue body.

## Risks

| Risk | Likelihood | Mitigation | Cut line |
|---|---|---|---|
| GitHub rate limit during judging | High if unguarded | Judged path makes zero GitHub calls (fixtures + dual cache); live path optional | Drop live enrichment entirely |
| LLM key unavailable or flaky | Medium | Deterministic quote-or-drop pipeline ships the demo without any LLM | Ship cache+gate only; LLM becomes post-freeze polish |
| False positives swamp a 12-service paste | Medium | Version-matched filtering, maintainer-verdict downgrade, weak-signal demotion row | Cut weak signals to a single collapsed line |
| Quote-gate rejects LLM wording | Low | LLM is a classifier, never an author; gates run on fetched text | Only verbatim-quote findings render |
| Cache looks stale/misleading | Medium | Every result labelled "cached as of 2026-12-02 — add a read-only token for live data" | Hide live claims entirely when stale |

## Sponsor tool plan

none

## Out of scope

- Performing the upgrade — advisory only; no Docker socket access, no daemon, no writes to any system
- Executing rollback automatically — re-pin and restore guidance only, never touching running containers
- Other package ecosystems (npm, NuGet, pub.dev, PyPI) — docker compose image tags only
- Accounts, saved stacks, notifications, monitoring dashboards or metrics
- Non-compose deployments (docker run one-liners, Kubernetes manifests, systemd)
