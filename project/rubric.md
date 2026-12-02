# Rubric: Zyrelyx Global AI Hackathon

Source pages are in project/devpost/. Quote the rules when the wording matters. Do not paraphrase a requirement into something easier.

## Hackathon

Zyrelyx Global AI Hackathon — "Architect, deploy, and scale next generation AI agents and autonomous SaaS" (https://zyrelyx-global-ai-hackathon.devpost.com/). Host: Zyrelyx (organizer; contact zyrelyx@gmail.com); no third-party sponsors are named. Online, public, 7-day sprint (Dec 1–7, 2026), $15,000 prize pool, one cash prize, one winner, 273 registered participants at intake. Themes: Machine Learning/AI, Open Ended, Web. The ask, in the organizer's words: turn "real technical ideas into working, inspectable software within a single focused week" — AI agents, multi-agent orchestration systems, or practical AI-powered applications.

## Deadline and time budget

- Deadline: Dec 7, 2026 @ 10:30am IST → `2026-12-07T10:30:00+05:30` (= 2026-12-07 05:00 UTC). IST reads as India Standard Time per the organizer's India-based listing; the safe internal cutoff is 05:00 UTC on Dec 7.
- Judging window: Dec 8–12, 2026; winners announced Dec 13, 2026.
- Days left today (Wed Dec 2, 2026, 06:36 UTC): about 5 days to the deadline.
- Feature freeze (deadline minus 3 days): Dec 4, 2026 @ 10:30am IST — roughly 2 days of build time from now.
- Video recording (deadline minus 2 days): Dec 5, 2026 @ 10:30am IST — the video must be shot against the frozen build.
- Scope note: the calendar allows 5 days but only ~2 to feature freeze. Plan one small, deep, deployed slice; do not plan breadth.

## Eligibility

- Devpost eligibility block: "Above legal age of majority in country of residence"; the block also lists "Students only". The rules text itself never mentions students — the flag conflicts with the age-of-majority line and must be treated as unresolved. STATE.md records `human_confirmed_eligible: yes`; if any team member is not a student, email the organizer before submitting.
- "Companies/professional organizations excluded from participation."
- "All countries/territories, excluding standard exceptions" (Devpost's standard exclusions: US-embargoed regions such as Cuba, Iran, North Korea, Syria, Crimea).
- Team: "Participants may compete individually or in teams of up to 4 members. Each participant may belong to only one team and contribute to one submitted project. Teams may form before or during Round 1, and all team members must be registered on the Devpost submission."
- New-work rule (cutoff Dec 1, 2026): "All core application code, prompts/agent logic, and creative work submitted for this hackathon must be developed during the Dec 1 – Dec 7, 2026 sprint window." Existing open-source libraries, frameworks, public APIs, pre-trained foundation models and starter templates are allowed "provided all third-party components and external code are properly credited and disclosed in your repository and submission."
- The human must confirm every item above before submission; this is already recorded in STATE.md.

## Tracks / categories

- No formal tracks or categories. One open theme: "designing, building, and deploying AI agents, multi-agent orchestration systems, and practical AI-powered applications."
- One round only: "Round 1 — Open Global Sprint (Dec 1 – Dec 7, 2026)"; all building and submissions happen inside that window.
- One prize: "$ 15,000 in cash", 1 winner. No student track, no runner-up tiers.

## Judging criteria

Published evaluation rubric (the Prizes tab still shows "Judging Criteria: Will be finalized soon" — treat the published weighted rubric below as authoritative, and re-check Devpost updates before finalizing):

- Technical Architecture & Engineering Depth (35%) — system design quality, code cleanliness and modularity, effective orchestration of AI models/APIs/data layers, error handling, production readiness. Judge's question: is this engineered like production software rather than a demo script?
- Innovation & Originality (25%) — freshness of the idea or technical approach, differentiation from generic wrappers, creative problem-solving. Judge's question: is this more than a thin wrapper over an LLM API?
- Real-World Utility & Scalability (25%) — practical relevance to real users or workflows, performance behavior under realistic inputs, scalability potential. Judge's question: does a real user get a concrete workflow bottleneck removed, and does it hold up under realistic input?
- Execution & Demo Clarity (15%) — working end-to-end prototype functionality, accurate documentation, clear and well-paced walkthrough video. Judge's question: does it actually run end-to-end, and can a stranger see that quickly?

Organizer's "What Makes a Strong Build" (their own hints, paraphrased closely): a live deployment paired with clean source code beats unverified claims or mockups; effective prompt/agent design with structured outputs, retrieval or tool calling where warranted, and clear handling of failures, rate limits and edge cases; solutions that solve a concrete workflow bottleneck or real user problem; a concise architecture explanation plus a focused video demo showing the system actually running.

## Required artifacts

- Live deployment: judges review "codebases, live deployments, and demo videos". Resources: "Test your live link in an incognito/private browser window to catch missing auth bypasses or CORS issues", hosted where judges get reliable access.
- Public repository: "Confirm your GitHub/GitLab repo is public (not private) and includes a working README.md."
- Demo video on YouTube or Vimeo: "Confirm your YouTube/Vimeo video is Public or Unlisted (not Private) and stays within the 2–4 minute target."
- Credit and disclosure: all third-party components and external code "properly credited and disclosed in your repository and submission" (from the Original Sprint Work rule).
- Devpost submission: the complete submission with all required links and media published before the deadline ("Incomplete submissions or entries missing required links/media after the deadline may be disqualified").
- Repo hygiene we additionally hold ourselves to: an open-source LICENSE at the repo root and a working README (also our `required_paths` in project/config.json).

## Sponsor requirements

None. The host names no sponsor product that must be used or shown. The resources page lists common stacks (Next.js, React, TypeScript, Tailwind CSS, Python, FastAPI, LangGraph, Node.js, REST/GraphQL/MCP; PostgreSQL incl. pgvector, SQLite, Redis, Supabase; Vercel, Railway, Render, Fly.io, AWS, GCP, Hugging Face Spaces) purely as suggestions — no proof-of-use requirement exists, so `sponsor_tech` stays empty and no sponsor write-up is owed.

## Video requirements

- Length: 2–4 minutes target → `video_max_seconds` is 240 in project/config.json.
- Host: YouTube or Vimeo, "Public or Unlisted (not Private)" — a Private video is treated as missing media.
- Content: "a focused video demo that shows the system actually running" — a technical walkthrough of the live build; pacing is explicitly part of the 15% Execution & Demo Clarity criterion.
- No music/trademark rules are stated; use original or properly licensed material regardless.

## Disqualifiers

- "Plagiarism, submitting pre-existing commercial products as new sprint builds, fabricating demo results or metrics, tampering with submissions, or harassing others will result in immediate disqualification." Note the exact phrase "fabricating demo results or metrics": every number we show must be measured and reproducible.
- "Incomplete submissions or entries missing required links/media after the deadline may be disqualified."
- Core work started before Dec 1, 2026 breaches the Original Sprint Work rule.
- Excluded entrants: companies and professional organizations; residents of the standard-exception countries; anyone not meeting the eligibility block (age of majority; the "Students only" flag above).
- Belonging to more than one team or contributing to more than one submitted project breaks the team rule.

## Bonus / side prizes

None. The prize section lists exactly one prize — $15,000 in cash, 1 winner. No blog-post, social-post, hashtag or startup/student-proof bonuses exist. If the organizers post updates (the Updates tab is empty so far), re-check this section.

## Chosen track

We target the single open track — a deployed, inspectable AI-agent product that removes one concrete workflow bottleneck for one clear user — because 60% of the score sits in Technical Architecture (35%) plus Real-World Utility (25%), and the organizer explicitly says end-to-end execution beats breadth. Strategy: one real workflow, model orchestration with structured outputs, visible error and edge-case handling, and a live judge-accessible deployment with a clean public repo — the "generic wrapper" look is named as a negative in the Innovation criterion (25%). Judges are still being recruited, so the published rubric text is the only signal: this panel ("practicing engineers, AI researchers, and technical leaders") rewards architecture, reliability and real-world usability.

This is the event's first edition — no past winners exist for this hackathon (organizer's first event; judges "Looking for judges" at intake). Patterns from comparable AI-agent hackathons (AI Agents Hackathon, The Great Agent Hackathon, AgentHacks, TreeHacks agent tracks):

- Winners shipped one working end-to-end agent on a real workflow, not a many-feature shell.
- Robustness won it: agents that plan, act, verify and visibly handle failures beat polished but brittle demos.
- A live judge-accessible deployment plus a clean public repo was the entry bar, not the differentiator.
- Depth on one concrete use case with real data beat shallow "does everything" entries.
- A clear demo arc (problem → live use → how it works) outperformed both raw visual polish and pure tech talks.
