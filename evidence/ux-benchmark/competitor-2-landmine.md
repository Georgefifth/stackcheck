# competitor-2 — landmine (landmine.tech) — access blocked for this task

- URL: https://landmine.tech/
- Access date: 2026-12-02
- Viewport: 1366x625, scale 1
- Session: clean browser context
- Captures kept for the record (not sent to the scorer): `landmine-first.png` (landing page), `landmine-outcome.png` (the visible failure state)

## The attempt (3 actions)

1. Open https://landmine.tech/. The landing page pitches "landmine reads your lockfile, finds the open GitHub issues filed against the versions you pin, and puts them where your coding agent reads them" — a product for coding agents reading npm/pypi lockfiles.
2. Type the task's input, `jellyfin/jellyfin:12.3`, into the only browser input available — the "Package and exact version" lookup (example chips: vaul@1.1.2, node-fetch@3.3.2, pandas==2.3.1, sympy==1.14.0).
3. Press Enter. The lookup returned: **not found — "jellyfin/jellyfin:12.3" is not an npm package name** (captured in `landmine-outcome.png`).

## Why access is blocked

The browser surface is a marketing page whose single input cannot accept the task's input: docker compose image pins are outside its lockfile data domain, and the lookup rejects them outright. The actual product paths — "Scan a project" via `npx landmines scan && npx landmines install --rules` (Node ≥ 22.12, GitHub token) or the hosted MCP server (`landmine.tech/mcp`, to be added to an agent client) — require installing a CLI or connecting an MCP client; neither can be attempted in a browser session, and neither reads docker compose files. A homelabber with a compose stack cannot use landmine for this task in a browser.

Per the variant, no score is given for this entry; the limitation is preserved.

## Raw data

`landmine-observations.json` (actions, landing text, widget response, console/network log).
