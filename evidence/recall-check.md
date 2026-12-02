# Uncurated recall sanity check (postmortem 01 precondition a)

- date: 2026-12-02 (same day as the round-4 dossier)
- question: does issue-mining surface real post-upgrade breakage reports on five UNCURATED pinned services, with manageable false positives?
- verdict: PASS — real breakage reports surfaced on 5/5 services (bar was >=1); 24/50 candidates were true positives on a deliberately broad query; two "documented in issues, not in release notes" cases were verified verbatim (the product's core claim)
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
| paperless-ngx/paperless-ngx | 3 | 7 | #14795 (v3.5.0 container fails to start), #14747 (custom fields missing after update to 3.4.2), #14233 (release locks incompatible dependency pair) |
| dani-garcia/vaultwarden | 7 | 3 | #7876 (1.37.4 serde error), #7724 (1.37.2 SSO failure), #7631/#7618/#7607 (client 2026.08 compat break vs server 1.37.x), #7545 (1.37.x web-vault save hang), #7530 (1.37.0/1.37.1 login hang) |
| **Total** | **24** | **26** | 48% precision on one broad phrase query |

False positives are manageable: (a) 48% precision on a deliberately broad single query; (b) every TP names a version or an upgrade while most FPs name none — the product's pinned-version-match filter drops them; (c) the UI only emits a card when a version-matched report survives the quote-or-drop gate, so noise becomes "1 weak signal" rows, not cards.

## Two verified "in issues, not in release notes" cases (uncurated)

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
- paperless-ngx/paperless-ngx#14795: "After upgrading the Docker image to `ghcr.io/paperless-ngx/paperless-ngx:3.5.0`, the container fails during startup inside the `init-migrations` s6 service and exits immediately." (https://github.com/paperless-ngx/paperless-ngx/issues/14795)
- paperless-ngx/paperless-ngx#14747: "After the update to 3.4.2 my custom fields are missing." (https://github.com/paperless-ngx/paperless-ngx/issues/14747)
- dani-garcia/vaultwarden#7530: "After upgrading from 1.36.0 to 1.37.0 (and confirmed still present on 1.37.1), login via the web v[ault hangs]" (https://github.com/dani-garcia/vaultwarden/issues/7530)
- dani-garcia/vaultwarden#7607: "Bitwarden clients since version 2026.8.0 fails" — 124-comment compatibility thread against server 1.37.x (https://github.com/dani-garcia/vaultwarden/issues/7607), the pinned-version-compat case.

## Rate-limit observations (judging-week risk)

Unauthenticated GitHub search (10 req/min) and core REST (60 req/h per IP) were enough for this test (5 search calls, 6 core calls) but are a kill-switch at judging time if judges share an IP. The product therefore must serve the instant demo from verified cached fixtures plus a server response cache (TTL) and a client-side cache, and treat live GitHub + a user-provided read-only token as optional enrichment only. Recorded in the round-4 dossier's feasibility field.

## Conclusion vs the postmortem precondition

PASS. The precondition required issue-mining to surface at least one real breakage report beyond the 3 curated cases with manageable false positives; it surfaced 24 across all five uncurated services, including two verified release-note-omission cases (Jellyfin v12.4, Immich v3.4.0) with exact quotes and grepped release notes. The residue is real: the mechanism is worth building even though it is not unclaimed (see evaluation/idea-cross-check.md and the prior-art absorb list in project/ideas.md).
