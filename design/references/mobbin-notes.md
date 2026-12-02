# Mobbin reference notes — locked primary skeleton

Selection: `design/references/mobbin-selection.md` (consensus, `vultr/mimo-v2.6-pro` + `vultr/qwen3.8-flash-next`, tiebreaker unused). Primary: `mobbin-primary.png` = Lovable's security-scan screen (cand-2). Single borrowed detail: `mobbin-secondary.png` = Searchable's issues screen (cand-3). Third-party captures stay in this gitignored folder; never committed or shown publicly.

## Anatomy of the locked primary (measurable observations)

- Viewport and grid: 1920x1325 capture. Warm cream page canvas with one white work-surface card centered in the content column (~1100px max). Two regions only: a scan header and a findings list. No multi-column dashboard grid.
- Scan header: title "Security Scan" (~30px, 600) with a status pill ("Up-to-date") inline, one muted meta line ("Last scan: less than a minute ago"), and right-aligned actions — one outlined secondary pill ("Add context") and one filled primary pill ("Update #main"). Primary action sits at the header's right edge, visibly dominant by fill weight not size.
- Findings section: section title "Detected Issues" + a severity count chip ("1 Warning", amber tint pill) + a lightweight filter ("All") + one muted sentence saying what the list means. Then rows separated by hairlines — rows are not boxed cards.
- Finding row (collapsed): chevron affordance, severity word ("Warning" in amber), finding title in sentence case. One line tall (~56px), full row clickable to expand.
- Finding row (expanded): finding title (their mock uses a mono code-ish name) + a small tool-tag pill ("LLM Database Check") + a quiet outlined "Ignore Issue" button top-right; the evidence paragraph in a nested tinted block, full width; an inline prompt input; a footer row with a muted context note on the left and the action button on the right ("Try to Fix All (Preview)"), disabled with an explanatory note when preconditions are missing ("Requires a current scan — update scan first").
- Type hierarchy: clean grotesk throughout. Display ~30/600, body 15-16/400 at 1.5, meta 13/400 muted, chips 12/600. Weight and colour do the hierarchy work; there is no second decorative face.
- Control affordances: severity chips as tinted pills (colour + word, never colour alone); secondary actions are outlined pills; destructive/ignore actions stay quiet and uncoloured until used; disabled actions keep their label and explain why.
- States present in the reference: up-to-date (success) with timestamp, expanded-evidence state, and a disabled-with-reason action state.

## Single borrowed detail (from Searchable, `mobbin-secondary.png`)

The severity column header's sort toggle (↑↓ affordance) that re-orders the finding rows by risk. Adapted here: a "Sort by risk" toggle in the results header that puts "not in the release notes" services at the top of the stack list.

## What we deliberately do NOT take

- The left chat sidebar and the "Ask Lovable to analyze or fix this finding" prompt box — an LLM chat inside the product is the generic-wrapper shape the rubric names as a negative; our evidence blocks are rendered output, not conversation.
- Star-rating summaries and category scores — unasked metric chrome.
- Lovable's blue primary accent — replaced by the ink pill and one red signal colour per the direction.

## How this shapes STACKCHECK (alignment record)

- Input state: the human taste bar (chatgpt-web.png) supplies the centered hero input; the primary pill "Check this stack" borrows the reference's filled-pill weight and header placement.
- Result state: the locked skeleton's summary header becomes "Checked N services" + report counts + the borrowed sort toggle; one hairline finding row per service; expanded row = verbatim quote blocks (mono), maintainer verdict line, re-pin step, footer with "cached as of" note and links.
- Severity chips, quiet outlined secondaries, disabled-with-reason states and the tinted evidence block come straight from the reference. `design/tokens.css`, `design/direction.md` and `design/ux-contract.md` are compiled from exactly these decisions.
