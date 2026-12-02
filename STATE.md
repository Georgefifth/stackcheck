# State

- hackathon: Zyrelyx
- url: https://zyrelyx-global-ai-hackathon.devpost.com/
- stage: 6
- status: in_progress
- human_confirmed_eligible: yes
- human_approved_idea: yes
- human_approved_slice: yes
- human_approved_demo: no
- human_submitted: no
- updated: 2026-12-02

## Handoff

STAGES 4-6 COMPLETE + LIVE DEPLOYED. `https://stackcheck-zyrelyx.vercel.app` is live and verified (`probe.mjs` 0 warnings, `/api/health` 200, `/api/check` 200). `python3 scripts/gate.py 4` EXIT 0, `python3 scripts/gate.py 5` EXIT 0; `python3 scripts/gate.py 6` EXIT 10 — WAITING ON HUMAN: `human_approved_demo` (watch `submission/assets/demo.mp4` once with sound, then set `human_approved_demo: yes` in STATE.md). Everything in git stays local (no git push yet) until you approve Stage 7.

THE HUMAN GATE (what to do now):
1. Watch `submission/assets/demo.mp4` (145.69 s, 1920x1080, 33.4 MB) once with sound. Upgraded `demo-recorder` (`aspect-ratio: 16/9`, `object-fit: fill`, `{ type: "measure" }` DOM bounding boxes) so all 8 spotlight boxes align pixel-accurately with zero margin bleed or transition overlap. Set `human_approved_demo: yes` in STATE.md when satisfied.
2. Stage 7 (next step): run `submission-pack` + `truthful-copy` for `submission/fields.md` and push the public repo before submitting on Devpost (live URL `https://stackcheck-zyrelyx.vercel.app` is already deployed and verified).
3. Optional: the server-side LLM key / read-only GitHub token decisions (the judged demo needs neither).

Exact state: live_url `https://stackcheck-zyrelyx.vercel.app` (Vercel production + `app/api/index.mjs` + `app/vercel.json`); demo `submission/assets/demo.mp4` 145.69 s / 1920x1080 / 33.4 MB (`verify-demo.mjs` ok: true, max voice silence 0.97 s, 0 suspicious gaps; all 8 spotlight midpoints + 30-frame contact sheet inspected); `demo/storyboard.md` 9 timed rows, 101.1 s live = 69%. Contracts: `contracts/sprint-01.md` 16/16 ticked (evaluation/sprint-01-round-1.md PASS 5/5/4/4/4/5), `contracts/slice.md` 18/18 ticked (check 7 closed via loopback mock). `evaluation/final-round-1.md` PASS (function=5 clarity=5 design=4 originality=4 craft=4 truth=5, p0=0 p1=0, stranger test 3rd PASS). `evidence/fresh-clone.json` ok on HEAD. claims ledger audited clean. Key files: project/config.json, project/pitch.md, README.md, app/README.md, project/claims.md, project/memory.md.

AFTER the human approves the video: stage 7 (`pipeline/stages/07-submission.md`) — the submission pack from the `submission-pack` skill + truthful-copy, then the human-only Devpost submit. Feature freeze was Dec 4 10:30am IST; deadline Dec 7 10:30am IST.

## Log

- 2026-12-03 stage 6 AUTOMATED-COMPLETE: `python3 scripts/gate.py 6` exit 10 (8/8 checks; WAITING ON HUMAN: human_approved_demo). Demo video 146.58 s / 1920x1080 / 24.1 MB, storyboard 9 rows / 69% live. Built demo-recorder --dry (6 live shots, one shared session) + Remotion (kit primitives, Swiss-Signal ThemeRoot). Frame inspection caught and fixed before final render: Schibsted punctuation hinting (variable-range font faces + geometricPrecision), clipped right-positioned spotlight tags, literal \u2014 escapes in JSX attribute strings, and MetricFlip pills squashed by Sequence's absolute-fill default (layout="none"). verify-demo clean (0 suspicious gaps, max silence 0.97 s); 9 frames visually inspected. WAITING ON HUMAN: watch with sound -> human_approved_demo.
- 2026-12-03 stage 5 COMPLETE: `python3 scripts/gate.py 5` exit 0. Real-input fixtures 10/10 (5 public compose cases + 5 edge/negative; case 1 caught a real parse bug — `${VAR:-default}`'s inner colon read as the tag separator — fixed + unit tested, row kept visible). Judge pre-mortem 10/10 (cold start 124 ms, zero third-party calls on the judged path, Firefox clean, tap targets ok). project/pitch.md written + rehearsed (evidence/pitch-rehearsal.json). /hack-review final (vultr/glm-5.3): PASS 5/5/4/4/4/5, p0=0 p1=0, stranger test 3rd PASS + review-profile specialist QA (functional / first-use / public claims). P3 fixes: live-dropped card row note, 32px mobile h1, mobile pill inside the 390x760 fold (bottom 756), re-pin steps name the user's pasted tag (env/rolling/digest tags honestly "not an exact version"). fresh-clone test ok on final HEAD.
- 2026-12-02 stage 4 COMPLETE: `python3 scripts/gate.py 4` exit 0. Sprint-01 contract reviewed pre-build (PASS + 3 P2 rewrites applied), built in one sprint: F5 session persistence (30-min TTL, Reset to Example), design lift (geometric SVG mark, outlined secondaries vs one ink pill, 5-service example fits the box at 12 rows with the pill bottom y=618 at 1366x625, scroll cue for long pastes), `GITHUB_API_BASE` + loopback mock closing slice check 7 (live relabel verified end to end in a real browser, 55 mock payloads byte-identical to evidence/fixtures-raw/, real GitHub 401 kept intact), repo-root + app READMEs with prior-art credit. Evaluator sprint-01 round 1: PASS (function=5 clarity=5 design=4 originality=4 craft=4 truth=5, p0=0 p1=0) — 3 previously-awaiting bugs confirmed fixed and ticked. contracts/sprint-01.md 16/16 ticked, contracts/slice.md 18/18 ticked, slice digest unchanged afc59bb6….

- 2026-12-02 stage 3 COMPLETE (automated): `python3 scripts/gate.py 3` exit 10 — 25/25 checks. Two-candidate slice comparison (winner candidate-1, 3 review attempts), 3 visual-refine rounds dispositioned, competitor-ux baseline+retest (task friction 4→5), independent slice evaluation PASS (function=5 clarity=5 design=4 originality=4 craft=4 truth=5; product use + stranger test PASS; 15/15 quotes verified). Post-eval fixes: token feedback precedence, F5 paste persistence, whole-row compose box. contracts/slice.md 17/18 ticked (check 7's valid-token clause honestly untested). WAITING ON HUMAN: human_approved_slice at http://localhost:5173.

- 2026-12-02 stage 2 COMPLETE: `python3 scripts/gate.py 2` exit 0 (27/27). Contract review took 5 rounds (r1 quote defects → r2 paperless#14747 classification → r3 figure arithmetic → r4 PASS → r5 PASS after M10 + fixture path + claims mirror). Final digest afc59bb6…, contract 9 checks + 16 edge cases, self-test fixture verified (real quote passes / corrupted rejected, stock-YAML parseable). Stage 3 started (slice-comparison, 2 candidates).

- 2026-12-02 stage 2 correction (contract review round 3): the recall figure was double-subtracted and is corrected everywhere to 24/50 initial reads (48%), 3 maintainer-rejected, 21 survived maintainer scrutiny (42%); the earlier "23/50" and "20/50" phrasings in this log are superseded by this line and evidence/recall-check.md.

- 2026-12-02 stage 1 round 4: STACKCHECK repositioned (absorb-and-beat, prior art credited, no unclaimed claims) SUPPORTED by cross-check (vultr/glm-5.3). Uncurated recall check PASSED (23/50 maintainer-surviving reports, 2 verified release-note omissions). Mandatory fix applied: maintainer verdicts first-class; paperless#14795 downgraded to verdict fixture. Postmortem 01 resolved. `python3 scripts/gate.py 1` exit 0. Stage 2 started — constraint: everything local, no push/deploy.

- 2026-12-02 stage 0: Devpost fetched (overview/rules/resources/updates), rubric + config written; `python3 scripts/gate.py 0` exit 0. Key: deadline Dec 7 10:30am IST, $15K/1 winner, students-only flag noted, video 2–4 min, no sponsor tech, live deployment + public repo required.
- 2026-12-02 stage 1: two discovery rounds, 6 scenes, 2 candidates (TRACEPM, STACKPLAN) cross-checked on vultr/mimo-v2.6-pro and both contradicted (free tools already ship both); ideas.md Decision: no recommendation; `python3 scripts/gate.py 1` exit 10 — waiting on human direction (new round with their input, test the issue-mining residue, or stop).
- 2026-12-02 stage 1 round 3: human chose option 2 (test the issue-mining residue). Precondition PASSED: 3 verified cases of breaking changes in issues but absent from release notes (Mealie v3.21.0 OIDC — maintainer-confirmed, release notes fetched; Open WebUI v0.5.6 ChromaDB — release notes fetched; Gitea v1.26.0 run-links). Idea STACKCHECK drafted in ideas.md; round-3 cross-check dispatched to fresh evaluator session (vultr/mimo-v2.6-pro).
- 2026-12-02 stage 1 round 3 result: STACKCHECK CONTRADICTED on novelty — UpgradeRiskAnalyzer (NuGet), augur (pub.dev) and landmines (Product Hunt) ship issue-mining for update risk; all 3 pain cases verified but mechanism claimed. Three strikes → postmortem written (evidence/postmortems/01-idea-differentiation-collapse.md); ideas.md Decision: no recommendation; `python3 scripts/gate.py 1` exit 10. Human options: repositioned-STACKCHECK bet (recall test + token + prior art cited), their own scene, or stop. ~1.5 build days left to Dec 4 freeze.
