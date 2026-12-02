# ours — STACKCHECK (baseline, before fixes)

- URL: http://localhost:5173 (local production build of the slice; UI + /api)
- Access date: 2026-12-02
- Viewport: 1366x625, scale 1
- Session: clean browser context, no prior localStorage
- Captures: `ours-first.png` (landing), `ours-outcome.png` (jellyfin card), `ours-outcome-repin.png` (supplementary: the "Not in the release notes" stamp and re-pin step on the same card)
- Starting input: the committed representative 5-service compose stack (`evidence/representative-stack.yml`), pasted over the preloaded example (193 chars preloaded on landing).

## Exact actions (4 user actions)

1. Open http://localhost:5173. Landing shows the one-sentence pitch "See what actually broke when people upgraded each pinned image", a paste-and-check description, the "Docker compose file" input preloaded with the labelled Example stack, helper text ("The exact version your stack installs comes from each image line. … Saved data fetched 2026-12-02."), and the primary action "Check this stack" fully visible on the first screen.
2. Paste the representative compose stack into the input (replaces the preloaded example; jellyfin/jellyfin:12.3 among 5 pinned services).
3. Click "Check this stack".
4. Scroll ~118px down to the jellyfin card (the results screen starts with "Check another stack", the summary "Checked 5 services — 4 with reports", the not-counted note, the "Sort by risk" toggle and the grafana card; the jellyfin card top sits at y=730, so it is the second scroll stop at this viewport).

## Observed outcome

- Cards rendered **83 ms after the click** (fixture path; 5 cards: grafana, jellyfin, immich-server, vaultwarden = findings, paperless-ngx = weak signals only). Zero console errors, zero failed requests.
- The jellyfin card shows, in order: "confirmed report" chip; **"2 users reported hardware acceleration silently reset"**; the verbatim quote ("After upgrading (docker image pull + container recreate) to Jellyfin 12.4.0, `/config/encoding.xml` was rewritten with `<HardwareAccelerationType>none</HardwareAccelerationType>` …") attributed "@DeathOfBalance · issue #18584 on GitHub" with "quote checked against the issue body, word for word"; the confirming comment **"I can confirm this."** (@warrenvirgilwilson, labelled "issue comment", also quote-checked); the related VA-API→AMF report explicitly marked "Related report, not counted"; the **"Not in the release notes"** stamp ("What the v12.4 release notes say (63 words)"); maintainer verdict "no maintainer verdict yet"; and the re-pin step **"stay on jellyfin/jellyfin:12.3 and back up /config/encoding.xml before upgrading to 12.4"** with a "Copy the re-pin step" button.
- Against the task's expected useful outcome: "2 users reported" count — present; verbatim quotes — present (2 quote blocks + 1 related line); "not in the release notes" flag — present; recovery/re-pin step — present. All on one card.
- Friction noted for this viewport: the card is 936px tall, so the stamp and re-pin step are ~1 further scroll down the same card (supplementary capture `ours-outcome-repin.png`); at the default compose order the jellyfin card is below the first results screen (y=730) — "Sort by risk" is available but not on by default.

## Raw data

`ours-observations.json` (actions with timestamps, card geometry, extracted card text, console/network log).
