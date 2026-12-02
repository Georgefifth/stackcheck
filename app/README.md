# Stackcheck — app

The product surface: paste a docker compose file. See what users actually reported after upgrading each pinned image — with the exact words, what the project maintainers concluded, and the tag to go back to. Advisory only; it never touches your containers or your stack.

## Try it in 10 seconds (instant demo)

1. Open the app — **https://stackcheck-zyrelyx.vercel.app** (or http://localhost:5173 when run locally).
2. The Example stack is preloaded and labelled **Example**.
3. Click **Check this stack**. One card per service appears immediately, with verbatim linked quotes, maintainer verdicts and re-pin steps.

No account, no token, no API key — the demo runs entirely on saved verified data ("cached as of 2026-12-02" on every result).

## Run it locally (3 commands)

From the repo root:

```sh
cd app
npm install
npm run dev
```

Then open http://localhost:5173. For a production build: `npm run build && npm run start`. `npm run test -- --run` runs the tests; the quote-or-drop gate self-test is `npm run test -- --run gate`.

## What is real, what is optional

- **Real:** the report data — raw GitHub payloads fetched 2026-12-02, committed in `../evidence/fixtures-raw/`, with every quote asserted against its source at build time (`npm run fixtures`). Counts, verdicts, release-note flags and the drop counter are computed from that data. The example stack is labelled example data; its reports are real GitHub issues.
- **Real, tested against a loopback GitHub-compatible server:** the optional live re-check that re-labels results "live, checked \<time\>". This environment has no GitHub credentials, so that relabel was verified end to end in a real browser against a local loopback GitHub-compatible server serving only real captured payloads (`app/scripts/mock-github.mjs`). The invalid-token path was tested against real GitHub's 401. Nothing else about live GitHub was tested.
- **Optional:** a read-only GitHub token you can paste for live enrichment (used for that request only, never saved). Unauthenticated GitHub REST is 60 requests per hour, so the judged path never calls GitHub. An optional LLM classifier behind the same cards needs a server-side API key (`OPENAI_API_KEY`-style); the judged path never uses it and nothing on screen claims it.

## Prior art, credited openly

The mechanism — mining GitHub issues for upgrade risk — is proven elsewhere and we claim none of it: [UpgradeRiskAnalyzer](https://packages.nuget.org/packages/UpgradeRiskAnalyzer/) (NuGet, finding schema), [augur](https://pub.dev/packages/augur) (pub.dev, risk scores and migration guidance), [landmines](https://landmine.tech/) (npm, issue-mining on pinned versions with quoted workarounds), and [palier](https://github.com/kOlapsis/palier) (quote-validated plans and stepwise rollback). Stackcheck is the compose-native, zero-install, quote-or-drop packaging of that mechanism.

## Session persistence (TTL: 30 minutes)

A completed check survives F5: the report and the compose that produced it are saved in `localStorage` (key `stackcheck.session`) for a 30-minute TTL and restore directly into the report. The record states its own expiry (`savedAt`, `expiresAt`, `ttlMs`); once either timestamp is older than the TTL the record is removed and the check screen returns with the draft compose kept (drafts live under `stackcheck.compose`, no TTL). **Reset to Example** clears the saved report and restores the labelled Example. With storage unavailable (blocked site data), everything still works in-session, just without persistence.

## Verifying the live path (loopback mock)

```sh
node app/scripts/mock-github.mjs --port 4199           # from the repo root
GITHUB_API_BASE=http://127.0.0.1:4199 npm run start   # from app/
```

- The mock's valid token is `stackcheck-mock-token` (anything else, or no token, gets a 401 like GitHub).
- Default mode serves only payloads captured in `../evidence/fixtures-raw/` — every issue body, title and comment is byte-identical to a captured file.
- `--alter-comment` (printed in the startup banner) is the one sanctioned deviation: it alters one comment body so the quote-or-drop gate can be observed dropping and counting a claim whose source changed.
- `GITHUB_API_BASE` defaults to `https://api.github.com`; it exists only so the live path can be verified against the mock. The invalid-token message comes from a real GitHub 401 and stays tested against real GitHub.
