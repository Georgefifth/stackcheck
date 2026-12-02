---
name: demo-video
description: Plan, record and check a hackathon demo video built from real product footage. Use in stage 6.
---

## What judges say

Devpost's own guidance and its judges agree on the shape: start with the problem you solve, show the working product, tell a story, keep it short, and do not make anyone read slides. For many judges the video is the first thing they watch and sometimes the only thing. Most hackathons cap it at about three minutes and do not require judges to watch beyond that. See `docs/WHY.md`.

## Shape (aim for 1:05 to 2:00 when the cap is 3:00)

| Time | Content | Type |
|---|---|---|
| 0-10s | Real web-fetched photo opening setting up the user's concrete problem (`kit/fetch-photo.py`). No AI illustration, no logo card. | slide |
| 10-24s | Middle tech stack & truthful architecture diagram (`<FlowDiagram>`) separating build, runtime boundary, and storage from actual code. | slide |
| 24-60s | Hybrid-studio live product walkthrough (`<CameraStage>` wide context + click push-ins + undo/reopen/reload persistence proof). | live |
| 60-70s | Moment of value & live URL payoff. | live |

At least 50% of the runtime is real product footage. The gate measures this from `demo/storyboard.md`.

## Writing the narration

- One idea per sentence. Short words. Present tense. "Here I paste a quote. The tool flags the second line as double-billed."
- Say the user and the pain in the first sentence.
- No numbers you cannot prove (they must be in `project/claims.md`).
- No superlatives. Show instead.
- Leave 0.5 seconds of silence at the start and end.

## Recording and Assembly

Load the global `demo-recorder` skill alongside this skill. Treat browser capture and final editorial assembly as two separate steps:

1. **Plan as director first**: write `demo/storyboard.md` (`>= 5` timed rows, `>= 50%` real `live` footage). Show a concrete problem immediately via a web-fetched licensed photo (`kit/fetch-photo.py`), keep narration in BBC plain complete sentences backed by `project/claims.md`, match brand colors from `design/tokens.css`, and place the truthful architecture diagram in the **middle** before the live walkthrough.
2. **Capture raw browser clips (`demo-recorder --dry`)**: write `demo/scenes.cjs` (CommonJS array using `session` for stateful continuity, `waitFor` before/after actions, and real artifact reopen/verify when exports exist):
   - `node /home/yap/tools/demo-recorder/record-demo.js demo/scenes.cjs --check`
   - `node /home/yap/tools/demo-recorder/record-demo.js demo/scenes.cjs --dry --out demo/capture`
   - Inspect `demo/capture/timestamps.json`: confirm every expected shot points to an existing `.webm` and has no `error` field (even when the process exits `0`).
   - Only fall back to `node scripts/browser/record.mjs demo/walkthrough.json --out demo/raw` if `~/tools/demo-recorder` is absent on the current host.
3. **Assemble in Remotion with `/home/yap/tools/demo-recorder/kit/` (do NOT submit `demo-recorder`'s built-in `--out=demo.mp4` direct export)**:
   - Symlink local Remotion dependencies if present (`/home/yap/Test/photo-tells-remotion/node_modules`) and copy `/home/yap/tools/demo-recorder/kit/remotion` primitives into `src/kit`.
   - Run `kit/tts-prep.py` and `kit/retime-clips.mjs` for consistent Edge TTS narration, trimmed trailing silence (`0.5-0.9s` between beats), click SFX, `setpts` clip retiming (zero long freeze tails), `voice-only.m4a`, and bottom-safe captions.
   - Render `submission/assets/demo.mp4` (`1920x1080`, `h264`, `aac`).
4. If the rules require a sponsor tool on screen, capture that part separately and splice it into the timeline.

## Checking

- `python3 scripts/gate.py 6` checks length, width and live ratio (`>= 50%`).
- Run `node /home/yap/tools/demo-recorder/kit/verify-demo.mjs --video submission/assets/demo.mp4 --out-dir evidence/demo-verify --voice-only public/audio/voice-only.m4a --timeline timeline.json` to inspect `ffprobe`, full decode, pure-voice `silencedetect -42dB d=0.8`, 8 frames + `contact.jpg`. Visually inspect opening photo + credit, complete architecture diagram, click zoom before/after, and final result.
- Watch it once at 1.5x and once with sound. The human does the second pass.

## Avoid

- Opening with a long title card or an architecture slide.
- Reading the README aloud.
- Showing a feature that is not in the product.
- Faked footage or mockups presented as the product.
- A video that needs the description text to make sense.
