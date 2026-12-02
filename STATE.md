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

Where we are: 2026-12-02. Deadline Dec 7 10:30am IST. Feature freeze Dec 4 10:30am IST. STAGE 2 COMPLETE (`gate.py 2` exit 0, digest afc59bb6…). STAGE 3 slice-comparison: attempt-01 FAILED both lanes (c1: visual specialist FAIL — "Check this stack" pill clipped at the 1366x625 fold, reproducible from the capture; c2: hard check FAIL — 400-on-bad-input console error). REPAIR ROUND 1 RUNNING (background): both lanes repairing from the identical defect report `candidates/repair-round-1.md` (defects A+B + secondary notes; 25-min budgets; sessions ses_dc922dc46ffeNzr1t9I2IWlE0w = c1/deepseek-v4.1-flash-1017, ses_dc922dc3dffe6dr4XK4l9UTLUV = c2/glm-5.3-flash). shared-check is v4 now (FULL-pill-in-fold bbox assertion — the old isVisible() bug is exactly what let the clip through; caught by the visual specialist). Production servers for QA: PORT=4183/4184 `npm run start` in each lane's app/ (dev mode contends on Vite HMR port 24678 — never co-run dev servers). QA-INTEGRITY INCIDENT (candidate-1 app had served BOTH ports; byte-identical PNGs exposed it) is documented with corrections + new cross-lane evidence protocol in `candidates/journal.md` — read it before trusting cross-lane evidence. NEXT: attempt-02 RUNNING in background (`python3 scripts/review_stage.py slice-review-manifest.json --out evidence/review/slice-attempt-02`; its hard checks re-run precheck + shared-check v4 per lane and refresh the captures in evidence/review-inputs/ before snapshotting — post-repair state of record). Expected: both lanes' hard checks now pass (c2's 400-defect fixed) -> specialist reviews both lanes -> blind comparison (judges qwen3.8-flash-next + mimo-v2.6-flash + glm-5.3, swap_check, min 2 consistent votes) or single-passed winner. On a "passed" result with winner: record in candidates/journal.md, transplant winner's app/ to root app/, then 03-slice.md steps 3-7: probe.mjs + up to 3 visual_refine rounds, representative product-use re-run, competitor-ux baseline+retest (`/hack-review competitor-ux baseline vultr/glm-5.3-flash`), `/hack-review slice` (max 3 rounds, fix every P0/P1), evidence/slice/notes.md, `python3 scripts/gate.py 3` → expect exit 10 (human_approved_slice). If attempt-02 has BOTH lanes failing again: one more targeted repair round max, then escalate to the human (stage 3 "if a criterion still fails after 3, stop"). Known remaining item from repair round 1 (both lanes): result-state red flag + first verdict sit below the fold at 1366x625 in candidate-1 (candidate-2 fixed it); the visual specialist flagged this as secondary/non-decisive — handle in visual_refine on the winner if it surfaces again. HUMAN CONSTRAINT: everything local — no push, no external deployment. At slice approval ask the human for the server-side LLM API key (+ optional read-only GitHub token); the judged demo needs neither.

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
