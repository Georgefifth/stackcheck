# State

- hackathon: Zyrelyx
- url: https://zyrelyx-global-ai-hackathon.devpost.com/
- stage: 2
- status: in_progress
- human_confirmed_eligible: yes
- human_approved_idea: yes
- human_approved_slice: no
- human_approved_demo: no
- human_submitted: no
- updated: 2026-12-02

## Handoff

Stage 2 (spec, design direction, contract) — IN PROGRESS. Stage 1 COMPLETE: gate 1 exit 0 with Idea STACKCHECK (`supported` by the round-4 cross-check on vultr/glm-5.3 — the first supported verdict in four rounds). human_approved_idea: yes (human pre-approval in the delegation message). Postmortem 01 resolved. Brief: project/brief.md. The binding cross-check fix: maintainer verdicts are first-class card data; paperless-ngx#14795 never ships as an unflagged card.

Where we are: 2026-12-02. Deadline Dec 7 10:30am IST. Feature freeze Dec 4 10:30am IST. Next: stage 2 (project/spec.md, Mobbin design compilation via select_mobbin_ref.py + design/tokens.css + direction/ux-contract, contracts/slice.md, independent contract review, gate 2), then stage 3 (the slice build — precheck, probe, visual_refine, slice review) until `python3 scripts/gate.py 3` exits 10 (human_approved_slice). HUMAN CONSTRAINT IN FORCE: everything local — no git push, no external deployment; live_url points at the local dev server until the human decides on deployment. At slice approval, ask the human for the server-side LLM API key (live classification) and optionally a read-only GitHub token (live enrichment); the judged demo needs neither.

Which command to run first next session: `python3 scripts/gate.py 2` after the stage-2 artifacts are written, or `python3 scripts/gate.py status` to see where things stand.

Key files: project/brief.md, project/ideas.md (Recommendation), evaluation/idea-cross-check.md, evidence/recall-check.md, evidence/postmortems/01-idea-differentiation-collapse.md (resolved), project/memory.md.

## Log

- 2026-12-02 stage 1 round 4: STACKCHECK repositioned (absorb-and-beat, prior art credited, no unclaimed claims) SUPPORTED by cross-check (vultr/glm-5.3). Uncurated recall check PASSED (23/50 maintainer-surviving reports, 2 verified release-note omissions). Mandatory fix applied: maintainer verdicts first-class; paperless#14795 downgraded to verdict fixture. Postmortem 01 resolved. `python3 scripts/gate.py 1` exit 0. Stage 2 started — constraint: everything local, no push/deploy.

- 2026-12-02 stage 0: Devpost fetched (overview/rules/resources/updates), rubric + config written; `python3 scripts/gate.py 0` exit 0. Key: deadline Dec 7 10:30am IST, $15K/1 winner, students-only flag noted, video 2–4 min, no sponsor tech, live deployment + public repo required.
- 2026-12-02 stage 1: two discovery rounds, 6 scenes, 2 candidates (TRACEPM, STACKPLAN) cross-checked on vultr/mimo-v2.6-pro and both contradicted (free tools already ship both); ideas.md Decision: no recommendation; `python3 scripts/gate.py 1` exit 10 — waiting on human direction (new round with their input, test the issue-mining residue, or stop).
- 2026-12-02 stage 1 round 3: human chose option 2 (test the issue-mining residue). Precondition PASSED: 3 verified cases of breaking changes in issues but absent from release notes (Mealie v3.21.0 OIDC — maintainer-confirmed, release notes fetched; Open WebUI v0.5.6 ChromaDB — release notes fetched; Gitea v1.26.0 run-links). Idea STACKCHECK drafted in ideas.md; round-3 cross-check dispatched to fresh evaluator session (vultr/mimo-v2.6-pro).
- 2026-12-02 stage 1 round 3 result: STACKCHECK CONTRADICTED on novelty — UpgradeRiskAnalyzer (NuGet), augur (pub.dev) and landmines (Product Hunt) ship issue-mining for update risk; all 3 pain cases verified but mechanism claimed. Three strikes → postmortem written (evidence/postmortems/01-idea-differentiation-collapse.md); ideas.md Decision: no recommendation; `python3 scripts/gate.py 1` exit 10. Human options: repositioned-STACKCHECK bet (recall test + token + prior art cited), their own scene, or stop. ~1.5 build days left to Dec 4 freeze.
