# Claims ledger: STACKCHECK

Every public claim (README, Devpost, video, UI) must trace to evidence here. Run `python3 scripts/audit_claims.py` before any gate that checks claims.

| Claim (public wording) | Evidence | Status |
|---|---|---|
| Release notes under-report breaking changes; issue trackers carry the real reports | evidence/recall-check.md (two verified omissions: Jellyfin v12.4 https://github.com/jellyfin/jellyfin/issues/18584 vs 63-word notes; Immich v3.4.0 https://github.com/immich-app/immich/issues/33194 vs 1,909-word notes) | verified 2026-12-02 |
| "2 users reported hardware acceleration silently reset" (Jellyfin v12.4 card) | evidence/recall-check.md quotes + https://github.com/jellyfin/jellyfin/issues/18584 comments (1 reporter + "I can confirm this." + VA-API/AMF variant) | verified 2026-12-02 |
| Uncurated recall: 23 of 50 issue candidates survived maintainer scrutiny across 5 uncurated services (<=46% on one broad query) | evidence/recall-check.md (method, classification, one maintainer-rejected case) | verified 2026-12-02 |
| Every card quote traces verbatim to a real issue body | quote-or-drop gate in the build; contracts/slice.md checks 3-4 | to be shown at slice |
| Maintainer disputes and rejections are shown, not hidden | Gitea #37390 dispute fixture + paperless#14795 rejection fixture (evidence/recall-check.md) | verified 2026-12-02 |
| Instant demo works with no account, no token, no key | cached fixture path, contracts/slice.md checks 1-2 | to be shown at slice |
| Prior art credited: UpgradeRiskAnalyzer, augur, landmines, palier ship issue-mining elsewhere; STACKCHECK is the compose-native, zero-install, quote-or-drop packaging | evaluation/idea-cross-check.md (round-4 verifications with URLs) | verified 2026-12-02 |
| Judging never hits GitHub rate limits (60 req/h unauthenticated) | dual cache design; project/spec.md Risks; zero GitHub calls on judged path | to be shown at slice |
