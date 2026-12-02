# Competitor-UX benchmark — baseline (round 1)

- contract: competitor-ux-baseline
- round: 1
- verdict: PASS
- benchmark_status: compared (ours + 1 observed competitor scored by the vision reviewer; 2 competitor attempts recorded blocked)
- builder_model: vultr/deepseek-v4.1-flash-1017
- builder_note: operator refinement followed the lane build
- evaluator_model: vultr/glm-5.3 (browser traces) + vultr/mimo-v2.6-flash (vision reviewer, scorer default)
- viewport: 1366x625
- task: before upgrading a pinned compose stack, learn what users actually reported after upgrading jellyfin/jellyfin 12.3 → 12.4 and how to recover
- scores: ours hierarchy=5 craft=5 feedback=5 task_friction=4 | manual-ritual hierarchy=3 craft=5 feedback=3 task_friction=2
- p0: 0
- p1: 0
- p2: 1 (filed to evaluation/bugs.md — flagship finding below the fold at 1366x625)
- stranger_test: n/a (benchmark run; the task is the approved representative case)

`verdict: PASS` means the baseline benchmark completed end to end (task executed in clean browser sessions, per-product traces and captures saved, scorer run to a `compared` result). It is not a slice pass/fail gate. Keep benchmark scores separate from candidate selection: this run locates specific improvements for the fix round and the retest.

## Where everything landed

- Manifest: `evidence/ux-benchmark/baseline-manifest.json` (builder model recorded; notes operator refinement followed the lane build)
- Scorer output: `evidence/ux-benchmark/baseline.json` (status `compared`, vision reviewer `vultr/mimo-v2.6-flash` — the deterministic scorer default for this builder model; the retest must repeat the same task, viewport and reviewer)
- Traces: `ours-before.md`, `competitor-1.md` (manual ritual), `competitor-2-landmine.md`, `competitor-3-palier.md` — all under `evidence/ux-benchmark/`
- Captures (all 1366x625, scale 1, no full-page): `ours-first.png`, `ours-outcome.png`, `ours-outcome-repin.png`, `github-first.png`, `github-outcome.png`, `landmine-first.png`, `landmine-outcome.png`, `palier-first.png`, `palier-outcome.png`
- Raw per-flow observations (actions with timestamps, extracted page text, console/network log): `ours-observations.json`, `github-observations.json`, `landmine-observations.json`, `palier-observations.json`
- Probe of the slice during the run: `evidence/ux-benchmark/probe-ours/latest.json` — PROBE OK, 0 warnings

## Per-product access status

| product | what it is | access | result |
|---|---|---|---|
| ours (STACKCHECK, http://localhost:5173) | the slice under test | observed | complete expected outcome in 4 actions, 83 ms to render, zero console errors / failed requests |
| manual-ritual (GitHub releases + issue search) | the incumbent workflow the product replaces | observed | issue #18584 found in 8 actions across 3 pages; partial outcome (see below) |
| landmine (https://landmine.tech/) | coding-agent lockfile tool from the idea research | blocked | only browser input rejects the task input verbatim: "jellyfin/jellyfin:12.3 is not an npm package name"; real paths need a Node CLI / MCP install — no score |
| palier (github.com/kOlapsis/palier) | compose upgrade agent from the idea research | blocked | self-hosted Go binary / container with Docker socket; no hosted or browser version ("One Go binary, one container, the Docker socket") — no score |

Both blocked attempts were really attempted and captured (`landmine-outcome.png` shows the visible rejection; `palier-first/outcome.png` show what a browser can reach). Per the variant the limitations are preserved and neither receives a score.

## What each path delivered on the shared task

Expected useful outcome: "2 users reported" hardware acceleration silently reset with verbatim quotes + the "not in the release notes" flag + a recovery step (stay on jellyfin/jellyfin:12.3, back up /config/encoding.xml).

- **ours**: all three parts on one card, 4 actions (open, paste, click, one scroll), 83 ms to results. Count, two verbatim quote-checked blocks, the related-not-counted line, the red "Not in the release notes" stamp, maintainer verdict, and the re-pin step with a copy button (`ours-outcome.png`, `ours-outcome-repin.png`).
- **manual-ritual**: the verbatim report (it is the primary source) but **no "2 users reported" synthesis, no release-notes-omission flag, and no pre-upgrade recovery step**. The issue's fix-forward "Workaround" ("Re-select NVIDIA NVENC… or edit encoding.xml while stopped") sits ~2 screens below the fold (y=1299), the confirmation "I can confirm this." at y=1554; the reader must count users and cross-reference the notes themselves, and synthesize the safe plan themselves. 8 actions across 3 pages (release notes → issues search → issue page) for one service of five in the stack.

## Score comparison (vision reviewer `vultr/mimo-v2.6-flash`, anchors 1–5)

| dimension | ours | manual-ritual | cited observations |
|---|---|---|---|
| hierarchy | 5 | 3 | ours: pitch, labelled input and primary action all on the first screen (image1). ritual: the first screen (v12.4 notes, image3) does not surface the task outcome at all — "bugfixes" only |
| craft | 5 | 5 | ours: coherent card surface, single alignment line, monospace quotes, distinct chips (image2). ritual: standard GitHub polish (image4) — a tie, as expected against GitHub itself |
| feedback | 5 | 3 | ours: 83 ms render, "Checked 5 services — 4 with reports", per-quote "checked word for word" lines, re-pin copy button (trace). ritual: controls respond but nothing tells the user what to do next with the information (trace) |
| task friction | 4 | 2 | ours: 4 actions, complete outcome on one card. ritual: 8 actions across 3 pages plus ~2 screens of scrolling, and the outcome is still partial (trace) |

## Biggest evidenced gap (our advantage over the accessible alternative)

**The synthesis is the product, and the incumbent ritual cannot produce it at any action count.** On the shared jellyfin 12.3 → 12.4 task the manual ritual finds the raw report (8 actions, 3 pages, first query `after upgrading 12.4` does surface #18584) but never yields the "2 users reported" count, the "not in the release notes" flag, or a pre-upgrade re-pin step — those exist only as mental cross-referencing a human must do per service, which is exactly the 20-minute-per-stack archaeology the spec records. Ours delivers all three in 4 actions and 83 ms (task friction 4 vs 2, feedback 5 vs 3, hierarchy 5 vs 3). Craft is a tie (5 vs 5) — GitHub's own polish is not a gap we should chase on this task.

## The gap our slice should close (located improvement, filed as P2)

At the benchmark viewport the payoff is not first-screen: the jellyfin card — the strongest confirmed break and the task's target — starts at y=730, below the "Checked 5 services" summary and the grafana card, and its "Not in the release notes" stamp and re-pin step need a second scroll inside the 936px card. `sortByRisk` defaults to `false` (app/src/App.tsx line 37), so compose order wins. The vision reviewer's own task-friction 4/5 cites exactly this. Fix candidates that fit the approved scope: default the results to risk order, or surface the highest-severity finding in the summary strip. Evidence: `ours-observations.json` (card geometry), `ours-outcome.png` vs `ours-outcome-repin.png`.

## Not tested in this run

- The optional read-only-token live-enrichment path (out of scope for this task; the fixture path is the judged path).
- Mobile (390px) — the variant calls for one relevant viewport; 1366x625 was chosen. The probe run covers mobile measurements (`probe-ours/latest.json`, no failures).
- The "Sort by risk" toggle's effect on ordering (recorded as available, not exercised in the trace).
- The retest round: run `competitor-ux retest vultr/deepseek-v4.1-flash-1017` after the fix; keep the same task, viewport, products and competitor captures (`check_retest` enforces identical competitor captures; use the same scorer default — no `--model` was supplied here).
