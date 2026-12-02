# competitor-1 — the manual ritual the product replaces (GitHub releases + issue search)

- URLs: https://github.com/jellyfin/jellyfin/releases/tag/v12.4, then https://github.com/jellyfin/jellyfin/issues (search box), then issue https://github.com/jellyfin/jellyfin/issues/18584
- Access date: 2026-12-02
- Viewport: 1366x625, scale 1
- Session: clean browser context, logged out of GitHub
- Captures: `github-first.png` (v12.4 release notes page — first step of the ritual), `github-outcome.png` (issue #18584 page — state after the ritual)
- Difference in starting conditions vs ours: the homelabber has no tool — they know the pinned image (jellyfin/jellyfin:12.3) and the newest release (12.4) and must consult GitHub directly, service by service.

## Exact actions (8 user actions across 3 pages)

1. Open the v12.4 release notes page. The notes read: "This minor release brings several bugfixes to improve your Jellyfin experience. As always, please ensure you take a full backup before upgrading!" — Changelog (1): "Update to .net 10.0.14". Searched the visible page text for hardware / accel / nvenc / encoding.xml: **no mention anywhere**. Nothing on this page signals that the migration resets hardware acceleration.
2. Open https://github.com/jellyfin/jellyfin/issues (540 open issues).
3. Click the "Search issues" box.
4. Type "after upgrading 12.4" and press Enter. Issue **#18584** ("Migration to 12.4.0 silently resets HardwareAccelerationType to "none" (all transcodes fall back to CPU)") appears in the results, link visible at y=502 without scrolling.
5. Click the issue. The issue page shows the title and the full report body — the same words STACKCHECK quotes (this is the primary source).
6.–8. Read on: the confirming comment "I can confirm this." (warrenvirgilwilson) sits at y=1554 and the "Workaround" heading at y=1299 — both roughly **2 further screens of scrolling** below the fold at this viewport.

## Observed outcome vs the task's expected useful outcome

- What users actually reported after upgrading 12.3 → 12.4: **YES** — the verbatim report is here (it is the primary source), plus a variant report (VA-API → AMF) in the comments.
- "2 users reported" count: **NO** — nothing on GitHub states a count; the reader must read the whole thread and infer reporter + 1 confirmation (+1 variant) themselves.
- "Not in the release notes" flag: **NO** — the reader must hold the release notes from page 1 in their head and cross-reference the issue themselves to notice the omission.
- Recovery step: **PARTIAL** — the issue has a fix-forward "Workaround" ("Re-select NVIDIA NVENC in Dashboard → Playback (or stop the server and edit encoding.xml while stopped)"), visible only after scrolling ~2 screens. There is **no pre-upgrade step** ("stay on 12.3 / back up /config/encoding.xml before upgrading"); a user who wants the safe plan before touching anything must synthesize it themselves.
- Cost in this session: 8 actions across 3 pages + scrolling, ~9 s of scripted navigation; the spec's estimate for a human doing this per service is ~20 minutes for a 12-service stack (unmeasured estimate, kept out of public copy). This trace covers one service of five.
- Environment notes: 1 console error and one 404 (`/issues/18584/agent_tasks`) came from GitHub's own page internals (Copilot affordance), not from the task. Logged-out search worked without a sign-in wall.

## Raw data

`github-observations.json` (actions with timestamps, extracted page text, fold positions of the confirmation and workaround, console/network log).
