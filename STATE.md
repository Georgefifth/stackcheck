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

Where we are: 2026-12-02. Deadline Dec 7 10:30am IST. Feature freeze Dec 4 10:30am IST. Stage 2 is nearly done: all artifacts written (spec with the Product value case, contracts/slice.md, design trio compiled from the Mobbin lock — Lovable skeleton, consensus — tokens.css, direction.md, ux-contract.md, claims ledger in audit format, pitch, LICENSE). Contract review round 1 returned FAIL with exact rewrites; ALL fixes are applied (two defective quotes re-extracted verbatim + matching/counting rules defined, committed evidence/representative-stack.yml and evidence/example-stack.yml, contract rewritten with checks 1-6 + edge cases M1-M8) and RE-REVIEW ROUND 2 IS RUNNING in the background (evaluator, vultr/glm-5.3, digest 86d0f70f…). Next: when the review returns verify `verdict: PASS` + `product value: PASS` + the digest, tick the four evaluation/bugs.md boxes the review confirms fixed, run `python3 scripts/gate.py 2` (expect exit 0), then Stage 3 per pipeline/stages/03-slice.md (slice-comparison with 2 workers vultr/deepseek-v4.1-flash-1017 + vultr/glm-5.3-flash per pipeline/profiles/vultr-review.json, precheck, probe, visual_refine, competitor-ux benchmark, /hack-review slice) until `python3 scripts/gate.py 3` exits 10 (human_approved_slice). HUMAN CONSTRAINT IN FORCE: everything local — no git push, no external deployment; live_url points at the local dev server until the human decides on deployment. At slice approval, ask the human for the server-side LLM API key (live classification) and optionally a read-only GitHub token (live enrichment); the judged demo needs neither. If the re-review FAILS a second time for the same reason, stop and report the disagreement to the human (stage 2 stop rule).

Which command to run first next session: `python3 scripts/gate.py 2` after the stage-2 artifacts are written, or `python3 scripts/gate.py status` to see where things stand.

Key files: project/brief.md, project/ideas.md (Recommendation), evaluation/idea-cross-check.md, evidence/recall-check.md, evidence/postmortems/01-idea-differentiation-collapse.md (resolved), project/memory.md.

## Log

- 2026-12-02 stage 2 correction (contract review round 3): the recall figure was double-subtracted and is corrected everywhere to 24/50 initial reads (48%), 3 maintainer-rejected, 21 survived maintainer scrutiny (42%); the earlier "23/50" and "20/50" phrasings in this log are superseded by this line and evidence/recall-check.md.

- 2026-12-02 stage 1 round 4: STACKCHECK repositioned (absorb-and-beat, prior art credited, no unclaimed claims) SUPPORTED by cross-check (vultr/glm-5.3). Uncurated recall check PASSED (23/50 maintainer-surviving reports, 2 verified release-note omissions). Mandatory fix applied: maintainer verdicts first-class; paperless#14795 downgraded to verdict fixture. Postmortem 01 resolved. `python3 scripts/gate.py 1` exit 0. Stage 2 started — constraint: everything local, no push/deploy.

- 2026-12-02 stage 0: Devpost fetched (overview/rules/resources/updates), rubric + config written; `python3 scripts/gate.py 0` exit 0. Key: deadline Dec 7 10:30am IST, $15K/1 winner, students-only flag noted, video 2–4 min, no sponsor tech, live deployment + public repo required.
- 2026-12-02 stage 1: two discovery rounds, 6 scenes, 2 candidates (TRACEPM, STACKPLAN) cross-checked on vultr/mimo-v2.6-pro and both contradicted (free tools already ship both); ideas.md Decision: no recommendation; `python3 scripts/gate.py 1` exit 10 — waiting on human direction (new round with their input, test the issue-mining residue, or stop).
- 2026-12-02 stage 1 round 3: human chose option 2 (test the issue-mining residue). Precondition PASSED: 3 verified cases of breaking changes in issues but absent from release notes (Mealie v3.21.0 OIDC — maintainer-confirmed, release notes fetched; Open WebUI v0.5.6 ChromaDB — release notes fetched; Gitea v1.26.0 run-links). Idea STACKCHECK drafted in ideas.md; round-3 cross-check dispatched to fresh evaluator session (vultr/mimo-v2.6-pro).
- 2026-12-02 stage 1 round 3 result: STACKCHECK CONTRADICTED on novelty — UpgradeRiskAnalyzer (NuGet), augur (pub.dev) and landmines (Product Hunt) ship issue-mining for update risk; all 3 pain cases verified but mechanism claimed. Three strikes → postmortem written (evidence/postmortems/01-idea-differentiation-collapse.md); ideas.md Decision: no recommendation; `python3 scripts/gate.py 1` exit 10. Human options: repositioned-STACKCHECK bet (recall test + token + prior art cited), their own scene, or stop. ~1.5 build days left to Dec 4 freeze.
