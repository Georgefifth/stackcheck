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

Where we are: 2026-12-02. Deadline Dec 7 10:30am IST. Feature freeze Dec 4 10:30am IST. Stage 2 artifacts all written (spec with the Product value case, contracts/slice.md, design trio compiled from the Mobbin lock — Lovable skeleton, consensus — tokens.css, direction.md, ux-contract.md, claims ledger, pitch, LICENSE, committed representative + example stack manifests). Contract review rounds 1–3 each failed on distinct causes and every fix is applied (commits dd2f227, bf0c89b, a5e6e5e): quote defects re-extracted verbatim + matching/counting rules defined, both paperless reports demoted to maintainer-rejected weak signals, finding/weak-signal semantics defined, quote string aligned, recall figure corrected to 24/50 initial (48%) − 3 rejected = 21 survived (42%). Product value has been PASS since round 3. RE-REVIEW ROUND 4 IS RUNNING in the background (evaluator, vultr/glm-5.3, digest 73fccff9…): it must confirm R3-1 and close bugs #6/#9 (bugs #5/#7/#8 already ticked). Next: on round-4 `verdict: PASS` + `product value: PASS` + matching digest, tick bugs #6/#9 per its confirmation, run `python3 scripts/gate.py 2` (expect exit 0), then Stage 3 per pipeline/stages/03-slice.md (slice-comparison with 2 workers vultr/deepseek-v4.1-flash-1017 + vultr/glm-5.3-flash per pipeline/profiles/vultr-review.json, precheck, probe, visual_refine, competitor-ux benchmark, /hack-review slice) until `python3 scripts/gate.py 3` exits 10 (human_approved_slice). HUMAN CONSTRAINT IN FORCE: everything local — no git push, no external deployment; live_url points at the local dev server until the human decides on deployment. At slice approval, ask the human for the server-side LLM API key (live classification) and optionally a read-only GitHub token (live enrichment); the judged demo needs neither. Stop rule status: rounds 1–3 failed for DIFFERENT causes each time (quote defects → #14747 classification → figure arithmetic), so the "twice for the same reason" rule has not fired; if round 4 fails the figure check a third time, that IS three strikes on one check — write the postmortem and stop for the human.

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
