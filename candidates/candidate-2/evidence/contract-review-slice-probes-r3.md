# Contract review slice — round 3 probes (2026-12-02)

Evaluator: vultr/glm-5.3 (contract review round 3, pre-build; the product was not opened).
Scope of this probe record: re-test the round-2 rewrites R1a–R1c, R2, R3, R4 against live GitHub
data, the committed fixtures and the repo's own git history. Raw fetches saved under
`evidence/contract-review-r3-raw/`.

## Digest

`python3 scripts/gate.py slice-review-digest` (re-run by the evaluator this round):
`9f227bac5c13aa3f272778442a26a16bbdd2484e9b6fe81afabc4b6818082ad7` — matches the value recorded
at dispatch. Inputs hashed: project/brief.md, project/spec.md, design/direction.md,
design/ux-contract.md, contracts/slice.md. Note: any edit to project/spec.md changes this digest.

## Probe 1 — R1a–R1c: paperless-ngx #14747 re-fetched live (the round-2 headline re-test)

- `https://api.github.com/repos/paperless-ngx/paperless-ngx/issues/14747` →
  saved: `evidence/contract-review-r3-raw/paperless-14747-issue.json`.
  Result: `state: closed`, `state_reason: not_planned`, labels `["not a bug"]`, closed by
  `shamoon` at 2026-11-12T14:35:22Z. The body quote "After the update to 3.4.2 my custom fields
  are missing." is a contiguous substring of the live body after whitespace collapse: PASS.
- `https://api.github.com/repos/paperless-ngx/paperless-ngx/issues/14747/comments` →
  saved: `evidence/contract-review-r3-raw/paperless-14747-comments.json`. Exactly one comment, by
  shamoon (MEMBER, 2026-11-12): "This is not an actionable report so we'll convert it to a
  discussion. The steps described do not reproduce anything as you might guess since this is not
  a widespread issue. …" The manifest's maintainer quote "The steps described do not reproduce
  anything" is a contiguous substring of that comment: PASS. The committed fixture
  `evidence/fixtures-raw/paperless-14747-comments.json` is whitespace-normalized identical to
  the live comment: PASS.
- Verdict: the manifest's classification for #14747 (`maintainer-rejected weak signal`, NEVER a
  confirmed finding) and its verdict line "maintainers could not reproduce this and closed it as
  not a bug" match the issue's real closure state and shamoon's actual words. R1a/R1b/R1c
  CONFIRMED as applied: contracts/slice.md check 5 pins both verdict lines, edge 3 pins
  "exactly 4 cards carrying confirmed findings", and evidence/representative-stack.yml renders
  both paperless reports as maintainer-rejected weak signals excluded from confirmed-break
  counts (`expected_summary.cards_with_confirmed_findings: 4`).

## Probe 2 — the other two maintainer-rejected reports re-fetched live

- #14795 → `evidence/contract-review-r3-raw/paperless-14795-issue.json`: closed `not_planned`,
  labels `["not a bug", "ai"]`, closed by `shamoon`. Manifest quote is a contiguous substring of
  the live body: PASS. Verdict line "maintainers classified this as a user configuration error"
  is consistent with the round-4 verification (reporter's own diff commented out
  `PAPERLESS_APPS`; evidence/round4-cross-check-verification.md).
- #14233 → `evidence/contract-review-r3-raw/paperless-14233-issue.json`: closed `not_planned`,
  labels `["ai"]`, closed by `github-actions[bot]` (the project's issue-closure bot acting on
  maintainer policy). Real and rejected; excluded from the survivor count either way.
- The committed fixture `evidence/fixtures-raw/paperless-ngx-search.json` records all three as
  closed `not_planned` with the same labels: consistent.

## Probe 3 — R2 arithmetic: the honest figure chain (DEFECT FOUND)

Git history of evidence/recall-check.md (read-only, `git show`):

- `49023d0` (original): table Total **24 | 26**, "24/50 candidates were true positives … 48%
  precision". Paperless row: TP 3 — #14795, #14747, #14233 (the three now-rejected reports).
- `dd2f227` (post-round-4): Total **23 | 27** ("1 (#14795) was rejected").
- Current HEAD: Total **20 | 30**, verdict line "23/50 candidates described upgrade breakage on
  the initial body read … 20 of those survived".

Inconsistent. The three maintainer-rejected reports were all part of the original 24 initial-read
true positives (#14795's body itself reads "After upgrading the Docker image to … 3.5.0, the
container fails during startup"), so the honest chain is **24 initial reads − 3 maintainer-rejected
= 21 survived** (42% precision), not 23 − 3 = 20. The current table contradicts itself in the same
document: its per-service TP columns sum to 3+6+5+0+7 = **21** (and FP to 7+4+5+10+3 = **29**) while
its own Total row says 20 | 30. project/ideas.md line 29 still records the original "24 real
post-upgrade breakage reports among 50 candidates (48% precision)" two paragraphs above the
restated "23/50 … 20 surviving" in its feasibility line — the file contradicts itself.

Survivor audit (the re-audit R2 demanded, never recorded by the builder): all 21 named surviving
true positives were audited against the builder's own committed same-day fixtures
(evidence/fixtures-raw/grafana-search.json, immich-search.json, jellyfin-search.json,
vaultwarden-search.json): every one is `open` or `closed/completed`; **zero** carry a rejection
label or `state_reason: not_planned`. Five of the 21 were additionally re-fetched live this round
(grafana #138872, #137970, #136271 — open; immich #33743, #33427 — closed completed) before the
shared-IP GitHub core rate limit was exhausted (0/60 remaining; 16 attempted fetches returned
rate-limit errors and are saved as-is under `evidence/contract-review-r3-raw/survivors/`).
Conclusion: 21 surviving, 0 further rejections found. The "20 survived / 23 initial / 40%
precision / Total 20|30" figures are wrong by one in every file that carries them.

Stale-figure sweep (grep across the repo):

- Still stale: project/spec.md Product value line "50 issue candidates hand-classified,
  **23 surviving maintainer scrutiny**" — the exact false phrasing round 2 flagged, never
  restated (and this file is in the digest). STATE.md stage-1 log line "23/50 maintainer-surviving
  reports" — historical log, needs a correction line appended, not a rewrite.
- Restated but off by one (20 instead of 21; 23 instead of 24): evidence/recall-check.md verdict
  line, Total row, mandatory-fix clause (c), conclusion; project/claims.md ledger row;
  project/ideas.md feasibility line; project/memory.md lines 15 and 18.
- Historical records quoting old figures as history (correctly left alone):
  evidence/contract-review-slice-probes-r2.md, evaluation/idea-cross-check.md, the round-2 report.

## Probe 4 — R3: single findings definition resolves the check-3 / edge-5 double reading

contracts/slice.md Scope now defines version-matched / finding / disputed finding / weak signal
in one place. Under it, "no finding renders for a report whose affected version falls outside
the pinned-to-newest-covered range" (check 3) has one reading: out-of-range reports are never
version-matched, so they can render only as weak signals (edge 3's demand for #14795), never as
findings. Edge 5's "cards with findings" is likewise pinned (confirmed + disputed, weak signals
excluded). The double reading round 2 flagged is resolved. Note: R3's demanded location was
project/claims.md; the builder placed the definition in contracts/slice.md Scope instead —
substance achieved, location deviation noted (project/claims.md still carries no copy of the
definition).

## Probe 5 — R4: quote-verification string alignment

Grep for the line across all five living documents: contracts/slice.md check 2, project/claims.md
(quote matching rule), design/direction.md (palette highlight + signature element),
design/ux-contract.md (glossary "quote checked"), evidence/recall-check.md (matching rule) — all
now read exactly "quote checked against the issue body, word for word". No "quote verified
against the issue body" or "quote checked against the issue, word for word" variant survives
outside historical bug/evaluation records that describe the old drift. R4 CONFIRMED.

## Not re-run this round

- Live re-fetch of the jellyfin v12.4 release notes, immich v3.4.0 release notes, gitea #37390
  dispute thread, vaultwarden #7530, grafana #138872, immich #33194, jellyfin #18584 bodies:
  verified live in round 2 (evidence/contract-review-slice-probes-r2.md,
  evidence/contract-review-r2-raw/) and backed by the committed fixtures in
  evidence/fixtures-raw/; not re-fetched because the shared-IP GitHub core rate limit was
  exhausted by probes 1-3. Their round-2 verification plus committed fixtures stand as the
  evidence base.
- `npm run test -- --run gate` (check 4): pre-build, no app exists yet.
