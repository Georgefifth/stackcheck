# Visual Refinement Brief

- **Model:** `vultr/mimo-v2.6-pro`
- **Model grade:** `passable` (model pass=`False`, effective pass=`False`)
- **Summary:** A calm, well-intentioned input state, but the card sits on a grey sunken tint instead of white paper, the desktop primary pill is stretched like a mobile button, and the compose input wraps and clips mid-token on mobile — not yet a finished commercial surface.

## Defects & CSS/Layout Fixes (Top 6)

1. **[HIGH | both] Input card surface**
   - Observed: The card renders as a grey-sunken tint (reads like --bg-sunken) instead of the white work surface, so it barely separates from the warm canvas and the direction's 'paper card on paper ground' contrast is lost.
   - Fix: .card { background: var(--bg-surface); border: 1px solid var(--border-subtle); border-radius: var(--radius-lg); box-shadow: var(--shadow-lift); } — keep the canvas at var(--bg-canvas) and reserve var(--bg-sunken) for the textarea well only.
2. **[HIGH | mobile] Compose textarea**
   - Observed: Mono compose lines break mid-token at 390px ('image:' on one line, 'jellyfin/jellyfin:12.3' on the next) and the final visible row is sliced in half at the field's bottom edge, so the YAML reads as garbled and clipped rather than as filed evidence.
   - Fix: .compose-input { font-family: var(--font-data); font-size: 13px; line-height: 1.6; white-space: pre; overflow-wrap: normal; overflow-x: auto; padding-bottom: var(--space-3); } plus a scroll cue: mask-image: linear-gradient(to bottom, #000 calc(100% - 20px), transparent);
3. **[MEDIUM | desktop] Primary action pill**
   - Observed: 'Check this stack' is stretched to 100% of the ~780px card width, reading as a stretched mobile control on a 1440 screen instead of a considered ink pill.
   - Fix: .btn-primary { width: fit-content; min-width: 280px; padding: var(--space-4) var(--space-6); border-radius: 999px; background: var(--accent-primary); color: var(--accent-primary-ink); } — align it to the card's left content edge.
4. **[MEDIUM | desktop] Header alignment**
   - Observed: The 'Stackcheck' wordmark sits at x≈200 while the card's left edge is at x≈280, so the header floats off the content grid and leaves an unbalanced band of empty margin above the card.
   - Fix: .shell-header, .shell-main { max-width: 1080px; margin-inline: auto; padding-inline: var(--space-5); } so wordmark and card share one left edge.
5. **[MEDIUM | desktop] Type hierarchy**
   - Observed: Display headline measures roughly 40px against a ~15px body (~2.5x) rather than the locked 52px/17px 3x ratio, so the hero loses its authority at 1440.
   - Fix: h1 { font-family: var(--font-display); font-weight: 700; font-size: clamp(32px, 4vw, 52px); line-height: 1.05; letter-spacing: -0.02em; } and body copy { font-size: 17px; line-height: 1.5; }
6. **[MEDIUM | desktop] Helper text measure**
   - Observed: The helper sentence and footnote run the full ~780px card width at ~110 characters per line, which is well past a readable measure and makes the calm copy feel like fine print.
   - Fix: .field-hint, .card-footnote { max-width: 62ch; font-size: var(--space-3); color: var(--text-muted); } (or a max-width of 560px on the text block)
