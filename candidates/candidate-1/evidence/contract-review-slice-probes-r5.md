# Contract review round 5 — probe record (slice, STACKCHECK)

Reviewer: evaluator subagent, vultr/glm-5.3, 2026-12-02. Mandate: re-confirm round 4's PASS after the builder applied its three non-blocking recommendations (M10 check, check-4 fixture path, claims.md definitions mirror), re-run the slice-review digest, spot-check for regressions, and independently re-run the seeded corrupted-quote matching test. The product was not opened or built (pre-build, no `app/` exists). Nothing outside `evaluation/` and `evidence/` was edited.

## P1. Slice review digest recomputed — MATCHES

Command: `python3 scripts/gate.py slice-review-digest`

```
afc59bb6449a70e02606f79edef6224b172a130c748723af052b565ba3cd4c2a
```

Equals the digest recorded in the dispatch. It moved from round 4's `73fccff9…` exactly as expected, because the builder's commit `eca2e98` edited `contracts/slice.md` (a digest input) to add the M10 check and name check 4's fixture. Digest inputs per `scripts/gate.py` (`SLICE_REVIEW_INPUTS`): `project/brief.md`, `project/spec.md`, `design/direction.md`, `design/ux-contract.md`, `contracts/slice.md` — none of these was edited by this review, and the working tree was clean at review start (`git status --short` empty). Re-running the digest after this review's writes is safe: this review wrote only to `evaluation/` and `evidence/`, which are not digest inputs.

## P2. Scope of the builder's only commit since round 4

`git show --stat eca2e98` — touched exactly: `STATE.md` (1 log line), `contracts/slice.md` (check 4 reworded + M10 added), `evaluation/bugs.md` (#6/#9 ticks), `evaluation/contract-review-slice.md` (round-4 report), `evidence/contract-review-r4-raw/paperless-14747-issue.json` (committed round-4 403 body), `evidence/gate-selftest/seeded-corrupted-stack.yml` (new, 22 lines, 1813 bytes), `project/claims.md` (+1 definitions line). No other file changed; `project/spec.md`, `design/ux-contract.md`, `design/direction.md`, `evidence/representative-stack.yml`, `evidence/example-stack.yml`, `evidence/recall-check.md` are byte-identical to what round 4 reviewed (empty diff `a5e6e5e..eca2e98` for those paths).

## P3. M10 (new check) — presence, placement, testability

`contracts/slice.md` line 18, placed directly after the rejection/dispute check (line 17) and before the cached/live check. Text verified verbatim against the dispatch's quoted check.

Testability analysis (no app needed to grade the check itself):

- Given/When/Then form; the instance set is concrete and non-vacuous: the representative stack names exactly 4 cards with confirmed findings (`evidence/representative-stack.yml` `expected_summary.cards_with_confirmed_findings_names: grafana, jellyfin, immich-server, vaultwarden`) and the example stack adds jellyfin again — 5 ordinary confirmed-finding card instances across the two committed inputs, each of which is forced to render by edge 3 / checks 1-3.
- Two exhaustive Then branches: (a) maintainer conclusion with linked quote or close state when a verdict exists; (b) the exact words "no maintainer verdict yet" when none exists. A card that omits maintainer verdicts entirely satisfies neither branch, so omission fails. A card cannot take branch (b) dishonestly when a verdict exists: "when none exists" conditions the fallback, and the evaluator can check existence against the linked source (committed raw fixtures, optionally live GitHub).
- Clear pass/fail per card: render the card, read the verdict line, compare its content against the linked source's maintainer state.
- Coverage: spec story 2's acceptance ("every card shows maintainer verdicts (comments, labels, close reason)") is now pinned by M10 for ordinary cards and by check 5 for rejection/dispute cards — the one unpinned spec acceptance round 4 named is closed.
- Observation (not a defect): the check's closing purpose phrase "every card without exception" reads broader than its Given (cards carrying a confirmed finding); the Given governs, and no-report cards are separately pinned by edges 2 and 7, so no rewrite is demanded.

## P4. Check 4's named fixture — existence and independent matching-test re-run

Fixture `evidence/gate-selftest/seeded-corrupted-stack.yml` exists (committed in `eca2e98`). Contents verified: `compose` block (grafana/grafana:13.1.4 only), `report` with `source` (https://github.com/grafana/grafana/issues/138872), `real_quote`, `corrupted_quote`, `affected_version: 13.3.1`, and `expected` with the three outcomes (gate_self_test / app_render / drop_counter). The corruption is exactly as the file documents: middle clause altered ("returns HTTP 500" -> "returns HTTP 404") plus the error text ("Failed to get settings" -> "Failed to load config"); prefix identical up to the altered clause; the corrupted fragment "returns HTTP 404" does not occur in the stored #138872 body.

Independent re-run of the matching rule (contiguous substring after collapsing whitespace runs, per `project/claims.md`) against the stored raw body in `evidence/fixtures-raw/grafana-search.json`, issue #138872:

```
REAL  quote is contiguous substring of stored raw body after ws-collapse: True  (occurrence index 19)
CORRUPT quote is contiguous substring of stored raw body after ws-collapse: False
corrupted quote appears anywhere in the whole grafana-search.json raw text: False
representative-stack.yml grafana quote == fixture real_quote: True
```

The representative manifest's grafana quote and the fixture's `real_quote` are the identical string, and `affected_version` 13.3.1 sits inside the representative manifest's pinned-to-covered range for grafana (13.1.4 -> 13.3.1), so the fixture's expected app render (real report renders, corrupted claim never) is coherent with the representative case. The `compose` block parses as valid YAML (services: grafana) — the app can parse the paste.

Live confirmation attempt this round: `curl https://api.github.com/repos/grafana/grafana/issues/138872` returned HTTP 403 (shared-IP unauthenticated rate limit still exhausted, same condition rounds 3-4 recorded); body committed at `evidence/contract-review-r5-raw/grafana-138872-issue.json`. All round-5 verifications therefore rest on committed primary evidence; no live claim is made.

## P5. NEW FINDING — the fixture is not loadable as a whole YAML document

Repro (both major YAML libraries reserve the backtick and cannot start a plain scalar with it):

```
python3 -c "import yaml; yaml.safe_load(open('evidence/gate-selftest/seeded-corrupted-stack.yml'))"
-> yaml.scanner.ScannerError: found character '`' that cannot start any token
   in "evidence/gate-selftest/seeded-corrupted-stack.yml", line 5, column 26
```

Cause: the two prose paragraphs (lines 3 and 5) are uncommented; YAML reads line 5's "The corruption is exact" as a mapping key and then fails on the backtick that starts the value. The file's own header says "The test command `npm run test -- --run gate` loads it" — with a stock parser, that load throws today. The two stack manifests share this prose-preamble shape (`representative-stack.yml` fails with "mapping values are not allowed here", line 6 col 27; `example-stack.yml` fails at line 3 col 79), but those are pasted as text by humans and were passed as documents in rounds 1-4; the gate fixture is the one file a test command must read.

Fix verified by this review: prefixing lines 3 and 5 with `# ` makes the whole file parse cleanly, with all four keys intact (`compose`, `service`, `report` with all four sub-keys, `expected` with all three sub-keys). Two-line change, no content lost. Filed as P2 in `evaluation/bugs.md` (build-stage trap inside a contract check's named input; non-blocking for this review's verdict).

Secondary observation on the same file (not filed): `expected.drop_counter: increments by exactly 1 for this check run` does not say which run it means — the gate self-test run (which demonstrably drops exactly one corrupted claim; coherent) or the app paste check (where the real number depends on whether the app's fixture store also seeds the corrupted claim — the contract deliberately pins only "the real number ... computed from actual gate decisions"). The contract's graded semantics are unambiguous; the build stage should state which run the fixture's line describes.

## P6. claims.md definitions mirror vs contracts/slice.md Scope

`project/claims.md` line 22 mirrors all four concepts with identical boundaries: version-matched ("newer than the pinned tag and within the pinned-to-newest-covered range"), finding (quote passes the matching rule AND maintainers have not rejected or closed it as not planned), disputed finding (maintainers disagree with the reporters), weak signal (maintainer-rejected or closed-not-planned, and any deliberately included out-of-range fixture, "renders only as a weak signal, always excluded from confirmed-break counts" — the exclusion clause is verbatim). The mirror's stated purpose (on-screen summary counts cannot drift) is met.

Three Scope parentheticals are not carried into the mirror — "(never repo-wide)", "(both sides shown)", "(verdict line + 'weak signal' chip)" — each is a presentation requirement pinned elsewhere in the contract (check 3's range clause and edge 4; check 5's gitea clause; check 5's chip clause), and none affects count semantics. No drift is possible; noted, not filed.

## P7. Regression sweeps — all clean

- `git diff a5e6e5e..eca2e98 -- contracts/slice.md`: only the two intended changes; checks 1, 2, 3, 5 and the cached/live check are byte-identical, and the Edge cases section is untouched (11 edge cases unchanged).
- Figure chain (R3-1) intact: `evidence/recall-check.md` verdict line and Total row read 24/50 initial (48%) − 3 maintainer-rejected = 21 survived (42%), columns sum to Total 21 | 29 with "the arithmetic is 24 − 3 = 21" on the face of the row; `project/claims.md` ledger row and `project/spec.md` Current workflow both carry 24/3/21; `STATE.md` line 26 carries the round-3 correcting log line above the deliberately-superseded stage-1 historical line (line 28).
- Stale-figure grep across `evidence/recall-check.md`, `project/claims.md`, `project/ideas.md`, `project/memory.md`, `project/spec.md`, `STATE.md`, `contracts/slice.md`, `design/ux-contract.md`, `design/direction.md` for "23/50", "20 of 50", "20/50", "20 surviving", "20 survived", "23 of 50", "23 initial", "20 initial", "23 surviving": the only hit is the STATE.md stage-1 historical log line that round 3 mandated stay as superseded history.
- Quote-verification string: "quote checked against the issue body, word for word" appears in the same locations as at round 4 — 6 occurrences across the five graded files (`contracts/slice.md` check 2, `project/claims.md` matching rule, `design/direction.md` ×2, `design/ux-contract.md` glossary, `evidence/recall-check.md`) plus 1 in `project/memory.md`'s round-2 lesson line (history). The builder's commit did not touch the string anywhere (`git diff a5e6e5e..eca2e98 | grep` shows only the round-4 report's own quotations). No drifted variant survives ("quote verified against", "quote checked against the issue, word": zero hits).
- `evaluation/bugs.md`: all nine items ticked (#5/#7/#8 with round-3 confirmations, #6/#9 with round-4 confirmations); none re-opened. This round adds one new unchecked P2 (P5 above).
- `evidence/representative-stack.yml` and `evidence/example-stack.yml` untouched; the summary-key naming note from round 4 (example uses `cards_with_findings` + prose summary text, representative uses `cards_with_confirmed_findings`) remains as it was — carried, non-blocking, a build-stage note.
- STATE.md Handoff still describes round 4 as running — benign stale dispatch bookkeeping for the builder to refresh when this round lands; not a contract input and not filed.
