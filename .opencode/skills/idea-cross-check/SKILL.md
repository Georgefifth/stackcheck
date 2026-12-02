---
name: idea-cross-check
description: Independently challenge hackathon demand, alternatives, track fit and feasibility before a human picks a topic.
---

Review in a fresh OpenCode session on a model that did not generate the candidate evidence. Give it the same candidate evidence, official rule sources and time budget. Omit the author's proposed winner and previous reasoning. Let the reviewer search public sources independently, using its own queries.

For each idea, verify that the first-hand source describes the same user and occasion. Look for a stronger alternative, the reason to keep the existing workflow, any missed sponsor requirement and dependencies that break the schedule. Play through the first-use sequence from the evidence and name the exact moment of value. Judge whether the user would plausibly switch and whether the proposed moment actually follows from the experience. Treat editorials and predicted reactions as hypotheses. Cite URLs and observations.

Write `evaluation/idea-cross-check.md`. Give each independently assessed candidate a `## Idea A` section (use the supplied ID) and a `- Verdict: supported`, `- Verdict: needs validation`, or `- Verdict: contradicted` field. Include a source, the strongest counterevidence, and what would change the verdict. If none advances, include a `## Search and rejections` section with public links and the most promising remaining lead or why searching further has low value. Record the model and time budget. The human makes the final choice.
