# MeLearning study release assessment

## Executive summary

Development build. The existing offline app gained a connected study workflow, stronger recovery checks and additional original Turkish material. It is suitable for continued local testing. The editorial and deployment gates in [RELEASE.md](RELEASE.md) remain open. No production deployment was performed.

## Initial condition

The starting point was cdeec78, with 24 draft units, 72 lessons, six studio scenarios, 200 synthetic recordings, FSRS, guest and optional account support. The local ignored SPEC.md was available. The initial audit found no failing baseline assertions. It did find paths where incomplete downloads could look complete, old progress patterns could ignore larger unit numbers, malformed backups could pass validation and audio work could outlive navigation.

## Features and improvements

- Today builds a deterministic, time-budgeted itinerary with unfinished work, due cards, weak forms, delayed tasks, local availability and a lighter return after a gap. Start, skip, replace unavailable work, resume and end early. The itinerary is advisory. Progress requires actual learning events.
- Learn offers Grammar Academy, example-based suffix comparisons and a conjugation explorer. Vocabulary search covers Turkish, English and Arabic. Personal notes, favourites, I Learn and duplicate handling use the card collection. The library starts with 908 rows including 636 distinct A1 vocabulary items, 138 phrases and 134 form and root rows. Some roots recur.
- Practice offers 138 synthetic dictations and 21 branching studio scenarios with four routes each. Learners can try their own wording before choosing an intention, switch roles and save phrases. The optional tutor accepts an English or Arabic explanation preference. No live inference was purchased.
- Cards retains both swipe directions, precise ratings, FSRS and independent folder rounds. The summary counts effective ratings during the visit. Profile now explains evidence, offers backup previews, and links to the in-app privacy page.
- The navigation includes all five destinations. The interface gained localised labels and separate explanation preferences. Upper bands are presented as previews.

## Defects and data handling

Download labels require the unit manifest and each audio asset. Saving supports progress, cancellation and retry. Learn shows estimated free space and can request persistent storage. The browser can decline. Backups are still necessary. Push reminders use a cached language code and default to English if unavailable. Audio requests are invalidated on navigation, mute and backgrounding. The microphone waiting state recovers from a hidden page. Answer comparison handles trailing spaces after punctuation and historical lesson IDs with multiple digits. Failed current writes roll back optimistic state.

JSON v1 exports include a timestamp. Fresh-profile recovery validates records before transactional import. Existing guest profiles can add absent card identifiers without replacing matching records. Conflicting event histories are not merged by that mode. No destructive restore option is exposed. The private backup includes personal answers and notes. The additive defaults, partitioning and rollback path are described in [ARCHITECTURE.md](ARCHITECTURE.md) and [ACCOUNT.md](ACCOUNT.md).

## Curriculum and editorial scope

See [CURRICULUM.md](CURRICULUM.md) and [SOURCES.md](SOURCES.md). The original 72 lessons and 200 recordings remain. Fourteen A1 and eight A2 supplementary topics cover 67 forms with English and Arabic support. Each has a situation, an accepted alternative and a different one-week task. The supplemental exercises are not counted as complete units. Added 22 units and 88 recordings. A1 now has 20 units and 60 lessons. A2 has 14 units and 42 lessons. The two preview levels each have six units and 18 lessons. The audit checks pinned original packs, 636 distinct A1 vocabulary entries, 746 interface and course dictionary entries and 324 activity prompts in Arabic and Turkish. The independent explanation setting offers English or Arabic. Course translations and notes intentionally display both. These counts measure material available for review, without CEFR certification. B1/B2, translation, dialogue naturalness, audio quality and pedagogical order require editorial review.

## Security and accessibility

The local PostgreSQL test exercises owner isolation, deduplication, quota enforcement and deletion cascades. Fourteen concurrent calls received ten grants. The server validates tutor language and keeps secrets server-side. Hosting configuration adds frame, MIME, referrer and permissions headers. npm audit reported zero findings at baseline. This is neither a penetration test nor third-party certification.

Automated axe coverage includes the original eight routes plus the Academy index, a grammar exercise, vocabulary and dictation in both themes. The small-screen suite checks five destinations plus grammar and vocabulary at 320 px in English, Arabic and Turkish. Passing layout checks does not establish translation completeness or full WCAG conformance. Physical keyboard, VoiceOver and real phone use remain manual checks.

## Performance

The expanded build has a 726.25 kB entry (259.55 kB gzip), a 156.85 kB Academy chunk (41.81 kB gzip) and a 134-file precache of 4,047 KiB. The size warning remains.

Earlier benchmark. Vite reported an entry bundle of 522.28 kB (182.90 kB gzip) before and 552.18 kB (193.99 kB gzip) after. The new study controls, scenarios, recovery and supporting data increase the entry cost. The separate Academy chunk is 58.20 kB (20.45 kB gzip). The existing warning for a chunk above 500 kB persists. Workbox precaches 134 files, about 3,780 KiB.

Local development candidate before the final sibling-key and streak-label fixes. Chromium, fresh context, 390 × 844, localhost without throttling. Three runs per page with node performance.mjs. The archive was run from its own directory on the original routes. Other test activity may influence timings.

| Page | Baseline median LCP | New median LCP | Largest sum of early layout shifts |
| --- | ---: | ---: | ---: |
| Today | 416 ms | 488 ms | 0.00081 |
| Learn | 380 ms | 388 ms | 0.00090 |
| Grammar topic | — | 528 ms | 0.06455 |
| Vocabulary | — | 508 ms | 0.00427 |

The expanded curriculum build was measured separately under the same local settings. Three runs per route gave median LCP of 316 ms for Today, 296 ms for Learn, 468 ms for Grammar and 480 ms for Vocabulary. The largest early shift sum across these runs was 0.00395 rounded up.

The shift sum is a short smoke measurement, not a field CLS score. Field LCP, INP and CLS have not been measured.

## Automated verification

Node 22.21.0. Clean baseline commands below passed. The guest suite was repeated against the original archive after the account harness rebuilt during editing. One temporary preview port collision was resolved by waiting for the previous preview process to finish.

| Command | Baseline |
| --- | --- |
| `npm ci` | 389 packages installed |
| `npm run audit:content` | Passed |
| `npm run lint` | Passed |
| `npm run typecheck` | Passed |
| `npm test` | Passed |
| `npm run build` | Passed with bundler warnings |
| `npm run integration` | Passed |
| `npm run test:account` | Two simulated account cases passed |
| `npm run e2e -- --workers=2` | 54 passed, two intentional mock-only skips |
| `npm audit --json` | Zero reported vulnerabilities |

During development, npm run e2e -- study.spec.ts a11y.spec.ts --workers=2 passed ten targeted cases. An intermediate full browser run passed 62 guest cases with two intentional skips. The quota cleanup test initially had a SQL quoting error. The corrected integration run passed. A preview label selector was fixed and the capture rerun. An expanded interim run reported four failures across two engines. Distinct React keys corrected duplicate grammar forms. After the intentional Arabic translation, the streak assertion was updated to require the Arabic one-day count.

### Latest verification

| Command | Outcome |
| --- | --- |
| npm run check | Content generation, lint, type checking, tests and production build passed |
| npm run integration | Temporary PostgreSQL migrations, RLS, idempotency, concurrency and deletion passed |
| npm run e2e -- --workers=2 | 76 guest tests passed on Chromium and WebKit in 4.9 minutes. Two account-only cases intentionally skipped |
| npm run test:account | Both simulated account tests passed. Standard production bundle restored |
| node preview.mjs | 35 [screenshots](previews/study) generated. Selected phone and Arabic screens visually inspected |
| node performance.mjs | Three local samples for four routes. Results above |

The expanded tests exercise A2-14 offline in both Arabic and Turkish through writing, saving and reloading. They also check course search after a language change and storage persistence refusal and retry. A WebKit reload exposed session progress appearing before its local transaction committed. Session and language transitions now wait for storage. Twelve repeated interruption and language checks passed before the full run.

The final browser suite includes interrupted drafts, a simulated cache quota failure, missing audio detection, non-destructive v1 card import, complete fresh-profile restore, a simulated week of elapsed time, axe checks and small-screen checks in three languages. All checks above are local. The device and hosted checks are outstanding.

## Release decision

Outstanding engineering work includes broader language coverage across legacy UI and error states, deeper grammar and vocabulary content, more specific feedback for unseen free-form answers, real-device storage persistence and quota-pressure verification, expanded scheduling evidence across devices, and live performance testing. Session summaries cover the new study events and review attempts, not every historic interaction. Recall feedback compares Turkish letters, word order, omitted words and apostrophes against known answers. Open responses outside accepted variants are self-assessed. Speech is synthetic and no pronunciation score is claimed.

No physical devices or hosted providers were verified in this pass. See [release and rollback instructions](RELEASE.md) for manual checks, the local-only Vite build, server-only credentials and staging configuration. Use npm ci and npm run build, publish dist only after authorisation and retain the last tested deployment. Rehearse recovery on a separate project. Keep promotion blocked pending the listed checks.

## Subsequent Grammar Academy release candidate

See [the separate Academy report](GRAMMAR_REPORT.md) for the added curriculum, research, browser results, tool boundaries and unresolved editorial work. The earlier measurements above describe the previous build.

## Session release supplement

See [SESSION_REPORT.md](SESSION_REPORT.md) for the adaptive itinerary, shared streak, targeted practice, studio and browser verification. Prior browser counts above are historical.
