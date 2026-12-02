# Bugs

Filed by the evaluator. The builder fixes them and ticks the box only after the evaluator re-tests.
P0 = core flow broken or data lost. P1 = a first-time user gets stuck or misled. P2 = rough edge. P3 = polish.
Format: `- [ ] P1 short title | how to reproduce | evidence file`

- [ ] P1 vaultwarden#7530 fixture quote is not verbatim in any form | the quote retained in evidence/recall-check.md ends "login via the web v[ault hangs]"; the live issue body reads "login via the web vault (browser) hangs indefinitely on the \"unlocking\" spinner and never completes" — the quote fails both exact and whitespace-normalized substring matching, so the quote-or-drop gate drops it and any card carrying it breaks contracts/slice.md check 3 on the representative stack | evidence/contract-review-slice-probes.md
- [ ] P1 flagship quote fails exact match; gate matching rule undefined | the jellyfin#18584 quote matches the live issue body only after collapsing newline runs to spaces; an exact-substring quote-or-drop gate drops the instant-demo flagship quote; define the rule (contiguous substring after whitespace normalization, or store raw bodies and quote exact substrings) in the contract and fixture store before build | evidence/contract-review-slice-probes.md
- [ ] P1 representative-case input is not committed | contracts/slice.md edge case 3 says "at their fixture pins" but no committed file defines the exact image tag strings, so the evaluator cannot construct the representative case independently, and the demanded output (all 23 reports with user counts) exceeds what the evidence retains (six body quotes, one title, one count) | contracts/slice.md
- [ ] P2 "N users reported" counting rule undefined | jellyfin#18584 has three distinct participants (reporter, "I can confirm this.", VA-API→AMF variant) while the card says "2 users reported"; no written rule says who counts, and on-screen counts are metrics under the rubric's fabrication disqualifier | project/claims.md
