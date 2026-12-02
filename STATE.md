# State

- hackathon: Zyrelyx
- url: https://zyrelyx-global-ai-hackathon.devpost.com/
- stage: 3
- status: in_progress
- human_confirmed_eligible: yes
- human_approved_idea: yes
- human_approved_slice: no
- human_approved_demo: no
- human_submitted: no
- updated: 2026-12-02

## Handoff

Stage 2 (spec, design direction, contract) — IN PROGRESS. Stage 1 COMPLETE: gate 1 exit 0 with Idea STACKCHECK (`supported` by the round-4 cross-check on vultr/glm-5.3 — the first supported verdict in four rounds). human_approved_idea: yes (human pre-approval in the delegation message). Postmortem 01 resolved. Brief: project/brief.md. The binding cross-check fix: maintainer verdicts are first-class card data; paperless-ngx#14795 never ships as an unflagged card.

Where we are: 2026-12-02. Deadline Dec 7 10:30am IST. Feature freeze Dec 4 10:30am IST. STAGE 2 COMPLETE: `python3 scripts/gate.py 2` exit 0 (27/27; contract review 5 rounds, final PASS, digest afc59bb6…). STAGE 3 IN PROGRESS (slice-comparison, 2 candidates): workspaces frozen at candidates/candidate-{1,2} (identical copies + byte-identical FROZEN-BUILD-PROMPT.md, Modern Web Guidance 2026_11_26-0b45137d installed in both), builder lanes RUNNING in background — candidate-1 on vultr/deepseek-v4.1-flash-1017 (port 4183, session ses_dc962f368ffeXtdEhjceyUnT7c), candidate-2 on vultr/glm-5.3-flash (port 4184, session ses_dc962f367ffefjL5LrHvcX8Ts3); identical 45-minute budget. Operator journal: candidates/journal.md. Shared QA harness written: scripts/browser/shared-check.mjs (core outcome + representative case + bad-input path + mobile captures 1366x625/390x760). NEXT (in order): (1) when both builders report, run per lane: `cd candidates/candidate-N/app && npm install && npm run typecheck && npm run test -- --run && npm run build`, start `PORT=418N npm run dev`, then `python3 scripts/precheck.py --root candidates/candidate-N --url http://127.0.0.1:418N --explore` and `node scripts/browser/shared-check.mjs http://127.0.0.1:418N evidence/review-inputs/candidate-N evidence/representative-stack.yml`; (2) write review inputs (per-lane findings.md + product-use.md, shared visual-expectations.md, reference = taste/mine/chatgpt-web.png), smoke vision IDs via `python3 scripts/smoke_review_models.py vultr/mimo-v2.6-flash vultr/qwen3.8-flash-next`, build the manifest from pipeline/templates/slice-review.json (neutral — no model/lane identifiers in evidence text or PNGs), run `python3 scripts/review_stage.py <manifest> --out evidence/review/slice-attempt-01` (load visual-blind-review; `--single` only if one lane survives); (3) transplant the winner to `app/`, keep the loser + journal intact; (4) then 03-slice.md steps 3-7 on the winner: probe.mjs + up to 3 visual_refine rounds, run the representative product-use case on the winner, competitor-ux benchmark baseline+retest (/hack-review competitor-ux), `/hack-review slice` rounds (max 3, fix every P0/P1), evidence/slice/notes.md (5 screenshots, real-vs-stubbed, 3 honest weaknesses), then `python3 scripts/gate.py 3` — expect exit 10 (human_approved_slice). HUMAN CONSTRAINT IN FORCE: everything local — no git push, no external deployment; live_url will point at the local dev server (localhost:5173) until the human decides on deployment. At slice approval, ask the human for the server-side LLM API key and optionally a read-only GitHub token; the judged demo needs neither. Three-strikes watch: the figure check failed twice then passed (r4/r5) — resolved; if any check fails 3x with the same cause, write the postmortem and stop.

Which command to run first next session: `python3 scripts/gate.py 2` after the stage-2 artifacts are written, or `python3 scripts/gate.py status` to see where things stand.

Key files: project/brief.md, project/ideas.md (Recommendation), evaluation/idea-cross-check.md, evidence/recall-check.md, evidence/postmortems/01-idea-differentiation-collapse.md (resolved), project/memory.md.

## Log

- 2026-12-02 stage 2 COMPLETE: `python3 scripts/gate.py 2` exit 0 (27/27). Contract review took 5 rounds (r1 quote defects → r2 paperless#14747 classification → r3 figure arithmetic → r4 PASS → r5 PASS after M10 + fixture path + claims mirror). Final digest afc59bb6…, contract 9 checks + 16 edge cases, self-test fixture verified (real quote passes / corrupted rejected, stock-YAML parseable). Stage 3 started (slice-comparison, 2 candidates).

- 2026-12-02 stage 2 correction (contract review round 3): the recall figure was double-subtracted and is corrected everywhere to 24/50 initial reads (48%), 3 maintainer-rejected, 21 survived maintainer scrutiny (42%); the earlier "23/50" and "20/50" phrasings in this log are superseded by this line and evidence/recall-check.md.

- 2026-12-02 stage 1 round 4: STACKCHECK repositioned (absorb-and-beat, prior art credited, no unclaimed claims) SUPPORTED by cross-check (vultr/glm-5.3). Uncurated recall check PASSED (23/50 maintainer-surviving reports, 2 verified release-note omissions). Mandatory fix applied: maintainer verdicts first-class; paperless#14795 downgraded to verdict fixture. Postmortem 01 resolved. `python3 scripts/gate.py 1` exit 0. Stage 2 started — constraint: everything local, no push/deploy.

- 2026-12-02 stage 0: Devpost fetched (overview/rules/resources/updates), rubric + config written; `python3 scripts/gate.py 0` exit 0. Key: deadline Dec 7 10:30am IST, $15K/1 winner, students-only flag noted, video 2–4 min, no sponsor tech, live deployment + public repo required.
- 2026-12-02 stage 1: two discovery rounds, 6 scenes, 2 candidates (TRACEPM, STACKPLAN) cross-checked on vultr/mimo-v2.6-pro and both contradicted (free tools already ship both); ideas.md Decision: no recommendation; `python3 scripts/gate.py 1` exit 10 — waiting on human direction (new round with their input, test the issue-mining residue, or stop).
- 2026-12-02 stage 1 round 3: human chose option 2 (test the issue-mining residue). Precondition PASSED: 3 verified cases of breaking changes in issues but absent from release notes (Mealie v3.21.0 OIDC — maintainer-confirmed, release notes fetched; Open WebUI v0.5.6 ChromaDB — release notes fetched; Gitea v1.26.0 run-links). Idea STACKCHECK drafted in ideas.md; round-3 cross-check dispatched to fresh evaluator session (vultr/mimo-v2.6-pro).
- 2026-12-02 stage 1 round 3 result: STACKCHECK CONTRADICTED on novelty — UpgradeRiskAnalyzer (NuGet), augur (pub.dev) and landmines (Product Hunt) ship issue-mining for update risk; all 3 pain cases verified but mechanism claimed. Three strikes → postmortem written (evidence/postmortems/01-idea-differentiation-collapse.md); ideas.md Decision: no recommendation; `python3 scripts/gate.py 1` exit 10. Human options: repositioned-STACKCHECK bet (recall test + token + prior art cited), their own scene, or stop. ~1.5 build days left to Dec 4 freeze.
