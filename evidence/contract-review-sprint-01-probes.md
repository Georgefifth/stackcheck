# Contract review sprint-01 — round 1 probe record

Reviewer: evaluator (contract review), 2026-12-02. The product was NOT opened in a browser (pre-build contract review; the app exists from stage 3 but this review only reads documents, committed evidence and the already-shipped code the contract names). All writes confined to `evaluation/` and `evidence/`.

## P1 — slice digest recomputed

Command: `python3 scripts/gate.py slice-review-digest` (run from repo root, this session).

Output: `afc59bb6449a70e02606f79edef6224b172a130c748723af052b565ba3cd4c2a`

Matches the recorded value in `evaluation/contract-review-slice.md` (line 6) and STATE.md's stage-2/stage-3 log lines. `contracts/sprint-01.md` is not among the digest inputs (brief, spec, direction, ux-contract, `contracts/slice.md`), so editing sprint-01.md to apply this round's rewrites cannot move the slice digest.

## P2 — sprint-01's named mock surface vs the shipped live path

Read `app/server/live.mjs` (the file the sprint-01 scope names for `GITHUB_API_BASE` support; it exists). The live path's entire outbound surface:

- line 52: `GET ${API}/rate_limit` — the token gate; 401/403 → `TokenError("GitHub did not accept that token. Showing saved results instead.")` (line 54)
- line 32: `GET ${API}/repos/${card.repo}/issues/${number}` — issue body/title for the quote match
- line 38: `GET ${API}/repos/${card.repo}/issues/${number}/comments` — supporting-quote match
- line 8: `const API = "https://api.github.com"` — the constant the scope's `GITHUB_API_BASE` support will replace (default preserved)

No search, releases or other endpoints are called by `enrichLive`. Sprint-01 check 7's parenthetical names exactly these three endpoints (`/rate_limit`, `/repos/:owner/:repo/issues/:number`, `.../comments`) — the named mock surface is sufficient and complete for the app's real live path. Nothing the app calls is missing from the check, and nothing the check names is unused.

Cross-checks of exact strings the contract pins against the shipped code:

- check 8's message "GitHub did not accept that token. Showing saved results instead." — byte-identical to live.mjs line 54.
- check 7's label "live, checked <time>" — matches live.mjs line 102 (`live, checked ${…slice(11,16)} UTC`).
- edge 3's drop accounting — matches live.mjs lines 71–72 (`liveDrops += 1`) and 103 (`drop_count: (result.drop_count || 0) + liveDrops`); the on-screen counter label "Claims dropped by the quote check" is the label the slice evaluation already observed rendering (`evaluation/slice-round-1.md`, check 4 evidence).
- edge 3's "the cards that verified stay labelled live" — matches live.mjs setting `live_label` regardless of individual drops (lines 100–102).

## P3 — fixture store covers the mock's byte-identity requirement

`evidence/fixtures-raw/` contains 12 committed files (glob, this session): vaultwarden-search.json, paperless-14747-comments.json, jellyfin-v12.4-release.json, jellyfin-search.json, grafana-search.json, immich-search.json, jellyfin-18584-comments.json, immich-33194-comments.json, paperless-ngx-search.json, gitea-37390-comments.json, immich-v3.4.0-release.json, gitea-37390-issue.json.

Every issue the live path can fetch for the graded stacks has its raw text in at least one captured payload: comments payloads for jellyfin#18584, gitea#37390, immich#33194, paperless#14747; a full issue payload for gitea#37390; and bodies/titles for the remaining issues inside the captured search payloads (grafana#138872's body was verified as a contiguous-substring source by contract-review round 5, probe §P4, running the matcher against `grafana-search.json`). There is no standalone issue-body JSON for jellyfin/immich/grafana/vaultwarden/paperless — the mock must source those bodies from the captured search payloads (which contain them) or capture new real payloads; check 9's wording ("byte-identical to a payload captured in evidence/fixtures-raw/") is judgeable either way, and if a needed payload were absent the check would fail honestly and force a real capture. The "Not in this contract" clause excludes "new services in the fixture store", not new captures for existing services.

## P4 — README state and what check 10 must create

Repo-wide glob for `README*`: no repo-root `README.md` and no `app/README.md` exist (only `taste/`, `kiro/`, `candidates/` copies). Both check-10 artifacts are net-new, consistent with the slice evaluation's note ("A repo-root README.md does not exist yet"). `project/rubric.md` line 47 requires a working README in the public repo and line 66 names "fabricating demo results or metrics" a disqualifier — check 10's exact real-vs-optional wording plus check 11's claims row are the contract-level guard for both. LICENSE (config `required_paths`) is also absent but is deliberately stage-7 scope ("Not in this contract: deployment, the public repo and Devpost") — a residual to carry, not a sprint-01 defect.

## P5 — open bugs this sprint targets

`evaluation/bugs.md` currently has 3 unchecked items, all filed by the slice evaluation round 1:

1. P2 token-form feedback precedence (builder self-fixed, awaiting evaluator re-test — repro: invalid token, then empty resubmit must show "Add a read-only token first.")
2. P3 the preloaded Example is taller than the box (partly fixed; postgres block still below the box's scroll)
3. P3 refresh discards the pasted compose (builder self-fixed, awaiting evaluator re-test — repro includes "start or complete a check, press F5")

Mapping: sprint-01 check 5's "entire 5-service Example without scrolling (no clipped service line)" at 1366x625 is the demand that forces bug 2's full fix; checks 1–3 pin the completed-check half of bug 3; checks 7/8/edge-1 re-walk the token flow but no sprint-01 check re-pins bug 1's empty-resubmit repro — the bugs.md item stays open with its own repro and must be re-tested in the sprint-01 evaluation session (noted in the review, not demanded as a new check).

## P6 — check 5's fold demand is jointly satisfiable (against the builder's own infeasibility note)

Bug 2's fix note in bugs.md claims "11 content lines cannot fit inside the 625px fold without pushing out the primary pill". Arithmetic for the landing state at 1366x625 under the direction's own sizes: heading ~130px (52px, 2 lines), sentence ~26px, label row ~24px, box at 11 whole rows ≈ 298px (2px borders + 16px padding ×2 + 11 × 24px), pill 48px, gaps/padding ~120px → ≈ 646px, over budget by ~20px. Recoverable inside the direction's rules: the 52px display heading is the direction's stated size but the direction sets no minimum line count — a one-line clamp at 44px, or the label row folded inline with the badge, or box line-height 24→22px, each frees 20–70px. So check 5's pair (whole example visible AND pill bottom ≤ 625) is satisfiable with the compaction this "design craft lift" sprint exists to do; it is not a self-contradictory demand, but it does require layout work beyond growing the textarea.
