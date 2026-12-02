# Competitor-UX benchmark — retest (round 2, after the fix for the baseline P2)

- contract: competitor-ux-retest
- round: 2 (retest of the baseline in `evaluation/ux-benchmark-baseline.md`)
- verdict: PASS
- benchmark_status: compared (ours rescored on fresh captures + baseline competitor evidence kept byte-identical; same default vision reviewer; check_retest OK)
- builder_model: vultr/deepseek-v4.1-flash-1017
- builder_note: slice built by vultr/deepseek-v4.1-flash-1017; operator refinement followed the lane build. Retest changes: results default to risk order, risk model puts flagged-then-confirmed ahead of disputes, stamp+notes evidence moved above the quote blocks.
- evaluator_model: vultr/glm-5.3 (independent browser replay) + vultr/mimo-v2.6-flash (vision reviewer, scorer default — same model as baseline, no `--model` flag in either run)
- viewport: 1366x625
- task: same as baseline — before upgrading a pinned compose stack, learn what users actually reported after upgrading jellyfin/jellyfin 12.3 → 12.4 and how to recover
- scores: ours hierarchy=4 craft=5 feedback=4 task_friction=5 | manual-ritual hierarchy=3 craft=4 feedback=3 task_friction=2
- p0: 0
- p1: 0
- p2: 1 (filed: recovery step below the fold with no first-screen affordance — the residual slice of the baseline P2 class)
- stranger_test: n/a (benchmark run; the task is the approved representative case)

`verdict: PASS` means the retest completed end to end per the variant: I replayed the exact task on the revised build myself and confirmed the builder's captures, the baseline competitor evidence was kept byte-identical, the scorer reran with the same default reviewer to a `compared` result, and `check_retest` passes. As at baseline, this is not a slice pass/fail gate; the benchmark locates improvements.

## The check on the builder: replay confirmed, no contradiction

I replayed the task from scratch in my own clean browser session (`evaluation/scripts/competitor-ux-retest-replay.mjs` → `evidence/eval/competitor-ux-retest/replay-observations.json`): open, paste the `evidence/representative-stack.yml` compose block, click "Check this stack", read the first results screen at 1366x625. My measurements against the builder's claims in `evidence/ux-benchmark/ours-after.md`:

| element | builder claimed | my replay (measured) | in 625px fold? |
|---|---|---|---|
| jellyfin card first | first card | card top y=184, heading y=209 (baseline: y=730) | yes |
| card order | jellyfin, grafana, immich-server, vaultwarden, paperless-ngx | exactly that (y 209 / 1145 / 1691 / 2287 / 2834) | — |
| "Sort by risk" default | on by default | `aria-pressed="true"`; source `useState(true)` at `app/src/App.tsx:37` (baseline P2 cited `useState(false)` at the same line) | — |
| count line "2 users reported hardware acceleration silently reset" | y=275 | y=275–300 | **yes** |
| red "Not in the release notes" stamp + notes evidence | y=362 | y=362–406 | **yes** |
| first verbatim quote panel | (not claimed) | y=431–643 — 94% inside the fold, only its last ~18px clips below 625 | mostly |
| confirming quote / related line / verdict / re-pin step / copy button | re-pin ≈ y=967, one scroll | y=701 / 814 / 927 / 1002 / 1039 | no |

The builder's claimed geometry matches my measurements **exactly** on both headline numbers (275, 362); the re-pin figure differs by 35px (they anchored a slightly different element) with the same conclusion. Strongest confirmation: my fresh captures are **byte-identical** to the builder's — `replay-first.png` == `ours-first-after.png` (sha256 `44397d…`) and `replay-outcome-fold.png` == `ours-outcome-after.png` (sha256 `249bec…`). The captures the scorer graded show precisely what a user gets, and the in-card order now places the stamp + "What the v12.4 release notes say (63 words)" above the quote blocks, which implements the direction's signature element (`design/direction.md`: "a red … 'Not in the release notes' flag above the affected service's finding") more faithfully than baseline. Zero console errors, zero failed requests, results rendered in 31 ms (`replay-observations.json`).

## Defect first (filed as P2, unchecked, in `evaluation/bugs.md`)

**The recovery step — the task's third expected outcome ("how to recover") — is still below the fold with no first-screen affordance.** The first results screen now shows the count, the flag and the first quote, but nothing on it says a recovery step exists: no "set the version back" text, no cue, no anchor. The re-pin step sits at y≈1002 (copy button y=1039), one in-card scroll down, and the vision reviewer docked both hierarchy (5→4: "the one hierarchy gap is the third expected outcome — the re-pin / backup recovery step — which sits at y=967 below the fold and needs a scroll") and feedback (5→4: "the first results screen offers no affordance pointing to the next action"). I confirmed the observation geometrically (`evidence/eval/competitor-ux-retest/fold-geometry.json`, `replay-outcome-repin.png`). This is not a regression introduced by the fix — at baseline the same element was ~520px further away in absolute terms and the card itself was below the fold too — it is the residual slice of the baseline P2 class, now the top remaining friction. The builder documented the constraint ("the frozen UX arc and design direction both order the re-pin after the quote blocks"), which the ux-contract's 15–30s arc permits (it allows a scroll); a fix that respects it would be an in-fold affordance (e.g. a "how to recover ↓" anchor in the summary strip or a per-card recovery teaser), not moving the re-pin above the proof.

**Not a defect — verified after I raised it:** the "Copy the re-pin step" button. My first two probes suggested no click feedback; both were my own artifacts (one run lacked clipboard permissions, one used a name-based locator that auto-waited out the 2.2s label reset). A live poll (`evidence/eval/competitor-ux-retest/copy-poll.json`) shows the full lifecycle: label flips to "Copied" with a check icon by 100 ms, resets after ~2 s, and the clipboard receives exactly `stay on jellyfin/jellyfin:12.3 and back up /config/encoding.xml before upgrading to 12.4`. Zero console errors. Recording this so the builder does not chase a ghost — and noting the confirmation is transient (2.2 s), so it is invisible in any static screenshot the benchmark or a judge reviews.

## Score comparison (same default vision reviewer `vultr/mimo-v2.6-flash`, anchors 1–5)

ours (`evidence/ux-benchmark/baseline.json` → `retest.json`):

| dimension | baseline | retest | driver of the change |
|---|---|---|---|
| hierarchy | 5 | 4 | reviewer now credits the risk-ordered first screen ("flagship jellyfin card comes first … count (y=275) and stamp (y=362) all above the 625px fold") and docks one point for the re-pin step below the fold |
| craft | 5 | 5 | unchanged coherent editorial layout |
| feedback | 5 | 4 | counts, badge, red stamp, source link and the visible "Sort by risk" toggle credited; docked for no affordance pointing at the re-pin step |
| task friction | **4** | **5** | the filed P2: "Four actions total (load, paste, click, read) … the user count, the verbatim quote and the notes-omission flag are all learned without scrolling; the only residual movement is a single in-card scroll to reach the re-pin step" |

manual-ritual (byte-identical captures, kept from baseline): hierarchy 3→3, feedback 3→3, task friction 2→2, **craft 5→4 on unchanged image bytes** (sha256-equal in both JSONs). That last delta is direct evidence the reviewer has ±1 run-to-run variance on identical input, so each single-point move should be read through its cited observation, not its magnitude. The ours hierarchy/feedback observations are geometrically true (verified above); the task-friction improvement is grounded in a real, reproduced screen change (byte-identical independent captures).

## Did the baseline's biggest evidenced gap close?

**Yes — the filed P2 "the strongest confirmed finding starts below the fold" is closed.** Three independent lines of evidence: (1) my replay geometry — the jellyfin card moved from y=730 to card-top y=184, with the count line (275) and red stamp + release-notes evidence (362) inside the 625px fold, and the first quote panel 94% inside it; (2) my captures are byte-identical to the captures the reviewer scored, so the graded PNGs show exactly that screen; (3) the reviewer's task-friction moved 4→5 citing precisely the closed gap ("count, verbatim quote and notes-omission flag are all learned without scrolling"). The core advantage over the manual ritual is unchanged and now stronger: all three parts of the expected outcome on one card in 4 actions (one in-card scroll) vs the ritual's 8 actions across 3 pages for a still-partial outcome. On action-count framing: the retest trace's 4th step is "read the first results screen" — reaching the *complete* outcome including the recovery step still costs one scroll, exactly as at baseline; what changed is that the count, flag and quote now arrive before any scrolling. I verified no element of the baseline outcome was lost or degraded (all present and reachable: `replay-observations.json` fold text + repin capture).

## Regressions checked and not found

- Instant demo path (no paste, preloaded example): "Checked 5 services — 2 with reports" (matches the ux-contract's frozen arc exactly), jellyfin first at y=185, 79 ms, zero console errors — `evidence/eval/competitor-ux-retest/demo-path.json`, `demo-path-fold.png`.
- Probe on the revised build: PROBE OK, 0 warnings across desktop/laptop/mobile — `evidence/eval/competitor-ux-retest/probe/latest.json`.
- Contract cross-check: `contracts/slice.md` leaves the sort default "left to visual review", so defaulting to risk order breaks no contract check; the stamp-above-quote order matches `design/direction.md`'s signature element.
- No behavioral regression in the product; the two score drops cite the pre-existing residual (re-pin below fold), not anything the fix broke.

## Retest mechanics (all verified, not redone)

- `evidence/ux-benchmark/retest-manifest.json`: task, viewport, `builder_model` and all three competitor entries byte-identical to the baseline manifest; only the ours entry updated (trace `ours-after.md`, screens `ours-first-after.png` / `ours-outcome-after.png`, both 1366x625 scale 1, verified).
- Scorer rerun with the same deterministic default reviewer (no `--model` flag): `python3 scripts/benchmark_ux.py review evidence/ux-benchmark/retest-manifest.json --out evidence/ux-benchmark/retest.json` → `compared`, model `vultr/mimo-v2.6-flash`.
- Structural check: `check_retest(load(baseline.json), load(retest.json))` → **check_retest OK** (same task/viewport/reviewer, both rounds compared, same products and access kinds, competitor captures sha256-identical, ours scorecard complete).

## Not tested in this run

- The optional read-only-token live-enrichment path (out of scope, as at baseline).
- Mobile 390px task execution (one relevant viewport per the variant; probe covers mobile measurements — no failures).
- Turning "Sort by risk" off and back on (the toggle is verified default-on and effective in the DOM; toggling interaction itself was not exercised).
- The `benchmark_ux.py remember` history write — the variant assigns the reusable-lesson step to the builder; suggested entry: change "results now default to risk order (flagged breaks first) and the red stamp moved above the quotes", lesson "put the highest-risk payoff in the first screen at the benchmark viewport (1366x625); the vision reviewer then shifts its remaining dock to whatever payoff is still below the fold, so each fix round should surface the next one with an in-fold affordance rather than moving it".
