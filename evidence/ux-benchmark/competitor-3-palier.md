# competitor-3 — palier (github.com/kOlapsis/palier) — access blocked (needs install)

- URL: https://github.com/kOlapsis/palier (docs at https://kolapsis.github.io/palier/)
- Access date: 2026-12-02
- Viewport: 1366x625, scale 1
- Session: clean browser context
- Captures kept for the record (not sent to the scorer): `palier-first.png` (repository README — what a browser session can reach), `palier-outcome.png` (scrolled README: install instructions)

## The attempt (2 actions)

1. Open https://github.com/kOlapsis/palier and read the README. Palier "updates the Docker Compose stacks of a machine on its own … reads the release notes of every skipped version, has an AI build a plan, checks that plan, then applies it in steps." Its delivery model is stated up front: **"One Go binary, one container, the Docker socket. No agent, no account, no license key."**
2. Scan the README and the linked documentation site (https://kolapsis.github.io/palier/) for a hosted demo, web app or browser path: the docs are static pages ending at **"Install Palier"**. No hosted version exists. (An initial regex hit for "sign in"/"web" came from GitHub's own page chrome and the word "applies" in the README — corrected by reading the text; no hosted app is offered.)

## Why access is blocked

Palier is a self-hosted binary/container that needs to be installed and given the Docker socket before it can do anything. There is no browser-usable version, demo or sign-up flow, so the task cannot be attempted in a browser session. Scope note recorded alongside: even installed, palier's job is planning and *applying* the upgrade itself (with step-by-step rollback), not answering "what did users actually report after upgrading, before I touch anything" — the task's question — so it is adjacent prior art rather than a like-for-like task competitor.

Per the variant, no score is given for this entry; the limitation is preserved.

## Raw data

`palier-observations.json` (actions, README text, install-requirement check, console/network log).
