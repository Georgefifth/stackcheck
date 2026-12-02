# Design direction: STACKCHECK

Chosen with `python3 scripts/pick_direction.py`, then adapted. Record the base id: swiss-signal.

## Direction

Swiss Signal meets evidence room: calm, rational, warm-paper. Three adjectives: calm, forensic, plain. A first-time user should feel, in the first 3 seconds: "this is a quiet tool that will show me proof, not opinions." The page stays paper-calm; exactly one red signal marks what actually broke.

## Palette

Real colours, each with a job. Say where each is used and where it must not be.

- Surface (paper): `#F7F5F0` — the warm page ground everything sits on; never used for cards.
- Card: `#FFFFFF` — the input card and the work surface holding findings; never full-bleed.
- Text (ink): `#1C1A15` — all primary text; never a large-area fill.
- Text muted: `#6D695D` — meta lines, timestamps, captions; never for finding text.
- Accent (primary action only): `#191713` — the ink pill "Check this stack" and primary buttons only; never decorative, never borders.
- Accent text: `#FAF8F3` — labels on the ink pill; never on paper.
- Secondary / rule: `#E4E0D6` — hairlines between findings and input borders; never for text.
- Highlight / success: `#1D6A4C` — the "quote checked against the issue body, word for word" line only; never buttons.
- Warning: `#8A5A08` — maintainer-disputed and weak-signal chips only; never the primary action.
- Error / signal: `#B32A18` — the "Not in the release notes" stamp and breakage chips only; this is the one colour that may raise its voice. Never a button, never a background wash.

## Fonts

Two typefaces. Each has one job.

- Display: `Schibsted Grotesk` (600/700, tight tracking) — headlines and card titles. A working grotesk with Scandinavian warmth, chosen over a decorative display face because this user trusts plain words.
- Text: `Schibsted Grotesk` (400/500) — everything read as prose.
- Data (versions, counts, verbatim quotes): `Geist Mono` (500) — the evidence voice. Quotes from issue bodies render in mono so they read as record, not as our words.

Size scale: display 52px desktop / 32px mobile, section 24px, body 17px, small 14px, labels 12px — never below 12px. Line height 1.5 for text. Headline is ~3x the body with weight 700 against 400.

## Layout archetype

Evidence workbench: one centered column (max-width 1080px) on warm paper. The input state is a single centered card — the whole screen is one heading, one sentence, one compose box and one pill. The result state keeps the column and adds a summary line ("Checked 5 services — 2 with reports"), then stacks one finding row per service separated by hairlines: collapsed row = service name, pinned tag in mono, chip, report count; expanded row = verbatim quote blocks, maintainer verdicts, the re-pin step, and a footer with the cached-as-of note and links. Cards with findings render expanded by default — quotes, flags and re-pin steps are visible without any interaction (collapsing is optional); rows without findings stay collapsed. A "Sort by risk" toggle sits in the results header. The primary action lives on the input card; every secondary action is an outlined quiet pill.

## Signature element

The evidence stamp and its quote block: a red letterpress-style "Not in the release notes" flag above the affected service's finding, paired with a mono verbatim quote block under a hairline, each carrying a green line reading "quote checked against the issue body, word for word" and the issue link — a card that looks like filed evidence rather than a generated summary.

## Why this fits the user

A homelabber arrives here nervous, usually at night, with one question: what will break if I bump these tags. They read on a laptop in a dim room or a phone in the rack room, one-handed. Calm paper with a single red signal matches the exact emotional job — quiet until the evidence says otherwise. Big plain sentences and 17px body suit tired eyes; the mono quotes and links give the skeptical self-hoster something to verify in two clicks, which is the whole trust argument of this product.

## What this is not

- Not the dark neon dev-tool dashboard: near-black panels, cyan glow and monospace-everything read as a toy to this user, and it is the default AI look.
- Not a grid of equal KPI tiles with donut scores: we never compute decorative numbers; the count of real reports is the only number, and it always links to its sources.
- Not a chat box over an LLM: the product renders filed evidence; it never converses, and the model is a classifier behind the scenes, never the author of a card.

## References

Real products studied (captures in design/references/):

- `design/references/mobbin-primary.png` (Lovable security-scan screen, locked via `mobbin-selection.md`) — borrowed: the scan header with status pill and right-aligned primary action, hairline finding rows that expand to a tinted evidence block with quiet secondary actions and disabled-with-reason states.
- `design/references/mobbin-secondary.png` (Searchable issues screen) — borrowed exactly one detail: the severity sort toggle (↑↓) in the results header that re-orders rows by risk.
- `taste/mine/chatgpt-web.png` (chatgpt.com, the human's quality bar) — borrowed: one centered input as the whole product, black pill and outlined pill buttons, huge calm whitespace, a single plain heading, soft shadow on the input only.
- `taste/mine/kiro-site.png` (kiro.dev) — borrowed: real product content shown at high fidelity inside a large rounded tinted panel, one accent colour on primary actions, clear type hierarchy.

Side-by-side comparison against `taste/mine/` happens at 1366x625 and 390x760 during slice review (evidence/probe captures); if the first screen looks less finished than these references, `design` is capped at 3.
