# Contract-review probes: slice (STACKCHECK)

- date: 2026-12-02
- reviewer role: independent contract review (`contract slice`), pre-build — the product was not opened; these probes verify the contract's factual promises against the public sources they cite.
- method: unauthenticated GitHub REST fetches (same day as evidence/round4-cross-check-verification.md, but re-run independently for this review), plus exact-substring and whitespace-normalized substring checks of every "verbatim" quote retained in evidence/recall-check.md.
- digest context: `python3 scripts/gate.py slice-review-digest` → `222d1b8efbcdc15b6af717c565a9d755bc372d0c3199c1ffad9ea0685a54c956` (matches the value at dispatch; recomputed, not copied).

## 1. Factual base of contract check 2 and edge case 3 — CONFIRMED

- https://github.com/jellyfin/jellyfin/issues/18584 — exists, **open**, created 2026-11-02. Comments (fetched): warrenvirgilwilson: "I can confirm this." and der-eismann: "For me it was different - I was using VA-API with AMD for the past releases and now after upgrading to 12.4 it was suddenly changed to AMF instead, which didn't work in the container". Three distinct participants report hardware-acceleration changes (reporter + 2 commenters); the card's "2 users reported" is defensible only under a same-symptom counting rule that is written nowhere (see finding 3).
- https://github.com/jellyfin/jellyfin/releases/tags/v12.4 — release body is **exactly 63 words**; grep of the full body for `hardware|accel|nvenc|encoding.xml|reset|breaking` returns **zero matches**. The "not in the release notes" flag's factual base holds.
- https://github.com/paperless-ngx/paperless-ngx/issues/14795 — **closed**, `state_reason: not_planned`, labels `not a bug`, `ai`. The maintainer-rejected weak-signal fixture holds.
- https://github.com/immich-app/immich/issues/33194 and https://github.com/dani-garcia/vaultwarden/issues/7530 — both exist as described in evidence/recall-check.md.

## 2. Verbatim-quote probe of every retained fixture quote (the quote-or-drop gate's own rule)

Test: does the quote recorded in evidence/recall-check.md appear in the live issue body (a) as a raw contiguous substring, (b) after collapsing all whitespace runs to single spaces?

| Fixture quote | Raw substring | Normalized substring | Verdict |
|---|---|---|---|
| jellyfin#18584 body quote | NO | YES | Matches only after whitespace normalization — the live body hard-wraps lines inside the sentence. An exact-substring gate drops the flagship instant-demo quote. The gate's matching rule must be defined. |
| immich#33194 body quote | YES | YES | Verbatim as recorded. |
| grafana#138872 body quote | YES | YES | Verbatim as recorded. |
| paperless#14795 body quote | YES | YES | Verbatim as recorded (still maintainer-rejected; verdict fixture only). |
| paperless#14747 body quote | YES | YES | Verbatim as recorded. |
| vaultwarden#7530 body quote | **NO** | **NO** | **Not verbatim in any form.** Recorded quote ends "login via the web v[ault hangs]"; the live body reads "login via the web vault (browser) hangs indefinitely on the \"unlocking\" spinner and never completes. No error is shown to the user in the UI." The stored string is an editorial truncation, not a quote. The quote-or-drop gate must drop it; a card carrying it would break contract check 3 on the representative stack. |

Additional note: vaultwarden#7607's retained "quote" ("Bitwarden clients since version 2026.8.0 fails") is the issue **title**, not a body quote. If the gate matches "a real fetched issue body", titles must be either fetched and allowed as a declared quote source or replaced with a body quote.

## 3. Count backing

- "2 users reported hardware acceleration silently reset": the thread contains the reporter plus two independent confirmations (one exact "I can confirm this.", one VA-API→AMF variant). evidence/recall-check.md and project/claims.md back the claim with a three-participant evidence base but state no counting rule. Any on-screen count is a metric (rubric disqualifier: "fabricating demo results or metrics"); the rule that produces "2" must be written down before any count renders.

## Commands (reproducible)

Probe of quote fidelity (representative excerpt):

```python
import json, re, urllib.request
def body(u):
    r = urllib.request.Request(u, headers={"User-Agent": "contract-review", "Accept": "application/vnd.github+json"})
    return json.load(urllib.request.urlopen(r, timeout=30))["body"] or ""
def norm(s): return re.sub(r"\s+", " ", s).strip()
q = "After upgrading (docker image pull + container recreate) to Jellyfin 12.4.0, `/config/encoding.xml` was rewritten with `<HardwareAccelerationType>none</HardwareAccelerationType>` although NVIDIA NVENC hardware acceleration was configured and working before the upgrade. All transcodes silently fell back to `libx264` on the CPU (~350% CPU usage, stuttering playback) with no warning in the logs or the dashboard."
b = body("https://api.github.com/repos/jellyfin/jellyfin/issues/18584")
print(q in b, norm(q) in norm(b))  # -> False True
```
