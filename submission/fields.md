# Devpost submission fields

One final value per field, ready to paste. Every technology named exists in the repository and every measured number traces to `project/claims.md`.

## Project name
Stackcheck

## Elevator pitch
Paste a docker compose file. See what users reported broke after upgrading each pinned image — verbatim GitHub issue quotes, maintainer verdicts, and exact re-pin steps.

## About the project

### Inspiration
Before updating a self-hosted compose stack, release notes often omit silent breakages. For example, Jellyfin v12.4 shipped 63-word release notes talking about bugfixes while users reported hardware acceleration silently resetting to CPU transcoding (`jellyfin/jellyfin#18584`), and Immich v3.4.0 shipped 1,909-word release notes with no mention of telemetry ports binding to loopback (`immich-app/immich#33194`). Those reports already exist in GitHub issues — Stackcheck surfaces them before you bump a pinned image tag.

### What it does
You paste a compose YAML file (or click **Check this stack** directly on the preloaded **Example** stack) and immediately get one risk-ordered card per pinned service:
- **Version-matched findings:** reports are matched strictly against versions newer than your pinned tag inside the covered upgrade range, never repo-wide. Rolling tags, digests, and `${VAR:-default}` templates honestly state `"No exact version pinned"` instead of guessing.
- **Quote-or-drop gate:** every claim must appear verbatim as a contiguous substring of its stored raw GitHub source (after whitespace collapse), linked back to the exact issue body, title, or comment. Anything unverified is dropped and counted on screen (`Claims dropped by the quote check`).
- **Maintainer verdicts and disputes:** maintainer-rejected or user-config issues render strictly as weak signals excluded from confirmed-break counts; disputed changes show both reporter and maintainer quotes side by side.
- **Release-note omission stamp:** a red dashed `Not in the release notes` badge opens the actual release notes text beside the user reports.
- **Copyable recovery steps:** each risky card provides a concrete re-pin step naming your pasted tag and config file to back up, copied in one click.
- **Zero-install + optional live enrichment:** runs offline/on-edge from cached verified payloads (`cached as of 2026-12-02`) with session persistence across reloads; optionally accepts a user-supplied read-only GitHub token for live re-checking.

### How we built it
- **Frontend (`app/src/`):** React, TypeScript, and Vite single-page application bound strictly to compiled design tokens (`app/src/tokens.css` / `design/tokens.css`, Schibsted Grotesk + Geist Mono) with `localStorage` session persistence (30-minute TTL).
- **Backend & serverless API (`app/server/`, `app/api/index.mjs`):** Express on Node.js parsing `image:` pins via the `yaml` package, matching semver/tag ranges (`app/server/pipeline.mjs`), enforcing the deterministic quote-or-drop gate, and optionally enriching via GitHub REST (`app/server/live.mjs`) or a server-configured structured-output LLM classifier (`app/server/llm.mjs`).
- **Verified fixture store (`app/scripts/build-fixtures.mjs`):** compiles `app/server/fixtures/store.json` from raw GitHub JSON payloads (`evidence/fixtures-raw/`) and asserts every quote at build time so `npm run build` fails on any mismatch.
- **Hosting & verification:** deployed to Vercel (`app/vercel.json`) with automated browser verification probes (`scripts/browser/probe.mjs`, `scripts/browser/explore.mjs`) and Vitest (`app/tests/`).

### Challenges we ran into
- **Distinguishing real breakage from noise:** in an uncurated check across 50 issue candidates from 5 services (`evidence/recall-check.md`), 24 tied breakage to an upgrade on initial read (48%) and maintainers later rejected 3 of them, leaving 21 surviving scrutiny (42%). Treating maintainer verdicts and disputes as first-class UI elements was essential so weak signals never inflate confirmed counts.
- **Real compose syntax edge cases:** testing public compose files uncovered a parser bug where `${IMMICH_VERSION:-release}` split on the inner colon inside `:-`, fixed cleanly with regression tests in Vitest.
- **Zero GitHub rate-limit dependency during judging:** unauthenticated GitHub REST allows 60 requests per hour, so making verified build-time fixtures + response caching the default path keeps judging instant while supporting optional live token checks.

### Accomplishments that we're proud of
- **Instant offline-resilient demo:** clicking **Check this stack** on the example stack returns the report in 99 ms (measured in evaluation; sprint re-check sub-second) with no account or token required.
- **Verifiable honesty on screen:** deterministic quote-or-drop verification backed by the `gate` self-test suite (3 tests) that rejects a seeded corrupted quote and increments the live drop counter, plus 14 unit tests and 10 real-input fixture cases passing (`evaluation/fixture-results.md`).
- **Live public deployment & walkthrough:** zero console errors or warnings on https://stackcheck-zyrelyx.vercel.app (`evidence/probe/latest.json`) and a 145.7 s narrated walkthrough video with 69% live product footage (101.1 s live).

### What we learned
- Crediting prior art openly and competing on zero-install packaging, quote verification, and maintainer verdict honesty makes an engineering tool genuinely inspectable rather than another wrapper.
- Driving real compose fixtures and browser evaluation against production builds catches layout clipping, reload-persistence gaps, and tag-parsing bugs that unit tests miss alone.

### What's next
- Expanding cached fixture coverage automatically via scheduled GitHub Action snapshots across popular self-hosted compose stacks.
- Optional diff mode comparing an edited compose file directly against a previous lock/pin snapshot before running `docker compose up`.

### Prior art & third-party disclosures
All core application code (`app/`), fixture build pipeline, and tests were written during the Dec 1 – Dec 7, 2026 sprint window.
- **Prior art credited:** [UpgradeRiskAnalyzer](https://packages.nuget.org/packages/UpgradeRiskAnalyzer/) (finding severity/confidence schema), [augur](https://pub.dev/packages/augur) (changelog/issue risk summaries), [landmines](https://landmine.tech/) (pinned-version issue mining), and [palier](https://github.com/kOlapsis/palier) (quote-validated compose rollback guidance). Stackcheck packages this pattern as a zero-install, compose-native web app with an explicit on-screen quote-or-drop counter and maintainer-dispute cards.
- **Open-source libraries used:** React, React DOM, Express, `yaml`, `lucide-react`, Vite, TypeScript, and Vitest (all declared in `app/package.json`), hosted on Vercel.

## Built with
React, TypeScript, Vite, Express, Node.js, Vercel, Vitest

## Try it out
- Live: https://stackcheck-zyrelyx.vercel.app
- Code: https://github.com/Georgefifth/stackcheck
- Judge instructions: Open https://stackcheck-zyrelyx.vercel.app (no login or token needed). Click **Check this stack** on the preloaded **Example** compose file to see the report immediately, click **What the v12.4 release notes say** to inspect the omitted break beside verbatim GitHub issue quotes, and click **how to recover** to jump to the copyable re-pin step. You can also paste any compose file from `evidence/representative-stack.yml`.

## Video
TODO(human): upload submission/assets/demo.mp4 (145.7 s, 1080p, 33.4 MB) to YouTube or Vimeo as Public or Unlisted and paste URL here

## Image gallery
| File | Caption (max 150 chars) |
|---|---|
| submission/assets/thumbnail.png | Stackcheck Swiss-Signal cover showing release-note omission stamp, verbatim quote verification, and exact re-pin recovery step |
| submission/assets/gallery-01-landing.png | Zero-install landing page with preloaded Example compose stack and one-click Check this stack action |
| submission/assets/gallery-02-jellyfin-notes.png | Jellyfin v12.4 release-note omission stamp with expanded 63-word changelog beside verbatim linked issue quotes |
| submission/assets/gallery-03-repin-dispute.png | One-click copyable Jellyfin re-pin step above Gitea maintainer-vs-reporter dispute showing both quoted sides |
| submission/assets/gallery-04-weak-signals.png | Maintainer-rejected Paperless-ngx reports rendered explicitly as weak signals excluded from confirmed break counts |
| submission/assets/gallery-05-quote-gate.png | Quote-or-drop gate catching a seeded corrupted claim and showing Claims dropped by the quote check: 1 |

## Bonus items
None — Zyrelyx Global AI Hackathon awards one single $15,000 open-track prize with no bonus categories.

## Notes for judges (private)
- **No credentials needed:** the judged flow serves real GitHub issues and release notes compiled into `app/server/fixtures/store.json` (`cached as of 2026-12-02`) so judging never hits GitHub's unauthenticated 60 req/h limit.
- **Optional live token check:** supplying a read-only GitHub token in the report footer runs live enrichment against GitHub REST; end-to-end valid-token relabeling (`live, checked <time>`) was verified via a local loopback GitHub-compatible server (`app/scripts/mock-github.mjs`) and the invalid-token error path was tested against real GitHub HTTP 401.
- **Where to inspect first:** `app/server/pipeline.mjs` (quote-or-drop gate and version matching), `app/scripts/build-fixtures.mjs` (build-time substring assertions against `evidence/fixtures-raw/`), and `app/tests/gate.test.ts`.
