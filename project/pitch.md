# Pitch draft (provisional until the flow runs)

A homelabber with a 12-service docker compose stack, every image pinned, decides on Sunday night which tags to bump. Today that means changelog archaeology per service — and the real breakage reports live in GitHub issues the release notes never mention (verified twice this week: Jellyfin v12.4 reset hardware acceleration in a migration its 63-word notes call "bugfixes"; Immich v3.4.0 silently bound metrics to loopback in 1,909 words of notes that never mention it).

First product action: paste your compose file (or click "Check this stack" on the labelled example). Visible result: one card per pinned service — "N users reported hardware acceleration silently reset", verbatim quotes with links, maintainer verdicts and disputes shown, a "not in the release notes" flag, and the exact re-pin or backup step people used to recover. No install, no account; results in seconds from verified cached data (as-of date labelled), with an optional read-only token for live data.

Open with the problem: release notes say what changed; issues say what broke. Show the product before the tenth second — the example stack, one click, the Jellyfin card.
