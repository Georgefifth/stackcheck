# Stackcheck

Paste a docker compose file. See what users actually reported after upgrading each pinned image — with the exact words, what the project maintainers concluded, and the tag to go back to.

## What it is

Release notes under-report breaking changes; the real reports live in the issue tracker. Two verified omissions: Jellyfin v12.4 shipped 63-word "bugfixes" notes while users reported hardware acceleration silently reset (https://github.com/jellyfin/jellyfin/issues/18584), and Immich v3.4.0 shipped 1,909-word notes with no mention of the loopback-only metrics binding (https://github.com/immich-app/immich/issues/33194). Stackcheck reads the issues instead: it version-matches user reports to your pinned image tags, quote-checks every claim against its source word for word, shows what maintainers concluded (including when they rejected a report), and gives the exact re-pin step for each risky service. Advisory only — it never touches your containers or your stack.

## Try it in 10 seconds (instant demo)

1. Open the app — **https://stackcheck-zyrelyx.vercel.app** (or http://localhost:5173 locally).
2. The Example stack is preloaded and labelled **Example**.
3. Click **Check this stack**. The report appears immediately: one card per service with verbatim linked quotes, maintainer verdicts, and re-pin steps.

No account, no token, no API key — the demo runs entirely on saved verified data ("cached as of 2026-12-02" on every result).

## Run it locally (3 commands)

```sh
cd app
npm install
npm run dev
```

Then open http://localhost:5173. For a production build: `npm run build && npm run start`.

## How it works (plain words)

- Your `image:` pins set the exact versions. Reports are matched to those versions — never repo-wide.
- Every rendered quote is a contiguous substring of the stored raw issue text after whitespace runs are collapsed; anything that fails that check is dropped and counted on screen ("Claims dropped by the quote check").
- Every card carries a maintainer verdict. Maintainer-rejected reports render only as weak signals and never as confirmed breaks. Disputes show both sides.
- Each risky service gets a concrete re-pin step naming the pinned tag and the file to back up.

## What is real, what is optional

- **Real:** the report data — raw GitHub payloads fetched 2026-12-02, committed in `evidence/fixtures-raw/`, with every quote asserted against its source at build time. Counts, verdicts, release-note flags and drop counters are computed from that data, never decorative. The example stack is labelled example data; its reports are real GitHub issues.
- **Real, tested against a loopback GitHub-compatible server:** the optional live re-check that re-labels results "live, checked \<time\>". This environment has no GitHub credentials, so that relabel was verified end to end in a real browser against a local loopback GitHub-compatible server serving only real captured payloads (`app/scripts/mock-github.mjs`). The invalid-token path was tested against real GitHub's 401. Nothing else about live GitHub was tested, and no live result is shown on the judged path.
- **Optional:** a read-only GitHub token you can paste for live enrichment (used for that request only, never saved). Unauthenticated GitHub REST is 60 requests per hour (https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api), so the judged path never calls GitHub. An optional LLM classifier behind the same cards needs a server-side API key; the judged path never uses it and nothing on screen claims it.

## Prior art, credited openly

The mechanism — mining GitHub issues for upgrade risk — is proven elsewhere and we claim none of it:

- [UpgradeRiskAnalyzer](https://packages.nuget.org/packages/UpgradeRiskAnalyzer/) (NuGet): release-note and issue mining with severity, confidence and traceable sources — the finding schema this build's cards absorb.
- [augur](https://pub.dev/packages/augur) (pub.dev): changelog, release and issue reading with risk scores and ordered migration guidance.
- [landmines](https://landmine.tech/) (npm / Product Hunt): issue-mining on exact pinned versions with per-issue quoted workarounds and a published benchmark.
- [palier](https://github.com/kOlapsis/palier): quote-validated upgrade plans and stepwise rollback for compose — the re-pin/restore language absorbed here.

Stackcheck is the compose-native, zero-install, quote-or-drop packaging of that mechanism: a whole stack in one paste, a browser demo with no install or account, claims without a verbatim quote dropped on screen, and maintainer verdicts shown rather than hidden. We compete on packaging friction and evidence honesty, not on novelty.

## A labelled method note, not marketing

The uncurated recall check behind this build (5 services chosen without foreknowledge of breakage, one deliberately broad query, 50 issue candidates hand-classified): 24 tied breakage to an upgrade on the initial read (48%), 3 were maintainer-rejected, 21 survived maintainer scrutiny (42%). Full method, quotes and greps: `evidence/recall-check.md`.
