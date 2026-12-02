# Visual Refinement Brief

- **Model:** `vultr/mimo-v2.6-pro`
- **Model grade:** `passable` (model pass=`False`, effective pass=`False`)
- **Summary:** The input state is close to the calm swiss-signal direction, but the card never earns its white surface, the mono evidence input clips its own version tags on mobile, and small typographic slips (greyed prose, orphaned date wrap, half-sliced line) keep it below shippable.

## Defects & CSS/Layout Fixes (Top 6)

1. **[HIGH | both] Input card surface**
   - Observed: The compose card is rendered in the same warm cream as the page ground (barely lighter, only a faint shadow separates it) instead of the #FFFFFF card surface, so the 'work surface' never reads as a distinct layer and the card edges dissolve into the paper.
   - Fix: .card { background: var(--bg-surface); border: 1px solid var(--border-subtle); border-radius: var(--radius-lg); box-shadow: var(--shadow-sm); } /* card only, never full-bleed */
2. **[HIGH | mobile] Compose textarea (mono)**
   - Observed: Mono image lines are clipped horizontally at the right edge — `image: jellyfin/jellyfin:12…` is cut before the tag completes on 390px — so the version number, the one piece of evidence this screen collects, is unreadable and unscrollable-looking.
   - Fix: .compose-input { font-family: var(--font-data); font-weight: 500; font-size: 14px; white-space: pre-wrap; overflow-wrap: anywhere; } @media (max-width: 480px) { .compose-input { font-size: 13px; padding: var(--space-3); } }
3. **[MEDIUM | both] Compose textarea row clipping**
   - Observed: The last visible line (`image: redis:7.2`) is sliced mid-glyph through the letterforms at the textarea's bottom edge, so the field reads as broken rather than scrollable.
   - Fix: .compose-input { height: calc(var(--space-6) * 4); /* 192px = 8 x 24px line grid */ line-height: 24px; padding-block: var(--space-3); box-sizing: border-box; } /* clip now lands between lines, not through glyphs */
4. **[MEDIUM | both] Compose textarea border**
   - Observed: The textarea outline is a mid-grey box border noticeably darker than the locked hairline token, reading as a default UA control and a heavy box on the calm paper.
   - Fix: .compose-input { border: 1px solid var(--border-subtle); background: var(--bg-sunken); border-radius: var(--radius-sm); } .compose-input:focus-visible { outline: none; border-color: var(--border-strong); }
5. **[MEDIUM | both] Lede sentence colour & measure**
   - Observed: The one prose sentence under the headline is set in muted grey (caption colour) and runs ~100+ characters per line across the full 880px card, so the only body copy is both de-emphasised and over-measured.
   - Fix: .lede { color: var(--text-primary); font-size: 17px; line-height: 1.5; max-width: 62ch; } /* reserve var(--text-muted) for the meta caption/timestamps only */
6. **[MEDIUM | both] Meta caption wrap**
   - Observed: The helper caption breaks mid-date ('Example data fetched 2026-12-' / '02'), leaving orphaned digits on their own line on both desktop and mobile.
   - Fix: .meta-caption time, .meta-caption .date { white-space: nowrap; } .meta-caption { max-width: 68ch; overflow-wrap: normal; }
