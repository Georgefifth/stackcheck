# Slice notes — STACKCHECK vertical slice (2026-12-02)

## Five screenshots (the two screens, both viewports, and the signature element)

1. `evidence/slice/captures/desktop.png` — Check screen, 1366x625: one heading, one sentence, the labelled Example compose box and the ink pill "Check this stack" fully inside the fold.
2. `evidence/slice/captures/desktop-result.png` — Report screen, 1366x625: risk-ordered cards, jellyfin first with its "2 users reported" count line and mono quote blocks in the first fold.
3. `evidence/slice/captures/mobile.png` — Check screen, 390x760: one column, full-width pill (48px), no horizontal scroll.
4. `evidence/slice/captures/mobile-result.png` — Report screen, 390x760: stacked rows, wrapping quotes, quiet "Sort by risk" toggle.
5. `evidence/eval/slice-r1/check2-notes-open.png` — the signature element: the red "Not in the release notes" stamp beside the opened 63-word v12.4 release notes evidence, with the quote-checked lines beneath.

## What is real

Everything on the result path is computed from real data: compose parsing and pinned-tag extraction; version matching (a report renders only when its affected version is newer than the pin and within the covered range); the quote-or-drop gate (each quote is a contiguous substring of its stored raw source after whitespace normalization — all 15 rendered quotes were independently verified word-for-word against `evidence/fixtures-raw/` by the slice evaluator); "N users reported" counts per the counting rule in `project/claims.md`; maintainer verdicts (labels, close states, dispute comments) from the raw issue data; the drop counter (real gate rejections only — the seeded fixture run shows 1, the example shows 0); the summary counts (equal to the cards rendered). The fixture store is generated from `evidence/fixtures-raw/*.json` at build time with substring assertions that fail the build on any mismatch.

## What is optional or untested (and labelled on screen)

- Live GitHub enrichment (the footer token control) is a real implementation but untested with a valid token — no credentials exist in the repo. The invalid-token path WAS tested against the real GitHub 401 and behaves correctly. Every cached result is labelled "cached as of 2026-12-02"; nothing pretends to be live.
- The optional LLM classifier (`server/llm.mjs`, OpenAI-compatible structured output) is a real implementation but untested with a real API key; the deterministic classifier handles everything without it. The judged demo needs neither a token nor a key.
- Example data is labelled "Example" on screen. Nothing else is simulated: no fake scores, no decorative numbers, no mock telemetry.

## Three honest weaknesses

1. **The 5th example service sits below the compose box's scroll.** The box shows exactly 9 whole rows (the earlier mid-line clip is fixed) but the example has 11 content lines; showing all 11 would push the primary pill out of the 625px fold, which contract check 1 forbids. The scrollbar is the affordance. (This is the residual of the slice evaluation's P3.)
2. **The re-pin step is one click (or one scroll) away, not in the first fold.** The in-fold "how to recover" link reaches it (verified: link y=251, one click lands the step at y=248), but the step itself sits after the proof by design — the frozen UX arc and design direction both order the recovery after the quotes, so it was deliberately not moved ahead of the evidence.
3. **The live-token relabel ("live, checked <time>") is the one contract clause not verified end-to-end** (contracts/slice.md check 7 is therefore the single unticked box). The code path is implemented and the invalid-token path is verified; a real read-only token at the human review will close it. Related display note: the display/body ratio is 2.7x rather than the direction's 3x, a deliberate fold-safe compromise recorded in evidence/visual-refine/disposition.md.

## What I would change with more time

Surface the release-notes evidence as a one-click preview in the first fold (the stamp's sibling), persist completed reports across reloads (currently only the compose text persists), and test the live path end-to-end with a real read-only token so check 7 can be ticked.
