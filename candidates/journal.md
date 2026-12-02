# Slice-comparison operator journal (stage 3)

Frozen inputs: `candidates/candidate-1/` and `candidates/candidate-2/` are identical full-workspace copies of the project at the gate-2-passing state (commit pending: stage-2 final), made BEFORE candidate work began, excluding `candidates/`, `.git`, `node_modules`, `__pycache__`. Build prompt: `candidates/BUILD-PROMPT.md` (byte-identical copy inside each workspace as `FROZEN-BUILD-PROMPT.md`).

| Lane | Builder model (pipeline/profiles/vultr-review.json workers) | Workspace | Port | Start (UTC) | Stop (UTC) | Modern Web Guidance version |
|---|---|---|---|---|---|---|
| candidate-1 | vultr/deepseek-v4.1-flash-1017 | candidates/candidate-1 | 4183 | (recorded by builder) | (recorded by builder) | 2026_11_26-0b45137d (installed 2026-12-02, `.agents/skills/modern-web-guidance`) |
| candidate-2 | vultr/glm-5.3-flash | candidates/candidate-2 | 4184 | (recorded by builder) | (recorded by builder) | 2026_11_26-0b45137d (installed 2026-12-02, `.agents/skills/modern-web-guidance`) |

Time budget: identical for both lanes — at most 45 minutes wall clock from each lane's recorded start, single build pass, then stop and report. No repair rounds at this stage (repairs happen only on the selected candidate).

Review plan (after both lanes stop): shared local precheck + shared Playwright task (`shared-check.mjs`) per lane on its port, representative case from `evidence/representative-stack.yml` run independently in both lanes, error path, identical captures at 1366x625 and 390x760 (first + result states), manifest from `pipeline/templates/slice-review.json` with neutral evidence (no model or lane identifiers in text/screenshots/fixture labels), vision IDs proven with `scripts/smoke_review_models.py`, then `python3 scripts/review_stage.py <manifest> --out evidence/review/slice-attempt-01`. Winner transplanted to `app/`; loser and this journal kept intact.
