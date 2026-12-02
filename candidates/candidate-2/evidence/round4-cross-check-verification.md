# Round-4 cross-check: independent verification log

- date: 2026-12-02
- reviewer model: vultr/glm-5.3
- role: idea-cross-check round 4 (independent; did not author the dossier or evidence/recall-check.md)
- method: direct fetches of the GitHub REST API (issue bodies, comment threads, release notes by tag), direct fetches of the four claimed prior-art sources, mechanism-level web searches, Devpost searches via scripts/devpost_search.py. Raw evidence below quotes what the fetches returned, verbatim where marked.

## 1. Flagship incident 1 — Jellyfin v12.4 hardware-acceleration reset

Fetches (2026-12-02):

- https://api.github.com/repos/jellyfin/jellyfin/issues/18584 — exists, state **open**, created 2026-11-02, title: "Migration to 12.4.0 silently resets HardwareAccelerationType to \"none\" (all transcodes fall back to CPU)", reporter DeathOfBalance (author_association NONE). Body verbatim (matches evidence/recall-check.md word for word): "After upgrading (docker image pull + container recreate) to Jellyfin 12.4.0, `/config/encoding.xml` was rewritten with `<HardwareAccelerationType>none</HardwareAccelerationType>` although NVIDIA NVENC hardware acceleration was configured and working before the upgrade. All transcodes silently fell back to `libx264` on the CPU (~350% CPU usage, stuttering playback) with no warning in the logs or the dashboard."
- https://api.github.com/repos/jellyfin/jellyfin/issues/18584/comments — 2 comments, both verbatim as claimed: warrenvirgilwilson (2026-11-03): "I can confirm this." and der-eismann (2026-11-03): "For me it was different - I was using VA-API with AMD for the past releases and now after upgrading to 12.4 it was suddenly changed to AMF instead, which didn't work in the container". No maintainer comment in the thread (the issue is still open with zero maintainer response — user-reported only; the dossier's "N users reported" framing is the honest frame and is mandatory here).
- https://api.github.com/repos/jellyfin/jellyfin/releases/tags/v12.4 — exists (note: tag is `v12.4`, not `v12.4.0`; `releases/tags/v12.4.0` returns 404). Full release body: "# :rocket: Jellyfin Server 12.4\n\nWe are pleased to announce the latest stable release of Jellyfin, version 12.4! This minor release brings several bugfixes to improve your Jellyfin experience. As always, please ensure you take a full backup before upgrading!\n\nDiscuss this release further [on our forums](...).\n\n## Changelog (1)\n\n### 📈 General Changes\n* Update to .net 10.0.14 [PR #18535], by @crobibero". Grep of this body for `hardware|accel|nvenc|encoding.xml|reset|breaking`: **zero matches**. VERIFIED: the release notes do not mention the migration reset.

**Result: flagship incident 1 fully VERIFIED.**

## 2. Flagship incident 2 — Immich v3.4.0 metrics ports loopback-only

Fetches (2026-12-02):

- https://api.github.com/repos/immich-app/immich/issues/33194 — exists, closed 2026-11-11, reporter BibleChris. Body verbatim (matches recall-check word for word): "After updating to Immich v3.4.0, the telemetry endpoints (`IMMICH_API_METRICS_PORT` default 8081, `IMMICH_MICROSERVICES_METRICS_PORT` default 8082) are only bound to loopback inside the `immich-server` container. Prometheus running in another container on the same Docker network gets \"connection refused\". Before the update the same setup worked (target was \"up\")." Also states: "I did not find anything about this in the v3.4.0 release notes or in the [monitoring docs]".
- https://api.github.com/repos/immich-app/immich/issues/33194/comments — bmillemathias: "dup of #33173" (i.e. an independent second user hit the same breakage — a confirmation, not a rejection), then "mind to close the issue?" — closed by the reporter as a duplicate.
- https://api.github.com/repos/immich-app/immich/issues/33173 — the canonical issue: "[Bug] Prometheus metrics broken on v3.4.0", reporter jzucker2 (2026-11-10), suspects PR #32759; **closed by maintainer bo0tzz** 2026-11-11, state_reason "completed". Comments: crisidev: "Yes, prometheus 0.300 now listen on localhost only by default." cplieger: "Correct @crisidev, it seems that v3.4.0 pulled in OpenTelemetry 3, which changed the Prometheus exporter to listen only on localhost instead of every interface. The old OTEL_EXPORTER_PROMETHEUS_HOST workaround doesn't work anymore either. So anyone scraping from another container or another machine loses their metrics with no warning in the logs." — this is maintainer-adjnowledged, multi-user, root-caused. Stronger than the dossier claims.
- https://api.github.com/repos/immich-app/immich/releases/tags/v3.4.0 — long highlight-style body ("workflow improvements, JPEG XL support, tags on mobile... a plethora of security fixes"). Grep for `8081|8082|metrics|loopback|prometheus|telemetry` on the release body: **zero mentions of the binding change**; the suspected culprit PR #32759 is not listed in the What's Changed section either. Notable detail: the release assets include a `prometheus.yml` example file — the release ships a scrape-config example while the notes never mention that cross-container scraping broke.

**Result: flagship incident 2 fully VERIFIED (and strengthened — maintainer-acknowledged via #33173).**

## 3. Dispute-flag fixture — Gitea v1.26.0

- https://api.github.com/repos/go-gitea/gitea/issues/37390/comments — lunny (author_association **MEMBER**, 2026-04-23): "https://github.com/go-gitea/gitea/pull/37008 have a migration for the change, so that it will not be considered as a break change." Reporter thbeu (CONTRIBUTOR): "...From our perspective, both of these changes introduce breaking behavior." Both verbatim as the dossier quotes. VERIFIED.

## 4. Additional fixture spot-checks (sampled from evidence/recall-check.md's TP lists)

- https://api.github.com/repos/dani-garcia/vaultwarden/issues/7530 — exists, closed completed 2026-07-31, title "Web vault login hangs indefinitely on 1.37.0/1.37.1 ...", body matches the recall-check quote verbatim ("After upgrading from 1.36.0 to 1.37.0 (and confirmed still present on 1.37.1)..."). VERIFIED as a real, version-specific report.
- https://api.github.com/repos/paperless-ngx/paperless-ngx/issues/14795 — **DEFECT FOUND.** The issue exists and the quoted body text matches verbatim ("After upgrading the Docker image to `ghcr.io/paperless-ngx/paperless-ngx:3.5.0`, the container fails during startup inside the `init-migrations` s6 service and exits immediately."), BUT it is closed **not_planned** with the labels **"not a bug"** ("not a bug in paperless-ngx") and **"ai"** ("ai did this"), closed by maintainer shamoon 2026-11-17. The issue's own "Configuration changes" section shows the reporter commenting out `PAPERLESS_APPS: allauth.socialaccount.providers.openid_connect` — the maintainers judged this a user-configuration failure, not a v3.5.0 regression. evidence/recall-check.md counts it as a TRUE POSITIVE ("v3.5.0 container fails to start") and lists it under "Additional verbatim quotes retained as demo-fixture candidates" without recording the maintainer verdict. At least 1 of the 24 claimed TPs (≥4%) is maintainer-rejected; the honest precision on the sample is ≤23/50 (≤46%), and this issue must NOT ship as an unflagged "users reported v3.5.0 breaks startup" card.

## 5. Prior-art verification (all four claimed sources are real and shipped)

| Source | Verified state (my fetch, 2026-12-02) | Ecosystem / occasion | Mines GitHub issues? |
| --- | --- | --- | --- |
| https://landmine.tech/ (npm `landmines`, MIT, v0.2.2 2026-10-24) | Real, open-source, Product-Hunt-covered; reads lockfiles (npm/pnpm/yarn/bun/uv/poetry/Pipfile), finds open GitHub issues against exact pinned versions, per-issue quoted workarounds, hosted MCP, public benchmark + e2e transcripts | Coding agents writing code against pinned npm/PyPI deps | YES (exact-version issue mining) |
| https://packages.nuget.org/packages/UpgradeRiskAnalyzer/ (v1.0.5, 2026-05-14, ~1.3K total downloads) | Real .NET MCP tool; verbatim: "mines release notes, changelogs, and GitHub issues to pinpoint the risks that matter most when moving between versions"; findings with "severity, confidence, and traceable sources"; npm/pypi/nuget packages only | Package upgrades via MCP client (Claude Desktop/Copilot), dotnet tool install + OAuth/PAT | YES |
| https://pub.dev/packages/augur (v1.0.0, 2026-03-09, 1 like, ~52 weekly downloads) | Real Dart MCP server; "Multi-source breaking change detection — changelogs, GitHub releases, GitHub issues, Flutter docs"; risk scoring, ordered migration plans, two-tier caching | Flutter/Dart pubspec upgrades via MCP client, Dart SDK required | YES (issues labeled breaking-change) |
| https://github.com/kOlapsis/palier (18 stars, Apache-2.0, image v0.9.0) | Real Go daemon; reads release notes of every skipped version, AI plan from a closed operation list, stepwise apply with rollback; validation "states something without quoting it word for word from a note" is rejected; quick start requires Docker socket mount + `PALIER_AI_KEY` (Anthropic) + `PALIER_GITHUB_TOKEN`; limitation: "Notes outside GitHub and gitlab.com are not read" | Docker Compose auto-updates, self-hosted daemon | NO — release notes + security advisories + docs only |

## 6. Other compose-native incumbents checked (mechanism search)

- https://github.com/dkorecko/PatchPanda (346 stars, MIT) — self-hostable .NET Blazor app; "release-oriented: it reads GitHub releases and their notes"; AI summarization of notes via Ollama; requires Docker socket + GITHUB_USERNAME/GITHUB_PASSWORD (mandatory). No issue mining. The two flagship cases would pass straight through it (their notes omit the breakage).
- https://github.com/junkerderprovinz/shiplog (4 stars, AGPL) — Unraid plugin; changelog viewer + semver risk badge; release notes only; no issue mining.
- Renovate (https://docs.renovatebot.com/key-concepts/changelogs/ — round-2 review verified it embeds release notes in compose PRs): requires compose files in a git repo with Renovate configured; surfaces notes, not issues. The flagship cases would pass through it too.
- WUD / Diun / watchtower / compose-updater: new-tag notification or auto-update; no risk classification (a third-party WUD user describes the incumbent ritual verbatim at https://codegen.studio/blog/pdg1bo/tracking-docker-image-updates-with-wud: "With ~40 containers across a many different compose files, 'check for updates' means visiting a dozen GitHub release pages.")
- Web search for the exact paste-compose shape returned only guides and DIY recipes (https://gcats.cc/guides/pin-docker-images-and-avoid-bad-updates.html, https://mrkoller.github.io/automated-docker-updates-renovate-ai, https://florianhoss.de/blog/2025/docker-renovate-gitops) — no shipped zero-install web tool that mines issues for a pasted compose file.

## 7. Rate-limit claim

- https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api (fetched 2026-12-02): "The primary rate limit for unauthenticated requests is 60 requests per hour" and "Unauthenticated requests are associated with the originating IP address"; the same page states search endpoints "have more restrictive limits". VERIFIED — the dossier's rate-limit mitigation rationale is accurate.

## 8. Devpost crowding checks (scripts/devpost_search.py, 2026-12-02)

- "check docker compose stack for breaking changes before upgrading with AI" → 0 matches
- "homelab container update checker breaking changes" → 0 matches
- "github issues mining upgrade risk" → 0 matches
- "plan safe updates for self-hosted docker compose stack changelog breaking changes" → 0 matches
- "docker compose update advisor" → 8 fuzzy matches, all unrelated generic AI projects
- "docker image update risk GitHub issues" → 20 fuzzy matches, none in this shape
- Product Hunt sweep via web search: no compose-native occupant; nearest launches are error-log paste analyzers and bug-reporting tools.

## 9. Verdict basis

Both flagship incidents verified with my own fetches (including the release-note greps); the dispute fixture verified verbatim; the prior art is real but serves other ecosystems or reads release notes only; no mainstream free tool the target compose user already uses on the "should I bump these pinned tags tonight" occasion mines issues; the instant demo design (cached fixtures + optional token + dual caching) is rate-limit-independent as designed. One evidence defect found (paperless-ngx#14795 misclassified as TP and listed as a fixture candidate despite a maintainer "not a bug" / not_planned verdict) — fixable in the build, not verdict-changing, but mandatory to fix before any card renders.
