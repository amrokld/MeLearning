# MeLearning • Today and learning release

## Product changes

- P0 • Today now has one primary session action. The ordered plan uses saved goals, estimated review speed, budget, course progress, recurring errors, delayed writing and available offline packs. Returning to Today shows the current step and estimated time left. A failed save leaves the session in place. Skip and Next create no learning credit. The recap separates matched independent answers, guided attempts, review events, retries and skips. The smaller electronics card opens the original shop, which retains its separate theme switch.
- P0 • A shared live calendar powers the flame, Profile and planner. The flame opens Profile progress. The appearance setting is in Profile. The existing local study-day rules still require a completed lesson or scene, or three distinct attempted prompts. Duplicate and future dates do not extend the visible streak. Invalid dates are discarded before date arithmetic.
- P1 • Practice → Weak areas groups recurring structured errors. A later independent match retires earlier misses on that prompt. Free-form comparisons are excluded. The new locative drill offers three prompts and a next-day follow-up. The drill keyboard inserts Turkish characters at the selection. The app distinguishes location, origin, vowel choice and consonant alternation in supported patterns. See [grammar changes](GRAMMAR_REPORT.md).
- P1 • Conversation Studio has 24 scenes, including new hotel, takeaway and job application branches. The three new scenes have 33 original Turkish lines with English and Arabic meanings. Learners can listen first, compare an independent answer, record a local imitation and save a phrase to I Learn. New lines use an available device voice or the transcript. The bundled audio inventory remains 288 synthetic clips.
- P2 • Profile → Weekly replay shows actual activity days, cards due and ranked topic ratios. It uses the first independent answer per prompt per day and requires at least two observations per topic. These ratios describe the sample only. Existing card search, tags, editing, deletion, CSV, JSON and quick practice remain available.

## Files and compatibility

- UI and state live in main.tsx, Daily.tsx, Learning.tsx, CalendarView.tsx, Replay.tsx, WeakAreas.tsx, session.css, interface.json and Icons.tsx.
- Learning content and logic live in Academy.tsx, study.ts, Studio.tsx, scenes.ts, dialogue.ts, content/grammar.txt and grammar-build.mjs. The builder regenerated grammarBook.json and GRAMMAR_COVERAGE.md.
- Storage and delivery changes affect progress.ts, backup.ts, merge.ts, Course.tsx, courseState.ts, packLoader.ts and vite.config.ts. No database migration, account schema, new streak key or changes to FSRS scheduling. Optional step fields retain compatibility with old plans. See [architecture](ARCHITECTURE.md).
- Tests include session.spec.ts, continuity.spec.ts, account.spec.ts, tests.mjs, the streak-backup.json fixture and updated theme navigation coverage. Use node today-preview.mjs for the current screens. Baseline captures used the same script against commit 2e44253.

## Screenshot evidence

| Screen | Original | Light | Dark | Arabic |
| --- | --- | --- | --- | --- |
| today | [Before](previews/session/before/light-today.png) | [light](previews/session/after/light-today.png) | [dark](previews/session/after/dark-today.png) | [ar](previews/session/after/ar-today.png) |
| active | [Before](previews/session/before/light-active.png) | [light](previews/session/after/light-active.png) | [dark](previews/session/after/dark-active.png) | [ar](previews/session/after/ar-active.png) |
| summary | [Before](previews/session/before/light-summary.png) | [light](previews/session/after/light-summary.png) | [dark](previews/session/after/dark-summary.png) | [ar](previews/session/after/ar-summary.png) |
| shop | [Before](previews/session/before/light-shop.png) | [light](previews/session/after/light-shop.png) | [dark](previews/session/after/dark-shop.png) | [ar](previews/session/after/ar-shop.png) |

Both [baseline](previews/session/before) and [updated](previews/session/after) sets contain twelve Chromium screenshots at 390 × 844. The summary intentionally finishes early with no answers to demonstrate zero credit.

## Release boundaries

- Physical iPhone installation, VoiceOver, real microphone and local voice quality, hosted sign-in, live sync and deletion, real push delivery and tutor providers are pending. See [manual gates](RELEASE.md). No live deployment.
- Educator review remains open. Grammar improvements cover selected topics. More advanced editing tasks, verified morphology exceptions, additional listening recordings and dedicated repair sets for other concepts remain future work. No claim of comprehensive Turkish coverage or assessment.
- Remaining engineering work includes exhaustive localization of legacy dynamic messages and errors, additional simultaneous multi-device edit and deletion tests, and longer standalone upgrade testing. Weekly evidence omits topics with too little data. The notebook reuses its existing context field for Studio and has no new source-lesson index. Time estimates refer to planned study, not measured weekly minutes.

## Verification • 2026-12-20

Node 22.21.0. The baseline npm ci and npm run check passed. Both original interruption tests passed. On the release build, npm run check passed content generation and audit, Biome, TypeScript, nine Node tests and the production build. npm run integration passed on disposable PostgreSQL. npm run test:account passed both simulated account tests and rebuilt the standard app. npm run e2e -- --workers=2 passed 96 cases in Chromium and WebKit with the two account-only cases skipped intentionally. Six consecutive WebKit repetitions of the offline dictation regression passed separately.

node grammar-offline.mjs verified 100 routes. node today-preview.mjs, node preview.mjs and node grammar-preview.mjs regenerated local captures. Visual inspection included Today, active sessions, the early-finish recap, RTL and the shop. Testing uncovered a hidden shop button label, a deferred page-title race, first-install offline chunk loading, feedback disappearing before it could be read and a second focus call interfering with dictation. Each was corrected before final verification.

## Local performance

Rebuilt 2e44253 separately using the same Node version and lockfile. Main JavaScript fell from 741.18 to 606.06 kB (18.2%), gzip from 264.88 to 217.23 kB. This falls short of the 20% target. Academy changed from 363.91 to 366.92 kB. The offline shell grew from 136 entries and about 4278 KiB to 149 entries and 4312 KiB. Vite still warns about the main chunk size.

Median largest contentful paint in milliseconds from node performance.mjs, three fresh 390 × 844 Chromium contexts per cell. The second pair ran back-to-back. These are variable local samples, not field data or proof of a universal speedup.

| Route | Baseline | Release | Paired baseline | Paired release |
| --- | ---: | ---: | ---: | ---: |
| Today | 360 | 396 | 404 | 332 |
| Learn | 364 | 532 | 484 | 416 |
| Grammar place | 556 | 632 | 588 | 564 |
| Vocabulary | 560 | 368 | 604 | 376 |

Reserving space for the deferred library reduced the Learn layout shift sum from about 0.384 during development to below 0.0003 in all final samples. Vocabulary reached 0.0077 and remains an optimization opportunity.
