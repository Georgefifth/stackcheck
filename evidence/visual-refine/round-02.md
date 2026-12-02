# Visual Refinement Brief

- **Model:** `vultr/mimo-v2.6-pro`
- **Model grade:** `passable` (model pass=`False`, effective pass=`False`)
- **Summary:** The input state is calm and largely on-direction, but mid-line clipped compose content, a truncated pinned tag on mobile and a grey non-token card surface keep it short of a shippable product.

## Defects & CSS/Layout Fixes (Top 6)

1. **[HIGH | both] Compose textarea**
   - Observed: The compose content is sliced mid-line at the bottom edge — 'redis:' and its 'image:' line are cut through the descenders with no visible continuation affordance, so the sample stack reads as truncated data rather than a scrollable field.
   - Fix: Give the textarea room for full lines and internal breathing space: `.compose { min-height: 240px; padding: var(--space-4); line-height: 1.6; overflow-y: auto; border-radius: var(--radius-sm); }` and round the example content to whole visible lines so no line is ever half-cut at rest.
2. **[HIGH | mobile] Compose textarea (mono line overflow)**
   - Observed: The mono line 'image: jellyfin/jellyfin:12' runs to the textarea's right edge with zero right padding and is truncated mid-tag — the pinned version, the exact evidence this tool exists for, is unreadable on 390px.
   - Fix: `textarea { font-family: var(--font-data); white-space: pre; overflow-x: auto; padding-inline: var(--space-4); }` plus `overscroll-behavior-inline: contain;` so long image references scroll horizontally instead of being amputated at the padding box.
3. **[MEDIUM | both] Card surface**
   - Observed: The input card renders as a flat grey-olive fill (#EFEDE6-ish) rather than the locked #FFFFFF card on warm paper; the canvas itself also reads greyer and muddier than --bg-canvas #F7F5F0, so the whole screen looks slightly dirty instead of paper-on-paper.
   - Fix: `body { background: var(--bg-canvas); } .input-card { background: var(--bg-surface); }` — bind both explicitly and remove any inherited `--bg-sunken` fill from the card.
4. **[MEDIUM | both] Hero type hierarchy**
   - Observed: The descriptive sentence under the headline is rendered in muted grey and recedes almost to caption level, leaving only one heavy headline against a wall of grey — body prose should sit at ink 400 so the display/body/small three-step hierarchy is legible.
   - Fix: .hero-sub { color: var(--text-primary); font-size: 17px; line-height: 1.5; font-weight: 400; } — reserve `var(--text-muted)` for the caption line and timestamps only.
5. **[MEDIUM | desktop] Page rhythm / empty margins**
   - Observed: ~150px of dead space between the 'Stackcheck' masthead and the card top inside an already narrow 880px column, so the single-card screen floats mid-canvas with unbalanced air instead of reading as one deliberate centred composition.
   - Fix: Tighten to the 4px scale: `.shell { min-height: 100dvh; display: grid; align-content: center; padding-block: var(--space-6); gap: var(--space-6); max-width: 1080px; margin-inline: auto; }` and remove the extra top margin currently pushing the card down.
6. **[MEDIUM | both] Helper caption + framing borders**
   - Observed: The meta paragraph under the field is a 3–4 line muted blob that breaks '2026-12-02' mid-token across lines, and it sits inside double framing — a full 1px box around the textarea plus a 1px card border and shadow — where hairlines and spacing would read cleaner.
   - Fix: Caption: wrap the date in `font-family: var(--font-data); white-space: nowrap;` and set `.hint { max-width: 56ch; color: var(--text-muted); font-size: 14px; }`. Framing: drop the card border (`border: none; box-shadow: var(--shadow-lift);`) and soften the textarea edge to `border: 1px solid var(--border-subtle);`.
