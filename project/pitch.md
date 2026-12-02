# Pitch: Stackcheck

Rehearsed against the running product in a clean session (evidence/pitch-rehearsal.json). Every claim here traces to `project/claims.md`. Numbers used in public copy: 50 issue candidates, 24 initial reads, 3 maintainer-rejected, 21 surviving (48% / 42%), 2 users reported, 63-word release notes, 1,909-word release notes, cached as of 2026-12-02 — all in the ledger.

## One-sentence pitch (elevator)

Stackcheck shows what users actually reported after upgrading each pinned image: verbatim quotes, dispute flags and re-pin steps before you touch your stack.

## The 60-second demo (prepared example data, no account, no token)

1. **Open.** "This is Stackcheck. Paste a docker compose file — it tells you what actually broke when people upgraded each pinned image." (The labelled Example is already in the box; a judge can also paste their own.)
2. **Click "Check this stack".** "One click. One card per service." (The report appears immediately.)
3. **Point at Jellyfin — first card.** "'Not in the release notes.' Two users reported that upgrading to 12.4 silently reset hardware acceleration — here are their exact words, linked to the issue, each one checked word for word against the source. The v12.4 release notes are 63 words and say 'bugfixes' only. Open them — that's the whole note."
4. **Recovery.** "'How to recover' jumps to the step: stay on jellyfin/jellyfin:12.3 and back up /config/encoding.xml before upgrading. One click copies it."
5. **Trust features in one breath.** "Every claim passes a quote check or gets dropped and counted — here the counter is 1 for a deliberately seeded bad quote in the self-test stack. Maintainer verdicts are on every card: paperless-ngx reports render as weak signals because maintainers rejected them; the Gitea one shows a live dispute with both sides quoted. Nothing is hidden, nothing is invented."
6. **Close.** "You just got, before touching anything, what a maintainer's issue tracker already knew. No install, no account — the data is saved and labelled 'cached as of 2026-12-02'."

## Prepared fallbacks (if anything misbehaves live)

- The example path is fully cached (server + client); it needs no network at all except the optional web fonts.
- The committed representative case (`evidence/representative-stack.yml`) reproduces the full 5-service story offline.
- If the report is slow or fails, "Try again" is on screen; the saved report survives reload within its 30-minute TTL.

## Judge questions — honest answers

- **"Isn't this just X?"** The mechanism — mining issues for upgrade risk — is proven elsewhere and we credit it: UpgradeRiskAnalyzer (NuGet), augur (pub.dev), landmines (npm), palier (compose). Ours is the compose-native, zero-install, quote-or-drop packaging: a whole stack in one paste, no daemon, no token, claims without a verbatim quote dropped on screen. We do not claim novelty for the mechanism.
- **"Where's the AI?"** The judged path is deterministic: version matching and a quote-or-drop gate over real fetched issue text. An optional LLM classifier can propose findings behind the same gate; it needs a server-side key, is not on the demo path, and nothing on screen claims it.
- **"Is this data real?"** Yes — raw GitHub payloads fetched 2026-12-02, committed in `evidence/fixtures-raw/`, every quote asserted against its source at build time. The example stack is labelled example data; its reports are real GitHub issues you can click through to.
- **"What about live data?"** A read-only token you paste re-checks against GitHub and re-labels results "live, checked <time>" — verified end to end against a loopback GitHub-compatible server serving the real captured payloads, with the invalid-token path tested against real GitHub's 401. The judged path never calls GitHub (its unauthenticated limit is 60 requests per hour).
- **"What doesn't it do?"** It never upgrades or rolls back anything — it is advisory. Compose image tags only (no Kubernetes or systemd). No accounts, history or notifications. The report set is the audited fixture slice (6 services, 7 reports), not all of GitHub.
- **"Why 21 of 50?"** That is the point: in an uncurated test on five services, 24 of 50 issue candidates tied breakage to an upgrade on first read and 21 survived maintainer scrutiny. The method note is published in `evidence/recall-check.md` — a labelled method, not a marketing number.

## Rehearsal notes (2026-12-02)

Walked the 60-second demo end to end in a fresh browser session at 1366x625: landing → check (report under a second) → Jellyfin card (stamp, quotes, 63-word notes open) → how to recover → copy re-pin → back → representative paste → paperless weak signals + Gitea dispute + drop counter 1 (seeded stack). Step timings in `evidence/pitch-rehearsal.json`; they feed the stage-6 storyboard.
