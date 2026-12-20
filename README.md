# MeLearning
Practice a Turkish shop conversation offline, save phrases and review with FSRS. This development build stores progress locally. Export from Profile before clearing storage.

Use Node 22.21.0 and run npm ci then npm run dev. For offline testing run npm run build then npm run preview. Tests use npm test and npm run e2e with Chromium and WebKit installed via npx playwright install chromium webkit and preview stopped. See LEDGER.md for coverage and remaining work.

## Turkish audio
The 288 MP3 files are synthetic speech from the original text for this project. They use eSpeak NG Turkish (tr), via espeakng-loader 0.2.4 and lameenc 1.9.0. No engine binaries are shipped. This is a single synthetic voice. The text labels identify turns. Naturalness and pronunciation review are pending. See https://github.com/espeak-ng/espeak-ng/blob/master/docs/languages.md for supported languages.

npm run audit:content verifies each SHA-256 digest and builds the starter files and per-unit packs. The original clips are preserved. The incremental script only adds missing lines from content/extension.txt. After building the content packs, use a separate Python 3.12 environment, install espeakng-loader==0.2.4 and lameenc==1.9.0, run python voice.py and rerun npm run build. The voice manifest associates each exact spoken line with its MP3 digest. Re-rendering can change waveform hashes. Check every new file before publishing. The recorder holds a temporary blob URL and stops its stream on exit. There is no microphone upload endpoint.

## Study flow
Choose a time budget on Today. Download a unit from Learn before going offline. An independent recall answer opens a new writing challenge seven study dates later, even if the original answer needed work. Choose a replay day under Profile to show a shortcut on Today. Profile also lets you compare answers on other days. The model is one possible response. An exact match is not a proficiency rating.

A1 has 20 units and A2 has 14. Both preview bands have six each. Each draft unit contains three lessons, three delayed challenges, a branching scene and a listening passage. The vocabulary library includes 636 A1 words and expressions. Switch the interface in Profile → Study preferences. The English or Arabic explanation preference is separate. Monitoring link availability with npm run links is separate from editorial review. See [sources](SOURCES.md), [release checks](RELEASE.md), [account setup](ACCOUNT.md) and the [implementation ledger](LEDGER.md).

## Using the new practice tools

- From Learn, filter by band and open a unit. Add its deck to get the three phrases with separate prompts. Sound off hides listening prompts. In Cards, expand Manage cards, open a note and choose Review formats. A gap needs an exact substring in Hidden text.
- Use Today to log a phrase you have used, then follow the link to record the reply. No translation is required. Cards tagged heard appear in Practice for self-review. These are personal notes and can sync with a connected account.
- To practise an error, open the repair link on Today and expand the phrase. The notebook shows the last attempt and a short drill. The three-minute label is an estimate. A worked example appears after two misses. Guided corrections are recorded separately from unaided matches.
- The operating system’s reduced-motion setting disables interface animations. In Learn, switching back to the tab returns to the lab if it was open. Tap Learn again for the library.

## Swipe review and I learn

Open Cards and drag the card left for **I know** (Good) or right for **I learn** (Again plus a saved reference in the I learn folder). Both actions have visible buttons. The precise four ratings are available after Reveal. Undo reverses the last scheduled decision and its folder addition. A later Good rating keeps a saved card available until you remove it yourself.

The folder is for voluntary practice at any time. Start a round or select one card. Left finishes that prompt for this round. Right puts it in a retry list for the end. Neither action changes a review interval or earns scheduled review credit. Remove only removes the reference. Deleted and suspended notes stay out of the folder until restored.

Choose **+ New** for a custom prompt, Turkish answer, deck and optional example. The checkbox adds the same card to I learn. The original stays in its deck. JSON backup preserves membership, while CSV exports only the fields listed in the import tool.

## Daily practice

Start at /today. Choose a time budget in Study plan and use Start today’s session. The itinerary stays on this device. Use the session link to return, skip or move forward. An activity estimate is a suggestion. Moving forward does not mark an exercise correct. The original two-minute Quick route remains available.

In Learn, use Grammar Academy for a form, a practical sentence and a new one-week challenge. Use Vocabulary Library to look up a headword, inflection or phrase, add a note, or send a reference to I Learn. Personal notes use cards and can enter scheduled review. In Practice, Listen and write uses the existing recordings. Download the unit first for offline playback. During a conversation you can rehearse an answer before choosing an intention and save lines afterwards.

Profile includes separate explanation preferences, progress evidence, privacy information and JSON backup preview. Use a fresh guest browser for a complete restore. In a nonempty guest profile only missing cards and their histories can be imported. Matching identifiers keep their existing data. Sign-in credentials and recordings are outside this backup.

See [the current report](MVP_REPORT.md), [implementation gates](MVP_PLAN.md), [architecture](ARCHITECTURE.md) and [curriculum map](CURRICULUM.md). Run node preview.mjs after the production build with port 4173 free to refresh the [study previews](previews/study).

## Grammar Academy

Open /grammar from Learn. Start with Foundations or search across the Turkish, English and Arabic reference book. Switch explanation language independently on a topic. The Grammar lab offers noun and verb builders, and exercise history drives revision suggestions. See [implementation report](GRAMMAR_REPORT.md), [coverage](GRAMMAR_COVERAGE.md) and [research](GRAMMAR_RESEARCH.md). Text and examples are editorial drafts.

Run npm run audit:content to regenerate the book. Use npm run check, npm run test:account and npm run e2e -- --workers=2 for verification. Run node grammar-preview.mjs after a normal production build to refresh Academy screenshots.

Run node grammar-offline.mjs against the local production build to check all 100 topic pages in an offline Arabic profile at phone width.

## Daily sessions and review

Open Today for the time-budgeted itinerary. The small scene card opens the existing shop, including its saved answer. Next activity moves forward without awarding credit. Use Skip for items you intentionally leave out. The flame links to Profile progress. Change appearance in Profile → Settings → Dark theme.

Practice → Weak areas shows recurring, structured mistakes. Try the case-ending drill and return the following day for a new prompt. In Conversation studio, choose Listen first, try your own reply and compare it with the branching options. Shadow this line uses the local recorder. New dialogues may require a local Turkish voice or the transcript. Save phrase adds a Studio card to I Learn.

See [the release notes](SESSION_REPORT.md) for test evidence and limitations.

## Targeted practice and reading

Open Practice → Weak areas → Choose a practice topic. Complete three prompts and return on a later study day for a fresh prompt. Advanced grammar articles include expandable reading tasks with English or Arabic explanations. See [the review packet](EDUCATOR_REVIEW.md) for the full list.

Run `node locale-audit.mjs --inventory` for the translation inventory. After a standard production build, run `node locale-screens.mjs` with Playwright Chromium installed and port 4180 free to check offline Arabic and Turkish layouts.
