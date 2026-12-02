# UX contract: STACKCHECK

This is the acceptance contract for the front end. The evaluator grades the product against it.

## Screens

One row per screen. Every screen has exactly one primary action.

| Screen | Purpose in a sentence | Primary action (verb phrase) | Reached from |
|---|---|---|---|
| Check (input state) | Let someone paste a compose file — or use the labelled example — and run the check. | Check this stack | landing |
| Report (result state) | Show what users reported after upgrading each pinned service, with proof and recovery steps. | Copy the re-pin step | running the check on the Check screen |

## First 30 seconds

Describe, second by second, what a stranger sees and does from landing to the first useful result.

- 0-5s: they see one plain heading ("See what actually broke when people upgraded each pinned image"), one sentence, an example compose file already in the box, and one black pill "Check this stack". They understand: this checks docker image updates against real user reports.
- 5-15s: they click "Check this stack" (the instant demo path — no account, no data of their own, no token). A progress line names each service as it is checked.
- 15-30s: they see the summary "Checked 5 services — 2 with reports" and the Jellyfin card: "2 users reported hardware acceleration silently reset", a red "Not in the release notes" flag, two mono quotes with issue links, and the re-pin step — they know what it means because each card states it in one sentence and says what to do next.

## Plain-language glossary

Every label a user will read, written the way they would say it. No internal names, no snake_case, no codes.

| Internal concept | What the UI says | Where |
|---|---|---|
| image pin / pinned tag | the exact version your stack installs | input helper text |
| quote-or-drop gate | every claim shown here matches a real issue word for word | report footer |
| quote checked | quote checked against the issue body, word for word | under each quote |
| release-note omission flag | Not in the release notes | finding flag |
| maintainer verdict | what the project maintainers concluded | finding verdict line |
| dispute flag | maintainers and reporters disagree here | finding verdict line |
| weak signal | reported once, not confirmed | chip on downgraded findings |
| re-pin | set the version back | recovery step heading |
| cached as of | results from our saved data (fetched 2026-12-02) | report footer |
| live data | check GitHub now with a read-only token | optional control in footer |

## States

For each screen that loads data or accepts input: what the user sees when it is empty, loading (over 1s), succeeded, failed, and given bad input. Each error says what happened and what to do next.

| Screen | Empty | Loading | Success | Error / bad input |
|---|---|---|---|---|
| Check | The example compose file is preloaded with an "Example" label and the pill invites the click | After 1s: a progress line names each service being checked ("Checking Jellyfin…") | The Report screen appears with the summary line and finding rows | Empty or non-compose text: "Paste a docker compose file — the part with image: lines" in plain words; what they typed stays in the box |
| Report | A checked stack with no reports shows "Nothing reported for these versions" plus the cached-as-of note | Rows fill in per service as each finishes; a per-service skeleton row shows while pending | One card per service with counts, quotes, verdicts and re-pin steps | A service with no saved data: "No saved reports for this service yet" on its row while the rest complete; a failed check says so and offers to retry |

## Mobile (390px)

One column, no sideways scrolling. The compose box and the pill go full width; the pill sits within thumb reach under the box (44px tall minimum). Finding rows stack; the sort toggle stays at the top of the results; expanded evidence blocks wrap quotes at full width with links as their own rows. Type drops to 32px headline / 16px body minimum.

## Stranger test

The evaluator receives ONLY the live URL and the one-sentence pitch. Task: "Check the example stack and tell me what to skip tonight." Pass = completes it in under 2 minutes with no more than 1 hesitation (a pause over 5 seconds or a wrong click), and their one-sentence description of the product matches the pitch.
