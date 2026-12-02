# Approved visual expectations (shared, from the frozen design direction)

Neutral acceptance expectations for the visual specialist. Derived from design/direction.md + design/ux-contract.md. No lane or model identifiers.

## First state (Check screen)

- Desktop 1366x625: attention lands on ONE plain heading and ONE sentence; below them a single centered input card — the compose box preloaded with the labelled example — and one dominant ink pill "Check this stack". The pill must be visible WITHOUT scrolling. Secondary affordances (token control, footer notes) must read as quiet text, not competing buttons. Warm paper ground (#F7F5F0), white card, hairline borders; calm whitespace; no decorative imagery.
- Mobile 390x760: same order stacked in one column; compose box and pill full width; pill >= 44px tall; nothing clipped; no horizontal scroll.

## Result state (Report screen)

- Desktop 1366x625: summary line first ("Checked N services — M with reports", counts matching the cards), then hairline finding rows (not boxed cards). Cards with findings are EXPANDED by default: the quotes (mono, with the green "quote checked against the issue body, word for word" line and links), the red "Not in the release notes" flag beside evidence of what the notes DO say, the maintainer verdict line on EVERY card, weak-signal chips ("reported once, not confirmed"), and the re-pin step are visible WITHOUT interaction. The red signal (#B32A18) is the only loud colour and appears only on the omission flag / breakage chips. Quote blocks are mono; service names and versions are clear; "Sort by risk" sits in the results header as a small toggle; footer carries "cached as of 2026-12-02" + token control + drop counter + the quote rule.
- Mobile 390x760: one column, stacked rows, quotes wrap full width, links their own rows; no horizontal scroll; body >= 16px.

## What must NOT appear (slop checks)

Dark neon dashboard, purple/indigo gradients, glassmorphism, KPI tile grids or donut scores, ALL-CAPS label walls, emoji icons, monospace-everywhere, chat bubbles / prompt boxes inside the product, model-drawn illustrations, decorative numbers. Any of these visible in a screenshot is a defect against direction.md.

## Hierarchy test

Squint test: at both viewports the primary action (first state) and the summary line + the red omission flag (result state) must remain the strongest elements. Side-by-side against taste/mine/chatgpt-web.png and taste/mine/kiro-site.png at the same viewports, the build must look at least as finished: consistent type scale (Schibsted Grotesk display/body, Geist Mono data), one radius scale, one soft shadow on the input card only.
