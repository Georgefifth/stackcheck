# Project memory

Durable facts a fresh session needs. Read at session start. Keep it short and current.

## Decisions
- 2026-12-02 (stage 0) Deadline set to 2026-12-07T10:30:00+05:30 (Devpost says "10:30am IST"; organizer is India-based). Video max 240s (2–4 min target). No sponsor tech. Single $15K prize, 1 winner.
- 2026-12-02 (stage 0) The Devpost eligibility block lists "Students only" while the rules text never mentions students; human_confirmed_eligible was already yes in STATE.md, but the conflict is recorded in the rubric and flagged to the human.
- 2026-12-02 (stage 1, round 1) Rejected on documented crowding: GitHub-issue triage (MaintainerOS already won a hackathon with this shape; GitHub ships free dedup actions) and medical-bill decoder (3 same-shape Devpost projects, OCR demo risk).
- 2026-12-02 (stage 1, round 1) Idea TRACEPM (agent-run post-mortem) CONTRADICTED by independent cross-check (vultr/mimo-v2.6-pro): agent-tracedown (Apache-2.0, paste-an-export), AgentDebugX (EMNLP 2026), LangSmith Engine, Langfuse Halo (free tier) and several past Devpost submissions already own the niche; flagship Reddit source was a competitor's zero-comment self-promo. See evaluation/idea-cross-check.md.
- 2026-12-02 (stage 1, round 2) Scam-message checker rejected before dossier: 82 Devpost matches incl. near-identical FinGuard AI.
- 2026-12-02 (stage 1, round 2) Idea STACKPLAN (safe-update planner for docker compose stacks) drafted: Devpost 0 matches on two differently-worded queries; incumbent tools notify/bump/execute but none reads release notes or plans; Watchtower archived Dec 17 2025 (tailwind). Cross-check running on fresh evaluator session (vultr/mimo-v2.6-pro).
- 2026-12-02 (stage 1, round 2 result) STACKPLAN CONTRADICTED too: PatchPanda (346 stars, XDA-covered), palier (quote-validated AI upgrade plans + stepwise rollback), shiplog (advisory risk badges), Kestra blueprint (exact schema) and Renovate's embedded release notes all falsified the differentiation claim.
- 2026-12-02 (stage 1, round 3 result) STACKCHECK (issue-mined pre-update check) CONTRADICTED on novelty: UpgradeRiskAnalyzer (NuGet), augur (pub.dev), landmines (Product Hunt) ship issue-mining for update risk; my searches missed other registries (root cause). All 3 pain cases verified (Mealie maintainer-confirmed "it slipped my mind"). Three strikes → postmortem evidence/postmortems/01-idea-differentiation-collapse.md (status: open). Gate 1 exit 10, Decision: no recommendation.
- 2026-12-02 (stage 1, meta) NEW SEARCH PROTOCOL for any future discovery round (from the postmortem): search the MECHANISM (not the use case) across npm/PyPI/NuGet/pub.dev/crates.io/Go, Product Hunt, MCP directories, GitHub topics, arXiv; read top incumbents' own docs before claiming gaps; treat "unclaimed" as a hypothesis to falsify. Best untried direction: a non-devtool, non-technical-community scene from the human's own life/domain.

## Gotchas
- Feature freeze (deadline − 3d) is Dec 4 10:30am IST — only ~2 build days from Dec 2. Scope to one deep slice.
- kv() in gate.py parses single-line `- Key: value` entries only: long values must stay on one line in ideas.md/brief.md fields.
- Ideas must be single-token IDs (regex `Idea ([A-Z0-9]+)` — no hyphens) and every idea block in ideas.md needs all 11 fields plus a URL in first-hand evidence.
- Never write review/eval outcomes into a file before the review actually runs (caught and fixed during stage 1).
- Cross-check lessons (from TRACEPM rejection): verify a Reddit source's author isn't a tool-builder self-promoting; run multiple Devpost search phrasings (single-query claims proved false); assume any hot AI-agent devtool niche has free OSS clones — search for them BEFORE drafting the dossier; demand a real-input instant demo (builder's own format = circular validation).
- The app will need a server-side LLM API key from the human; STACKPLAN additionally needs a read-only GitHub token (unauthenticated GitHub API is 60 req/h, too low for judging week). Ask at the idea-approval gate.

## Commands that work
- `python3 scripts/devpost_intake.py <url>` — fetch Devpost pages into project/devpost/.
- `python3 scripts/devpost_search.py "<description>"` — Devpost crowding search.
- `python3 scripts/gate.py <stage>` — stage gates (0 exit 0 passed; 1 expects human gate).
- `python3 scripts/gate.py status` — quick table of all gates.
- Independent reviews/cross-checks: subagent `evaluator` with model `vultr/mimo-v2.6-pro` (different family from builder glm-5.3); evaluator writes only to evaluation/ and evidence/.
