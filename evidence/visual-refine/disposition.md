# Visual refinement disposition (3 rounds complete)

Three critique rounds ran per 03-slice (evidence/visual-refine/round-01..03.json, model vultr/mimo-v2.6-pro against design/references/mobbin-primary.png). Round 03's first invocation critiqued stale pre-fix captures due to an operator race (probe and critique launched concurrently) and is preserved as round-03-stale-input.json; the valid round-03 ran on fresh captures. Every defect is dispositioned below with the verification that decided it. No fourth round: the 3-round budget is complete.

## Fixed (with measured evidence)

| Round | Defect | Fix | Verification |
|---|---|---|---|
| 01 | Pill clipped at 1366x625 fold | First-state rhythm retuned (heading 2 lines, compose box row-aligned height, margins on the 4px scale) | Pill bbox fully in fold across rounds: y=490-543 -> 554-606 -> 562-614 -> final 597 bottom of 625 |
| 01 | Mobile mono lines wrapping mid-token | textarea `white-space: pre`, `overflow-x: auto`, mobile mono 14px | Longest line 277px <= 298px content width at 390px |
| 01 (stale-input 03) | Half-sliced row at box bottom | textarea height 218px = 2px borders + 216px = exactly 9 rows of 24px | rowsVisible = 9.00, halfRow = false (both viewports) |
| 01 | Desktop pill stretched full width | `width: fit-content; min-width: 280px` on desktop; full-width kept on mobile (thumb target) | Pill w=280 desktop; w=full mobile |
| 01 | Header off the content grid | `.check-shell .brand` centered to the card's 880px column | Wordmark and card share one column |
| 01/03 | Type hierarchy | Display 46px/1.12 desktop (2-line fold-safe), 32px mobile; body 17px; lede now ink per the direction's "prose = ink" reading | Ratio 2.7x (fold-safe compromise vs direction's 3x — recorded in direction terms as a deliberate deviation) |
| 02/03 | Date breaking mid-token; "Example" stated twice | Date in a nowrap mono span; helper tail reworded to "Saved data fetched 2026-12-02" (the required "Example" label stays on the pill) | Single nowrap date; one example affordance |
| 02 | Keyboard hint noise on touch | `.kbd-hint` hidden under `@media (hover: none)` | Touch layout unchanged otherwise |
| 03 | Helper measure + orphaned date line | `.helper` max-width 72ch + `text-wrap: pretty` | No orphan line in final captures |
| 03 | UA resize grip on the textarea | `resize: none` + `::-webkit-resizer { display: none }` | Computed resize was `vertical` (claim verified real); now none |

## Rejected (with evidence)

| Round | Claim | Why rejected |
|---|---|---|
| 01, 02, 03-stale | "Card surface renders grey/sunken/cream, not #FFFFFF" (3 strikes) | Computed style `rgb(255,255,255)` + pixel scan: card interior #FFFFFF from the card edge (x=285 at 1440: `ffffff`), page #F7F5F0; the grey band the model reads is the box-shadow on the PAGE beside the card (measured #F0EEE9/#F6F4EF). No color-profile chunks in the PNGs (IHDR/IDAT/IEND only), so no color-management shift. Model error. |
| 03 | "Example pill renders warm red/pink; spends the signal colour on a button" | Computed: border `rgb(228,224,214)` = --border-subtle grey, text `rgb(109,105,93)` = --text-muted, background transparent. No red token exists on the control. Same class of colour misread as above. |
| 03-stale | "Mono line clipped at right edge / half-sliced line / mid-date break" | Stale-capture race (see header): all three were the pre-fix symptoms, measured fixed before the valid round confirmed absence. |
| 02, 03 | "Lede should be muted grey" vs "lede should be ink" (model itself reversed between rounds) | Resolved on the direction's own terms: prose = ink (typography section), captions = muted. Lede set to ink; helper/notes stay muted. |
| 02 | "~150px dead space; use grid centering" | The card IS centered (margin auto = the suggested grid behaviour at these heights). Slack at 900px viewport is the taste bar's "huge calm whitespace" (taste/mine/chatgpt-web.png). |
| 03 | "Field label should be uppercase 12px" | Violates pipeline rule 3 (no ALL-CAPS label walls) and ui_lint warns on uppercase style use. Direction: labels in plain words. |
| 03 | "Headline is 52px with 0.96 leading" | Measured 46px/49.68px (1.08, now 1.12). The observation about tightness was fair; the numbers were not. |
| 03 | Double-framing removal (card border + textarea border) | Styling preference reserved for A/B by the stage rules; direction's signature uses hairlines AND the input card's soft shadow (taste bar). Contrast note: the textarea border stays --border-strong for a visible control boundary (3:1 UI-edge goal). |

## Residual honest gaps carried to slice notes

- Display/body ratio is 2.7x, not the direction's 3x, because 52px forces a third heading line that pushes the pill out of the 625 fold. Fold compliance (contract check 1 + approved visual expectations) outranks the ratio; recorded as a deliberate deviation.
- Result-state red flag + first verdict sit below the fold at 1366x625 (expended effort went to the first-state fold contract, which is what the frozen expectations demand "without scrolling"; result-state requirements are "without interaction", which expanded-by-default satisfies).
