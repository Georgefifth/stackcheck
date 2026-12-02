# Slice-comparison operator journal (stage 3)

Frozen inputs: `candidates/candidate-1/` and `candidates/candidate-2/` are identical full-workspace copies of the project at the gate-2-passing state (commit pending: stage-2 final), made BEFORE candidate work began, excluding `candidates/`, `.git`, `node_modules`, `__pycache__`. Build prompt: `candidates/BUILD-PROMPT.md` (byte-identical copy inside each workspace as `FROZEN-BUILD-PROMPT.md`).

| Lane | Builder model (pipeline/profiles/vultr-review.json workers) | Workspace | Port | Start (UTC) | Stop (UTC) | Modern Web Guidance version |
|---|---|---|---|---|---|---|
| candidate-1 | vultr/deepseek-v4.1-flash-1017 | candidates/candidate-1 | 4183 | (recorded by builder) | (recorded by builder) | 2026_11_26-0b45137d (installed 2026-12-02, `.agents/skills/modern-web-guidance`) |
| candidate-2 | vultr/glm-5.3-flash | candidates/candidate-2 | 4184 | 2026-12-02T11:56:34Z | 2026-12-02T12:07:00Z | 2026_11_26-0b45137d (installed 2026-12-02, `.agents/skills/modern-web-guidance`) |

QA notes (neutral, identical procedure for both lanes):

- candidate-2 static precheck green: code_lint (22 warns), ui_lint, typecheck, `npm run test -- --run` (18 tests / 4 files incl. the gate self-test), build with fixture generation, `npm run test -- --run gate` green.
- Browser QA (shared-check.mjs v2): 21/21 PASS — instant example (Jellyfin flagship card, flag, quote line, re-pin step, gitea dispute, cached label, summary "Checked 5 services — 2 with reports"), representative case (all 5 quotes + both maintainer rejection verdicts + weak-signal chips + per-card counts), bad-input preserved, mobile 390px (44px pill, no horizontal scroll). Captures: evidence/review-inputs/candidate-2/{desktop,desktop-result,mobile,mobile-result}.png.
- Harness version note: shared-check.mjs v2 (fresh page load per case) is used for BOTH lanes. The v1 crash during candidate-2's run was a harness DOM assumption about the Report screen, not a product defect; v1's 9 completed assertions passed and are unchanged in v2.
- Ops note: the builder's dev server on 4184 stayed live after its session ended (a later operator start hit EADDRINUSE against it); browser QA ran against that live server.

Time budget: identical for both lanes — at most 45 minutes wall clock from each lane's recorded start, single build pass, then stop and report. No repair rounds at this stage (repairs happen only on the selected candidate).

Review plan (after both lanes stop): shared local precheck + shared Playwright task (`shared-check.mjs`) per lane on its port, representative case from `evidence/representative-stack.yml` run independently in both lanes, error path, identical captures at 1366x625 and 390x760 (first + result states), manifest from `pipeline/templates/slice-review.json` with neutral evidence (no model or lane identifiers in text/screenshots/fixture labels), vision IDs proven with `scripts/smoke_review_models.py`, then `python3 scripts/review_stage.py <manifest> --out evidence/review/slice-attempt-01`. Winner transplanted to `app/`; loser and this journal kept intact.
