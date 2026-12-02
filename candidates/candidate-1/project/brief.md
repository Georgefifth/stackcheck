# Brief

- Selected idea ID: STACKCHECK
- One-sentence pitch: STACKCHECK shows what users actually reported after upgrading each pinned image: verbatim quotes, dispute flags and re-pin steps before you touch your stack.
- Primary user: A homelabber with a 12-service docker compose stack of exact pinned image tags, updating on a quiet Sunday after being burned once.
- Problem: Release notes under-report breaking changes, so the only warning lives in GitHub issues filed by people who already got hurt — invisible until after the upgrade breaks the stack.
- Core flow: 1) Open the site — the example stack is preloaded, or paste a compose file; 2) pinned image tags are extracted and matched to their repos and versions; 3) cached release notes and issue reports are served instantly (an optional read-only GitHub token fetches live); 4) the LLM classifier proposes structured findings and the quote-or-drop gate drops any claim without a verbatim source quote; 5) one card per service shows "N users reported", maintainer verdicts and disputes, a "not in the release notes" flag, and rollback/re-pin guidance.
- Instant demo path: Click "Check this stack" on the preloaded example — within seconds a Jellyfin v12.4 card shows "2 users reported hardware acceleration silently reset" with verbatim quotes and links, flagged "not in the release notes" (the 63-word v12.4 notes say "bugfixes" only), and the re-pin step. No account, no install, no token — verified cached fixtures carry it.
- Track: Single open track — deployed, inspectable AI-agent product (project/rubric.md, "Chosen track")

## Out of scope
- Performing the upgrade — advisory only; no Docker socket access, no daemon, no writes to any system
- Executing rollback automatically — re-pin and restore guidance only, never touching running containers
- Other package ecosystems (npm, NuGet, pub.dev, PyPI) — docker compose image tags only
- Accounts, saved stacks, notifications, monitoring dashboards or metrics
- Non-compose deployments (docker run one-liners, Kubernetes manifests, systemd)

## What a judge should remember

Release notes say what changed; STACKCHECK shows what actually broke — verbatim quotes from real users, one paste and ten seconds away.

## Mentor questions (offered 2026-12-02)

1. To a homelabber: "When you last upgraded your stack, how did you decide it was safe — and what broke anyway?" — Reply: pending. If it arrives, it confirms or reshapes the card copy and the example stack choice.
2. To a judge or mentor: "Prior art ships this mechanism in other ecosystems — does crediting it openly and competing on zero-install packaging read as honest engineering or as unoriginal?" — Reply: pending. If it arrives, it sharpens the README positioning paragraph and the demo narration.
3. To a Devpost-savvy mentor: "Is a cached-fixture instant demo acceptable when live data needs a user-supplied read-only token, as long as the cache date is labeled?" — Reply: pending. If it arrives, it confirms the demo framing is inside the rules or forces a live-path change.
