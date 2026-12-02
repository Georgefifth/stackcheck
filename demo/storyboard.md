# Storyboard: Stackcheck demo video

Final cut timings from `demo/remotion/src/timeline.json` (30 fps, 4370 frames, 145.7 s total — under the 240 s limit). Live rows are real product footage captured with `demo/scenes.cjs` (one shared browser session at 1920x1080, with DOM-measured spotlight rects); slides are the photo opening, the architecture diagram and the closing card. Live share: 101.1 s of 145.7 s = 69%.

Narration is written BBC-plain in `demo/beats.json` and rendered as `public/audio/*.mp3` + captions (`CaptionBar`, bottom safe zone). Every spoken claim traces to `project/claims.md`: the two release-note omissions and "2 users reported" (ledger rows 2-3), "99 ms" (row: slice evaluation measurement), the audit counts 50/24/21 (recall row), and the drop counter being a real gate decision (row 4).

| start | end | type | shot | what it shows |
| --- | --- | --- | --- | --- |
| 0.0 | 16.0 | slide | Act 1 — photo opening (PhotoOpening, CC BY photo credited on screen) | The homelab pain: the release notes say "bugfixes"; what broke is waiting in the issue tracker |
| 16.0 | 35.4 | slide | Act 2 — architecture (FlowDiagram + MetricFlip, Swiss-Signal warm-paper ThemeRoot) | Compose YAML → Version Matcher → Quote-or-Drop Gate → Verdict + Re-Pin Card, with the verified audit numbers flipping in: 50 audited, 24 tied to an upgrade, 21 surviving scrutiny |
| 35.4 | 48.9 | live | Act 3a — CameraStage, push-in + measured spotlight on the pill | One click on "Check this stack" — the report is on screen in 99 ms, no account, no token |
| 48.9 | 70.5 | live | Act 3b — measured spotlights on stamp and quote block | Jellyfin first: "2 users reported", red "Not in the release notes" stamp, the 63-word notes opened, verbatim linked quotes with the word-for-word line |
| 70.5 | 86.3 | live | Act 3c — measured spotlight on re-pin step, then F5 proof | "How to recover" → re-pin step naming jellyfin/jellyfin:12.3 → "Copy the re-pin step" → reload: the report and compose come back |
| 86.3 | 104.8 | live | Act 3d-i — measured spotlight on dispute verdict | Gitea dispute with both sides quoted and linked — reporter and maintainer |
| 104.8 | 121.3 | live | Act 3d-ii — paste evidence/representative-stack.yml | Paperless-ngx renders as maintainer-rejected weak signals with the maintainer's words, never as confirmed breaks |
| 121.3 | 136.5 | live | Act 3d-iii — measured spotlight on drop counter | The quote gate drops the seeded corrupted quote and counts it: 1 claim dropped |
| 136.5 | 145.7 | slide | Closing takeaway card (wordmark + tagline) | "Paste a compose file. Know what broke before you bump a tag." |
