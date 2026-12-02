# Visual Refinement Brief

- **Model:** `vultr/mimo-v2.6-pro`
- **Model grade:** `passable` (model pass=`False`, effective pass=`False`)
- **Summary:** The input state is calm and on-token, but it ships with half-cut code rows and a native resize grip in the compose box, a warm red-tinted secondary pill that spends the one signal colour on a button, and a muted lede that flattens the type hierarchy.

## Defects & CSS/Layout Fixes (Top 6)

1. **[HIGH | both] Example secondary pill**
   - Observed: The outlined "Example" pill at the top-right of the compose field renders with a warm red/pink tinted border and label, so a secondary utility action reads as the loudest thing on the screen and spends the single red signal colour on a button — exactly what the direction forbids (error/signal "never a button, never a background wash").
   - Fix: .field-action { background: transparent; border: 1px solid var(--border-strong); color: var(--text-primary); border-radius: var(--radius-pill); padding: var(--space-2) var(--space-4); font-size: 12px; font-weight: 500; }
.field-action:hover { border-color: var(--accent-primary); }
/* remove any border-color/background using var(--status-danger) or var(--status-danger-tint) on this control */
2. **[HIGH | both] Compose box — clipped row**
   - Observed: The last visible code line in the compose textarea ("image: redis:7.2") is sliced through the middle of the glyphs at the box's bottom edge in both screenshots, so the field reads as a broken/clipped row rather than content continuing below the fold.
   - Fix: .compose-box { line-height: 24px; /* snap height to whole lines */ min-height: 240px; padding-block-end: var(--space-4); scroll-padding-block-end: var(--space-4); overflow-y: auto; }
@media (max-width: 640px) { .compose-box { min-height: 216px; } }
3. **[MEDIUM | both] Compose box — UA chrome**
   - Observed: A browser-default textarea resize grip is visible in the bottom-right corner of the compose box, overlapping the half-cut code line and clashing with the otherwise flat, hairline-ruled field.
   - Fix: .compose-box { resize: none; }
.compose-box::-webkit-resizer { display: none; }
4. **[MEDIUM | both] Lede sentence / type hierarchy**
   - Observed: The single supporting sentence ("Paste a docker compose file and see what users reported…") is set in --text-muted at 17px, so the primary value sentence sits at caption weight/colour while a 12px bold label below it is darker — the hierarchy between 52px headline, lede and caption collapses into two greys.
   - Fix: .lede { color: var(--text-primary); font-size: 17px; line-height: 1.5; max-width: 56ch; }
.field-label { font-size: 12px; letter-spacing: 0.04em; text-transform: uppercase; color: var(--text-muted); }
5. **[MEDIUM | both] Headline leading**
   - Observed: Display leading is under 1.0 on desktop (two 52px lines ~50px apart, 0.96) and exactly 1.0 on mobile (32px/32px), so the descenders of "broke" and the ascenders of "people" nearly touch and the block reads cramped against an otherwise airy card.
   - Fix: .hero-title { font-family: var(--font-display); font-weight: 700; font-size: 52px; line-height: 1.05; letter-spacing: -0.02em; }
@media (max-width: 640px) { .hero-title { font-size: 32px; line-height: 1.12; } }
6. **[MEDIUM | desktop] Helper caption measure**
   - Observed: The helper caption under the compose box wraps at roughly 530px inside a 780px content measure, leaving a ~250px void to its right and orphaning "2026-12-02." onto a line of its own — a ragged, cramped block in an otherwise wide, calm card.
   - Fix: .helper { max-width: 72ch; color: var(--text-muted); font-size: 14px; line-height: 1.5; text-wrap: pretty; }
.helper .fetched { font-family: var(--font-data); font-size: 13px; white-space: nowrap; }
