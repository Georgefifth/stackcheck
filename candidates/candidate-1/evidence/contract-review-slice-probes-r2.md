# Contract-review probes: slice (STACKCHECK), round 2

- date: 2026-12-02
- reviewer role: independent contract review round 2 (`contract slice`), pre-build — the product was not opened or built (no `app/` exists); every probe below re-fetches the public sources the contract and manifests cite and re-applies the written matching rule.
- method: unauthenticated GitHub REST re-fetches (raw JSON saved under `evidence/contract-review-r2-raw/`), each committed manifest quote tested against BOTH the committed raw fixtures (`evidence/fixtures-raw/`) and the live source under the matching rule defined in project/claims.md ("contiguous substring after both sides have whitespace runs collapsed to single spaces").
- digest context: `python3 scripts/gate.py slice-review-digest` → `86d0f70ff218969c73f7724f13476008b18a2b8b14e3eec32294ca5009ea828f` (recomputed this round on the current inputs; matches the value recorded at dispatch).

## 1. Matching-rule probe of every committed manifest quote (re-tests round-1 bugs 1 and 2)

Live fetches used: issues 18584 (jellyfin), 7530 (vaultwarden), 138872 (grafana), 33194 (immich), 14747 and 14795 (paperless-ngx), 37390 (gitea); comments for 18584, 37390, 14747; release `tags/v12.4` (jellyfin). All saved under `evidence/contract-review-r2-raw/`.

| Manifest quote | Stored raw | Stored normalized | Live raw | Live normalized |
|---|---|---|---|---|
| jellyfin#18584 body quote (flagship) | no | PASS | no | PASS |
| jellyfin#18584 "I can confirm this." | PASS | PASS | PASS | PASS |
| jellyfin#18584 VA-API related line (not counted) | PASS | PASS | PASS | PASS |
| grafana#138872 body quote | PASS | PASS | PASS | PASS |
| immich#33194 body quote | PASS | PASS | PASS | PASS |
| vaultwarden#7530 body quote (round-1 P1) | PASS | PASS | PASS | PASS |
| paperless#14747 body quote | PASS | PASS | PASS | PASS |
| paperless#14795 body quote (verdict fixture) | PASS | PASS | PASS | PASS |
| gitea#37390 finding quote (issue title) | PASS | PASS | PASS | PASS |
| gitea#37390 reporter position (thbeu) | PASS | PASS | PASS | PASS |
| gitea#37390 maintainer position (lunny) | PASS | PASS | PASS | PASS |

Findings:

- vaultwarden#7530: the re-extracted quote is now verbatim — a raw contiguous substring of both the committed fixture body and the live body. Round 1's editorial truncation is gone. FIXED.
- The flagship jellyfin quote passes the now-written rule: it hard-wraps in the source (raw contiguity fails, normalized passes), which is exactly what the defined rule permits, and the rule is pinned in project/claims.md, evidence/recall-check.md and contracts/slice.md check 3 (footer statement required on screen). FIXED.
- Stored-vs-live body fidelity: all six stored issue bodies (grafana#138872, jellyfin#18584, immich#33194, vaultwarden#7530, paperless#14747, paperless#14795) are identical to the live bodies after whitespace normalization — the "stored raw source" the rule references is a faithful record, so a judge clicking a quote's link sees the same words the gate matched.

## 2. Counting-rule probe (re-tests round-1 bug 4)

- jellyfin#18584 live comments (fetched 2026-12-02): exactly two — warrenvirgilwilson "I can confirm this." (2026-11-03) and der-eismann's VA-API→AMF variant (2026-11-03). Under the written counting rule (distinct accounts whose text matched the same symptom, reporter included), "2 users reported" is exactly reproducible: reporter + the exact confirmation; the VA-API variant is the related-not-counted line. FIXED.
- gitea#37390 live comments: two participants — thbeu (reporter, CONTRIBUTOR, 2026-04-23) and lunny (MEMBER, maintainer). The maintainer's comment does not report the symptom, so the example-stack card's "1 user reported" is producible.
- immich#33194 live comments: "dup of #33173" (bmillemathias) and "@BibleChris mind to close the issue?" — a duplicate reference, not symptom text; under the written rule it does not count, so "1 user reported" is reproducible from retained sources. Labeled assumption: counts are computed from retained sources only; the rule must stay stated where counts render.
- grafana#138872: open with 2 comments, labels include `type/bug` and `type/regression`; no retained same-symptom confirmation → "1 user reported" producible. vaultwarden#7530: closed completed with the `bug` label and 0 comments → "1 user reported" producible.

## 3. NEW FINDING (P1): paperless-ngx#14747 is maintainer-rejected, but the committed manifest expects it as a plain finding

- Live issue https://github.com/paperless-ngx/paperless-ngx/issues/14747 (fetched 2026-12-02, saved: `evidence/contract-review-r2-raw/paperless-14747-issue.json`): `state=closed`, `state_reason=not_planned`, labels `["not a bug"]`, closed_by `shamoon`, closed_at 2026-11-12T14:35:22Z.
- Live maintainer comment (saved: `evidence/contract-review-r2-raw/paperless-14747-comments.json`), shamoon (MEMBER), 2026-11-12T14:35:22Z: "This is not an actionable report so we'll convert it to a discussion. The steps described do not reproduce anything as you might guess since this is not a widespread issue. For example https://demo.paperless-ngx.com/attributes/customfields … You will need to do some investigation, this is not something we are going to solve for you with a bug fix or whatever. Check the database. Check permissions. Etc. We're happy to help based on what you find"
- The builder's own committed fixture (`evidence/fixtures-raw/paperless-ngx-search.json`, item #14747) already records `state=closed, state_reason=not_planned, labels=["not a bug"]` — the verdict was in the retained evidence all along; nothing had to be re-discovered.
- Yet: `evidence/representative-stack.yml` lists #14747 in paperless-ngx's `expected_reports` with `count_label: 1 user reported` and no rejection marking (contrast the #14795 entry, which carries `expected_render` + `maintainer_verdict`); `evidence/recall-check.md` table row lists #14747 as a true positive with no rejection note; `project/claims.md` states "23 of 50 issue candidates survived maintainer scrutiny"; and `contracts/slice.md` check 5 pins exactly one verdict string ("maintainers classified this as a user configuration error") for a card that, under the product's own verdict-first-class rule, now carries TWO maintainer-rejected reports with different maintainer positions.
- Consequence if built to the manifest: the paperless card presents a maintainer-rejected report as a confirmed break, and a judge clicking the card's own link sees "not a bug / closed not_planned" — the word-for-word trust argument collapses exactly where it differentiates the product from summarizing incumbents.
- Related: paperless-ngx#14233 — the recall table's other paperless "true positive" — is also closed `not_planned` (labels `["ai"]`, closed_by `github-actions[bot]`; live fetch saved: `evidence/contract-review-r2-raw/paperless-14233-issue.json`). The "23 survived maintainer scrutiny" figure is therefore false as stated for at least two of the 23; all 23 verdicts need re-audit before any "survived" count reaches public copy.

## 4. Factual base re-confirmations (round-1 facts, all still true)

- Jellyfin v12.4 release notes (live + stored fixture): exactly 63 words; grep for `hardware|accel|nvenc|encoding.xml|reset|breaking` → zero matches. The "Not in the release notes" flag's factual base holds.
- Immich v3.4.0 release notes (stored fixture): 1,909 words; grep for `8081|8082|metrics|localhost|loopback|prometheus|telemetry|breaking` → zero matches.
- paperless#14795 (live): closed, `not_planned`, labels `["not a bug", "ai"]` — the maintainer-rejection fixture holds.
- gitea#37390 (live): open — a genuine live dispute; reporter and maintainer position quotes both verbatim (section 1); the example-stack dispute card is evidence-backed.
- grafana#138872 (live): open, labels include `type/bug`, `type/regression`; vaultwarden#7530 (live): closed completed with the `bug` label — both are honest "users reported" fixtures in the covered range.
- https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api → HTTP 200 (claims-ledger URL row).
- Not tested (pre-build): the `npm run test -- --run gate` claim (no app exists yet); it is correctly marked "to be shown at slice evaluation" in project/claims.md.

## Commands (reproducible)

```python
import json, re, urllib.request
def norm(s): return re.sub(r"\s+", " ", s).strip()
def body(u):
    r = urllib.request.Request(u, headers={"User-Agent": "contract-review-r2", "Accept": "application/vnd.github+json"})
    return json.load(urllib.request.urlopen(r, timeout=40))["body"] or ""
q = 'After upgrading from 1.36.0 to 1.37.0 (and confirmed still present on 1.37.1), login via the web vault (browser) hangs indefinitely on the "unlocking" spinner and never completes.'
b = body("https://api.github.com/repos/dani-garcia/vaultwarden/issues/7530")
print(q in b, norm(q) in norm(b))  # -> True True (round-1 P1 fixed)
i = json.load(urllib.request.urlopen(urllib.request.Request(
    "https://api.github.com/repos/paperless-ngx/paperless-ngx/issues/14747",
    headers={"User-Agent": "contract-review-r2"}), timeout=40))
print(i["state"], i["state_reason"], [l["name"] for l in i["labels"]])  # -> closed not_planned ['not a bug']  (new P1)
```
