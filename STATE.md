# State

- hackathon: Zyrelyx
- url: https://zyrelyx-global-ai-hackathon.devpost.com/
- stage: 1
- status: in_progress
- human_confirmed_eligible: yes
- human_approved_idea: no
- human_approved_slice: no
- human_approved_demo: no
- human_submitted: no
- updated: 2026-12-02

## Handoff

Stage 1 (ideation) — THREE discovery rounds complete, all candidates rejected by independent cross-check; gate 1 exits 10 at the human gate. THREE-STRIKES POSTMORTEM WRITTEN: evidence/postmortems/01-idea-differentiation-collapse.md (status: open). No code written; nothing exists beyond pipeline scaffolding, project/ files, evaluation/ and evidence/.

Where we are: 2026-12-02 07:01 UTC (Dec 2, ~15:00 IST). Deadline Dec 7 10:30am IST. Feature freeze (self-imposed, deadline − 3d) is Dec 4 10:30am IST — about 1.5 build days remain. Rounds 1–3: TRACEPM (agent post-mortems), STACKPLAN (compose update planner) and STACKCHECK (issue-mined pre-update check) each had real, verified user pain and each was contradicted on differentiation by shipped tools — the last one to UpgradeRiskAnalyzer (NuGet), augur (pub.dev) and landmines (Product Hunt), which my ecosystem-parochial searches missed. All evidence and both conditional paths are in project/ideas.md (Recommendation) and evaluation/idea-cross-check.md (rounds 1–3).

What the human must decide (gate message: "No idea cleared the evidence and product review. Start a new discovery round or stop."):
1. Take the repositioned STACKCHECK bet (me-too mechanism, packaging-differentiated: compose-native, zero-install, quote-or-drop, prior art cited openly) — consciously accepting a thin Innovation 25% story. Preconditions before any app code: five-service uncurated recall test (~1–2h, must surface real breakage reports beyond the 3 curated cases), a free read-only GitHub token confirmed, "N users reported" framing with disputes shown. If taken, next steps: run recall test → confirm token + LLM key → redraft dossier (round 4, repositioned) → fresh cross-check → gate 1 → idea approval → build (~1 day).
2. Give a scene from their own life/domain — a non-devtool, non-technical-community workflow with public first-hand evidence (the only direction where adversarial sweeps plausibly cannot find a shipped tool).
3. Stop — the postmortem's honest conclusion is that a token-probability entry on a collapsed differentiation story costs more than it can win.

Which command to run first next session: `python3 scripts/gate.py 1` after ideas.md is updated per the human's decision. Read evidence/postmortems/01-idea-differentiation-collapse.md before any new discovery round — it contains the changed search protocol (mechanism-level sweeps across package registries, Product Hunt, MCP directories; read incumbents' own docs before claiming gaps).

Key files: project/rubric.md, project/ideas.md, evaluation/idea-cross-check.md, evidence/postmortems/01-idea-differentiation-collapse.md, project/memory.md.

## Log

- 2026-12-02 stage 0: Devpost fetched (overview/rules/resources/updates), rubric + config written; `python3 scripts/gate.py 0` exit 0. Key: deadline Dec 7 10:30am IST, $15K/1 winner, students-only flag noted, video 2–4 min, no sponsor tech, live deployment + public repo required.
- 2026-12-02 stage 1: two discovery rounds, 6 scenes, 2 candidates (TRACEPM, STACKPLAN) cross-checked on vultr/mimo-v2.6-pro and both contradicted (free tools already ship both); ideas.md Decision: no recommendation; `python3 scripts/gate.py 1` exit 10 — waiting on human direction (new round with their input, test the issue-mining residue, or stop).
- 2026-12-02 stage 1 round 3: human chose option 2 (test the issue-mining residue). Precondition PASSED: 3 verified cases of breaking changes in issues but absent from release notes (Mealie v3.21.0 OIDC — maintainer-confirmed, release notes fetched; Open WebUI v0.5.6 ChromaDB — release notes fetched; Gitea v1.26.0 run-links). Idea STACKCHECK drafted in ideas.md; round-3 cross-check dispatched to fresh evaluator session (vultr/mimo-v2.6-pro).
- 2026-12-02 stage 1 round 3 result: STACKCHECK CONTRADICTED on novelty — UpgradeRiskAnalyzer (NuGet), augur (pub.dev) and landmines (Product Hunt) ship issue-mining for update risk; all 3 pain cases verified but mechanism claimed. Three strikes → postmortem written (evidence/postmortems/01-idea-differentiation-collapse.md); ideas.md Decision: no recommendation; `python3 scripts/gate.py 1` exit 10. Human options: repositioned-STACKCHECK bet (recall test + token + prior art cited), their own scene, or stop. ~1.5 build days left to Dec 4 freeze.
