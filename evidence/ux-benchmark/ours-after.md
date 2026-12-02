# Retest run — STACKCHECK (revised slice), 2026-12-02

Same task as the baseline (evidence/ux-benchmark/ours-before.md): before upgrading a pinned compose stack, learn what users reported after upgrading jellyfin/jellyfin 12.3 -> 12.4 and how to recover. Same viewport (1366x625). Competitor traces and captures reused unchanged from the baseline (manual-ritual, landmine, palier).

Starting input: the 5-service compose stack with image: jellyfin/jellyfin:12.3 (evidence/representative-stack.yml compose block).

Exact steps (identical to the baseline run): 1) load http://127.0.0.1:5173 fresh; 2) paste the compose block into the compose box; 3) click "Check this stack"; 4) read the first results screen at 1366x625. Action count: 4 (unchanged).

What changed since baseline (fixes for the filed P2 "the strongest confirmed finding starts below the fold"):
1. Results now default to risk order (sort toggle on by default).
2. The risk model matches the sort toggle's promise — "not in the release notes" services first, then confirmed breaks (more reports = riskier), then disputed, weak, silent. Previously disputes outranked confirmed breaks, which would have buried the flagship card.
3. The red "Not in the release notes" stamp and the "what the release notes say" evidence moved above the quote blocks (the direction's signature element puts the flag above the affected finding).

Observed result (measured): the jellyfin card is FIRST in the results (was y=730 below the grafana card in compose order); the first screen now holds the summary "Checked 5 services — 4 with reports", the jellyfin count line "2 users reported hardware acceleration silently reset" (y=275), and the red "Not in the release notes" stamp with the release-notes evidence (y=362) — both inside the 625px fold. Order is now jellyfin, grafana, immich-server, vaultwarden, paperless-ngx.

Outcome for the task: the count, the verbatim-quote link and the notes-omission flag are learned without scrolling; the re-pin step remains one scroll inside the same expanded card (y=967) — the frozen UX arc and design direction both order the re-pin after the quote blocks, so it was not moved ahead of the proof.

Captures: ours-first-after.png (first screen), ours-outcome-after.png (first results fold), ours-outcome-repin-after.png (scrolled to the re-pin step). Baseline captures for ours are preserved (ours-first.png, ours-outcome.png, ours-outcome-repin.png); competitor captures are byte-identical to the baseline.
