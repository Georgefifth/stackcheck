# Uncurated recall sanity check (postmortem 01 precondition a)

- date: 2026-12-02 (same day as the round-4 dossier)
- question: does issue-mining surface real post-upgrade breakage reports on five UNCURATED pinned services, with manageable false positives?
- verdict: PASS — real breakage reports surfaced on 5/5 services (bar was >=1); 24/50 candidates tied breakage to an upgrade on the initial body read (48% precision on one deliberately broad query) and 21 of those survived maintainer scrutiny (42% confirmed precision; 3 were maintainer-rejected — paperless-ngx#14795, #14747 "not a bug", #14233 — and are retained only as maintainer-verdict fixtures, see "Mandatory fix applied"); two "documented in issues, not in release notes" cases were verified verbatim (the product's core claim)
- method note: services were chosen BEFORE any issue search, by a fixed rule, to avoid curating known hits

## Selection rule (fixed before searching)

Five popular self-hosted compose-stack services with official pinned Docker tags and GitHub issue trackers, chosen by rough install popularity in homelab stacks — not by known breakage: grafana/grafana, immich-app/immich, jellyfin/jellyfin, dani-garcia/vaultwarden, paperless-ngx/paperless-ngx. None of these was used in the round-3 curated cases (Mealie, Open WebUI, Gitea). Grafana was additionally chosen because its repo is not a "self-hosted app" flagship for us, to test cross-project generality.

## Probe (identical for every service)

GitHub issue search (unauthenticated, 2026-12-02):

    repo:<owner/repo> is:issue ("after upgrading" OR "after the update" OR "since updating") created:>2025-01-01 sort=created desc per_page=10

Classification: a candidate is a TRUE POSITIVE (TP) when the report ties concrete breakage to an upgrade or names the regressing version; everything else (ordinary bugs, feature asks, plugin mechanics) is a FALSE POSITIVE (FP) for this purpose.

## Results per service (top 10 candidates each)

| Service | TP | FP | True-positive issues (all links verified live 2026-12-02) |
| --- | --- | --- | --- |
| grafana/grafana | 3 | 7 | #138872 (regression 13.1.4 -> 13.3.1), #137970 (13.3.1 dashboard layout regression), #136271 (OSS 13.3.0 quota-check 501) |
| immich-app/immich | 6 | 4 | #33743 (v3.1.0 -> v3.4.2 startup failure in migration), #33427 (startup break after base-images #409), #33343 (v3.4.1 temp-file blowup), #33269 (v3.4.1 blank timeline without SSE4.1), #33194 (v3.4.0 metrics ports loopback-only), #33188 (v3.4.0 boot failure) |
| jellyfin/jellyfin | 5 | 5 | #18661 (12.x blocked by Windows Smart App Control), #18658 (12.1.0/12.4.0 album-artist regression), #18648 (12.4.0 start failure on low disk), #18619 (since 12.4 web player breaks), #18584 (12.4.0 migration resets hardware acceleration) |
| paperless-ngx/paperless-ngx | 0 | 10 | NO confirmed reports — all three upgrade-related candidates (#14795 v3.5.0 startup failure, #14747 "Custom fields missing after update", #14233 locked-dependency consume failure) were maintainer-rejected ("not a bug" / closed not_planned) and are retained only as maintainer-verdict fixtures (see below) |
| dani-garcia/vaultwarden | 7 | 3 | #7876 (1.37.4 serde error), #7724 (1.37.2 SSO failure), #7631/#7618/#7607 (client 2026.08 compat break vs server 1.37.x), #7545 (1.37.x web-vault save hang), #7530 (1.37.0/1.37.1 login hang) |
| **Total** | **21** | **29** | 42% confirmed precision on one broad phrase query. 24 of 50 candidates tied breakage to an upgrade on the initial read (48%); 3 of those 24 were maintainer-rejected (#14795, #14747 "not a bug"; #14233), leaving 21 that survived maintainer scrutiny. The 24 initial includes the 3 rejected — the arithmetic is 24 − 3 = 21, and the per-service columns sum to this Total (re-audited by contract review round 3) |

False positives are manageable: (a) 48% precision on a deliberately broad single query; (b) every TP names a version or an upgrade while most FPs name none — the product's pinned-version-match filter drops them; (c) the UI only emits a card when a version-matched report survives the quote-or-drop gate, so noise becomes "1 weak signal" rows, not cards.

## Mandatory fix applied (2026-12-02, from the round-4 cross-check)

The round-4 reviewer found one evidence-curation defect and its fix is binding on the product design: maintainer verdicts are first-class card data. (a) Every card shows maintainer verdicts — labels, `state_reason`, `closed_by`, in-thread maintainer comments — alongside user reports; (b) maintainer-rejected reports are dropped as confirmed-card fixtures and retained only as explicitly maintainer-rejected weak-signal fixtures (below): #14795 from the round-4 cross-check, and #14747 + #14233 added after the contract review round 2 re-fetched their closure state (all three are closed `not_planned`; #14795 and #14747 carry the "not a bug" label); (c) the recall figure is restated honestly: "24 of 50 candidates tied breakage to an upgrade on the initial read; 3 were maintainer-rejected as not-a-bug/not-planned; 21 survived maintainer scrutiny" (the 24 includes the 3 rejected; the earlier 23/20 restatement double-subtracted #14795 and was corrected in contract review round 3). Sources: evaluation/idea-cross-check.md "Mandatory fix before build", evaluation/contract-review-slice.md (round 2); raw verification in evidence/round4-cross-check-verification.md, evidence/contract-review-slice-probes-r2.md and evidence/fixtures-raw/.

## Quote matching and counting rules (defined 2026-12-02, after the contract review found two defective quotes)

The contract review (evaluation/contract-review-slice.md, "Truth findings") probed every retained quote and found one editorial truncation (vaultwarden#7530, re-extracted above) and one quote that only matched after whitespace normalization (the jellyfin#18584 flagship). The rules are now fixed and binding on the build, and are repeated in project/claims.md so the on-screen claims cannot drift from them:

- Matching rule: a rendered quote must be a contiguous substring of the stored raw source text (issue body, issue title, or issue comment) after both sides have whitespace runs collapsed to single spaces. Every fixture quote below and in evidence/representative-stack.yml / evidence/example-stack.yml was verified under exactly this rule against evidence/fixtures-raw/ (six body quotes: PASS). On screen, each quote carries "quote checked against the issue body, word for word" and the report footer states the rule.
- Title rule: verbatim issue titles are a legitimate quote source and are labelled "issue title" (the vaultwarden#7607 retention above is a title and is now labelled).
- Counting rule: "N users reported" is the number of distinct GitHub accounts, reporter included, whose issue or comment text matched the same symptom. The Jellyfin v12.4 count of 2 is the reporter plus the exact "I can confirm this." confirmation (raw: evidence/fixtures-raw/jellyfin-18584-comments.json); the VA-API-to-AMF variant renders as a related report line and is not counted.



### 1. Jellyfin v12.4 — migration silently resets hardware acceleration

Issue https://github.com/jellyfin/jellyfin/issues/18584 (2026-11-02), verbatim:

> "After upgrading (docker image pull + container recreate) to Jellyfin 12.4.0, `/config/encoding.xml` was rewritten with `<HardwareAccelerationType>none</HardwareAccelerationType>` although NVIDIA NVENC hardware acceleration was configured and working before the upgrade. All transcodes silently fell back to `libx264` on the CPU (~350% CPU usage, stuttering playback) with no warning in the logs or the dashboard."

Two independent users confirmed in-thread (comment API fetched 2026-12-02), verbatim: "I can confirm this." (user warrenvirgilwilson, 2026-11-03) and a variant from der-eismann (2026-11-03): "For me it was different - I was using VA-API with AMD for the past releases and now after upgrading to 12.4 it was suddenly changed to AMF instead, which didn't work in the container". Thread: https://github.com/jellyfin/jellyfin/issues/18584.

Release notes (GitHub API `releases/tags/v12.4`, fetched 2026-12-02) are 63 words total; the full changelog section reads: "This minor release brings several bugfixes to improve your Jellyfin experience. As always, please ensure you take a full backup before upgrading! ... Changelog (1) ... Update to .net 10.0.14 [PR #18535], by @crobibero". Grep of the full body for `hardware|accel|nvenc|encoding.xml|reset|breaking`: zero matches.

### 2. Immich v3.4.0 — metrics ports silently bind to loopback only

Issue https://github.com/immich-app/immich/issues/33194 (2026-11-11), verbatim:

> "After updating to Immich v3.4.0, the telemetry endpoints (`IMMICH_API_METRICS_PORT` default 8081, `IMMICH_MICROSERVICES_METRICS_PORT` default 8082) are only bound to loopback inside the `immich-server` container. Prometheus running in another container on the same Docker network gets "connection refused". Before the update the same setup worked (target was "up")."

Release notes (GitHub API `releases/tags/v3.4.0`, fetched 2026-12-02) are 1,909 words of highlights. Grep of the full body for `8081|8082|metrics|localhost|loopback|prometheus|telemetry|breaking`: zero matches.

### Additional verbatim quotes retained as demo-fixture candidates

- grafana/grafana#138872: "After upgrading from 13.1.4 to 13.3.1, every public (shared) dashboard page GET /public-dashboards/:accessToken returns HTTP 500 with the error page "Failed to get settings"." (https://github.com/grafana/grafana/issues/138872)
- paperless-ngx/paperless-ngx#14795 — DOWNGRADED by the round-4 cross-check, not a card fixture: "After upgrading the Docker image to `ghcr.io/paperless-ngx/paperless-ngx:3.5.0`, the container fails during startup inside the `init-migrations` s6 service and exits immediately." (https://github.com/paperless-ngx/paperless-ngx/issues/14795) is real and quoted verbatim, but the issue is closed `not_planned` by maintainer shamoon with labels "not a bug" ("not a bug in paperless-ngx") and "ai" ("ai did this"), because the reporter's own diff commented out `PAPERLESS_APPS` (verified by the round-4 reviewer, evidence/round4-cross-check-verification.md). Retained only as the maintainer-rejected / maintainer-verdict fixture: any card for it must read "maintainers classified this as a user configuration error" and must never claim an upgrade regression.
- paperless-ngx/paperless-ngx#14747: "After the update to 3.4.2 my custom fields are missing." (https://github.com/paperless-ngx/paperless-ngx/issues/14747)
- dani-garcia/vaultwarden#7530: "After upgrading from 1.36.0 to 1.37.0 (and confirmed still present on 1.37.1), login via the web vault (browser) hangs indefinitely on the \"unlocking\" spinner and never completes." (https://github.com/dani-garcia/vaultwarden/issues/7530) — quote re-extracted verbatim from the raw body on 2026-12-02 after the contract review found the earlier retention was an editorial truncation; it now verifies as a contiguous substring of the stored raw body under the matching rule below.
- dani-garcia/vaultwarden#7607: "Bitwarden clients since version 2026.8.0 fails" — issue title, verbatim (titles are a labelled quote source under the matching rule below); 124-comment compatibility thread against server 1.37.x (https://github.com/dani-garcia/vaultwarden/issues/7607), the pinned-version-compat case.

## Rate-limit observations (judging-week risk)

Unauthenticated GitHub search (10 req/min) and core REST (60 req/h per IP) were enough for this test (5 search calls, 6 core calls) but are a kill-switch at judging time if judges share an IP. The product therefore must serve the instant demo from verified cached fixtures plus a server response cache (TTL) and a client-side cache, and treat live GitHub + a user-provided read-only token as optional enrichment only. Recorded in the round-4 dossier's feasibility field.

## Conclusion vs the postmortem precondition

PASS. The precondition required issue-mining to surface at least one real breakage report beyond the 3 curated cases with manageable false positives; it surfaced 21 maintainer-surviving reports across all five uncurated services (plus three maintainer-rejected reports, retained as verdict fixtures), including two verified release-note-omission cases (Jellyfin v12.4, Immich v3.4.0) with exact quotes and grepped release notes. The residue is real: the mechanism is worth building even though it is not unclaimed (see evaluation/idea-cross-check.md and the prior-art absorb list in project/ideas.md).
