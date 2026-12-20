# Study architecture

The React shell in main.tsx combines existing defaults with the selected Dexie profile. Navigation keeps React Router and explicit Vercel deep-link rewrites. Academy.tsx loads on demand with the generated study.json. A small related.json links lessons without importing the full library into the entry point. Workbox precaches the application chunks. Per-unit JSON and MP3 resources retain their original URLs.

study.ts owns deterministic planning, search folding, answer evaluation, typed study event interpretation and evidence. Search may fold Turkish letters for discovery. Answer comparison preserves those distinctions. The new event action records a stable exercise ID, outcome, assistance state and comparison category. Existing progress readers continue handling older actions. Daily.tsx selects available activities, shows the current itinerary and summarises recorded work. Schedule computation is delegated to reviews.ts.

Recovery.tsx handles the preview and transactional restore. backup.ts validates v1 data against defaults and the merge rules. Older profiles get an empty itinerary, no exercise drafts and an English explanation preference. New fields are additive. No database version, pack ID or review key changes. Device-local plans and drafts are excluded from ordinary account deltas. Backups are private user data. Never publish a real export as a test fixture.

## Course updates and language selection

Run npm run audit:content after editing course material. packs.mjs keeps the first six units in each band tied to the hashes in content/v1.json. It adds the units in content/extension.txt and generates catalog.json, study.json and lessonExtras.json. The last file connects dialogue variants and delayed tasks to lesson IDs so inserting units cannot move old tasks onto the wrong lesson. Each unit has four audio assets. content/words.txt supplies additional vocabulary. The MP3 source files live in audio-source and builds populate the ignored public/course directory.

Locale.ts resolves interface text against interface.json. activity.ts resolves authored prompts against lessonLanguage.json. Both maps use the English source as the lookup key and store Arabic followed by Turkish. When changing a prompt, update the translation in the same edit. Keep keys and answer choices stable across language switches. Setup.tsx also retains earlier label sets. The lesson and grammar explanation setting is separate from the interface locale. The service worker stores only the most recent notification language in the study-preferences cache, shared by the browser profile. It defaults to English when unavailable.

Persistence is optional and requested only after a learner chooses it under Learn. A grant does not protect against deliberate site-data removal. The browser space estimate is for the origin and can change between visits.

## Grammar book

The existing lazy Academy route recognises book-prefixed topic slugs. The prefix and lower-case identifiers keep saved planner paths compatible with the session validator. The roadmap, search and comparison tool consume generated grammarBook.json. GrammarLab uses closed lexical tables in morphology.ts. The same Workbox precache that stores the shell stores this chunk, with no network lookup for grammar.

To add a topic, insert a row under the intended level in content/grammar.txt. Supply a stable ID, trilingual titles, two explanations, two segmented examples, an erroneous form and a bilingual contrast. The correction defaults to example one. Register second-example corrections and comparison pairs in grammar-build.mjs. Add the matching independent prompt and accepted alternatives to content/recall.txt. Optional tables and custom gaps use the same topic ID. Run npm run audit:content, examine GRAMMAR_COVERAGE.md and update explicit count tests when expanding the inventory. Do not rename shipped topic IDs.

Attempt actions use study plus slug, result, support mode and exercise kind. Notes and bookmark events use the same event log and sync queue. The latest value by event time wins. The active response draft is device-local and included in backups. Profile, Today, cards and recovery require no second database.

## Shared study history

Learning.tsx subscribes to Dexie liveQuery after boot selects the guest or signed-in database. One subscription supplies the header, Daily, Academy and Profile. The existing study clock refreshes at focus, on visibility changes and every 30 seconds. Calendar calculations use recorded local dates and the configured zone. Invalid dates and future rows cannot extend the displayed streak. No counter, storage key or database migration was introduced.

Step.since and Step.outcome are optional local session data validated on import. Existing steps are readable. The session remains excluded from cloud deltas. Navigation and skips never write recall events. Practised means that matching activity evidence exists during the current step, including incorrect attempts. The recap reads submitted events within the session window, which can also include extra practice done outside the itinerary. It does not measure time on task.

Route chunks and supplemental lesson data remain in the offline shell. First install claims open tabs on activation. A newer worker still waits for the prior clients to close. The heading observer handles deferred route titles, anchors and keyboard focus and disconnects after use or route change.
