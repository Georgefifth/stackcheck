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

Stage 1 (ideation) ran two full discovery rounds on Dec 2 and produced NO supported candidate; gate 1 exits 10 waiting on a human decision. The build has not started — nothing exists in the repo beyond pipeline scaffolding, project/ files and evidence/.

What is done: Devpost pages fetched and rubric written (stage 0, gate 0 passed). Six idea scenes probed with public first-hand evidence (project/ideas.md "Search and rejections"): GitHub-issue triage (crowded — a winner + GitHub's own free actions), medical-bill decoder (3 same-shape Devpost entries), agent-trace post-mortems (contradicted: agent-tracedown, AgentDebugX, LangSmith Engine, Langfuse Halo all shipped), scam-message triage (82 Devpost matches), compose-stack update planner (contradicted: PatchPanda 346 stars, palier, shiplog, Kestra blueprint, Renovate release-notes PRs). Both drafted candidates were rejected by the independent cross-check on vultr/mimo-v2.6-pro (evaluation/idea-cross-check.md, rounds 1–2) after my differentiation claims were falsified by shipped free tools.

What the human must decide (gate 1 message): "No idea cleared the evidence and product review. Start a new discovery round or stop." Concretely, pick one:
1. Give a scene/workflow the human knows first-hand (their chore, their colleagues', their family's) — best evidence source; it goes through the same cross-check before build.
2. Green light testing the one unclaimed residue the cross-checks identified: issue-mining that catches a real breaking change that release notes did NOT state. Precondition before any code: 2–3 such cases produced by hand (image, version span, issue URL, verbatim quote). If they cannot be found, the residue is empty.
3. Stop — accept not submitting this hackathon (deadline Dec 7, 10:30am IST).

Time implications: feature freeze is Dec 4, 10:30am IST; every hour of decision time shrinks the build window. A decision within ~half a day still allows one deep slice. Next session after the human's input: update ideas.md (new round or new candidate), rerun the cross-check discipline, `python3 scripts/gate.py 1`; on exit 0 the human then picks the idea (human_approved_idea) and writes project/brief.md.

Key files: project/rubric.md (rules + dates), project/ideas.md (all evidence + rejections), evaluation/idea-cross-check.md (both skeptical reviews), project/memory.md (lessons). Runtime keys the human will eventually need for any AI build: a server-side LLM API key and (for some ideas) a read-only GitHub token.

## Log

- 2026-12-02 stage 0: Devpost fetched (overview/rules/resources/updates), rubric + config written; `python3 scripts/gate.py 0` exit 0. Key: deadline Dec 7 10:30am IST, $15K/1 winner, students-only flag noted, video 2–4 min, no sponsor tech, live deployment + public repo required.
- 2026-12-02 stage 1: two discovery rounds, 6 scenes, 2 candidates (TRACEPM, STACKPLAN) cross-checked on vultr/mimo-v2.6-pro and both contradicted (free tools already ship both); ideas.md Decision: no recommendation; `python3 scripts/gate.py 1` exit 10 — waiting on human direction (new round with their input, test the issue-mining residue, or stop).
