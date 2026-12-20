# Grammar Academy implementation report

## Entry points and scope

Open Learn → Grammar Academy at `/grammar`. Use the topic links directly, for example `/grammar/booklocative`, `/grammar/bookrelative` or `/grammar/bookediting`. Earlier routes such as `/grammar/place` remain available. The previous 22 application-based drills and their history remain separate from the following counts.

| Level | Pages | Translated examples including recall | Practice stages |
| --- | ---: | ---: | ---: |
| Foundations | 8 | 24 | 48 |
| A1 | 30 | 90 | 180 |
| A2 | 19 | 57 | 114 |
| B1 | 18 | 54 | 108 |
| B2 | 11 | 33 | 66 |
| C1 | 8 | 24 | 48 |
| C2 | 6 | 18 | 36 |
| Total | 100 | 300 | 600 |

There are 299 distinct Turkish strings across the 300 example records.

Each page uses two visible examples, a separate recall model and a correction. Six activities reuse this material. They cover recognition, gap filling, correction, independent translation, reconstruction and self-assessed production. Six custom gap challenges use new forms. Another 52 annotated rows illustrate contrasts, alphabet groups, stress, irregular stems and short passages. Counts refer to records and activity slots, with some repeated phrases across contexts.

## Research and editorial status

The [research register](GRAMMAR_RESEARCH.md) documents 26 consulted sources including Türkiye Maarif Vakfı, Yunus Emre Enstitüsü, TDK, Council of Europe descriptors, Cambridge summaries, academic work on stress, Turkish evidentiality and errors in Arabic-speaking learner writing, and English and Arabic learning resources. The [coverage matrix](GRAMMAR_COVERAGE.md) maps terms, dependencies, sources and editorial state. The assignment’s A1–C2 bands indicate suggested study progression.

**Draft content with structural validation.** Source checks cover selected rules and placement. In a second pass, correction targets were checked against all 100 contrasts, including corrections to two-way harmony, hypothetical statements and immediate succession. Additional examples and corrections address final consonants, case selection, negation scope and reported information. The examples, Arabic translations, contextual meanings and generated paradigms have no qualified educator sign-off.

## Tools and integration

- Explore 18 nouns, the last vowel, two-way and four-way choices, plural, first-person plural possession and seven case or relation options. Lexical alternate stems cover softening, vowel loss and loanword behaviour. The initial harmony display describes the root. The builder recomputes harmony after each operation.
- Conjugate 30 verbs across five tense families and six persons. Switch polarity and question mode, choose a table cell and compare segmented output with English and Arabic glosses. The sentence builder practises a neutral message with yazmak and selectable time, location, object, person, polarity and question.
- Compare topics side by side, reveal annotated examples and practise rows. Playback uses the existing audio path with a local Turkish speech fallback where available. No new commercial recordings, inference services or external assets are required.
- Reading alone earns no mastery. One unassisted matching translation counts as independent evidence. A second independent success on another date counts toward retained status. A miss makes the topic eligible for Today. Repeat attempts on the same day are guided. Self-assessment earns no automatic credit.
- The previous local exercise store preserves the active draft. Account study events carry answers, bookmark changes and saved notes through the existing owner-scoped queue. JSON exports include those events. Example cards reuse the vocabulary, I Learn and FSRS paths. The app shell caches the Academy assets automatically after installation. Individual course audio packs keep their own download controls.

## Files and verification

- `Academy.tsx`, `Daily.tsx`, `GrammarBook.tsx`, `GrammarLab.tsx`, `book.css` and `morphology.ts` implement routing, practice, recommendations, tools and presentation.
- `content/grammar.txt`, `content/recall.txt`, `content/grammar-gaps.json`, `content/grammar-tables.txt` and `grammarSources.json` supply content. `packs.mjs` invokes `grammar-build.mjs` to check and generate `grammarBook.json` and the matrix.
- `package.json`, `grammar-tests.mjs`, `grammar.spec.ts` and `account.spec.ts` add validation, browser and account coverage. `grammar-preview.mjs` captures six [screenshots](previews/grammar). Documentation changes include the register, matrix, this report, README, architecture, release assessment and ledger.

## Local verification

- npm run check passed content generation, type checking, lint, nine Node test groups and the production build. The morphology suite checks fixed answers and exercises the shape of all 504 noun and 3,600 verb combinations. This is not individual linguistic validation.
- npm run integration passed the disposable PostgreSQL checks. npm run test:account passed in both engines including cross-session bookmark and note recovery and separate-account isolation.
- node grammar-offline.mjs loaded all 100 pages offline in an Arabic Chromium profile at 375 × 812 in dark mode. It checked route targets, headings, width, direction, examples, six controls per topic and page errors.
- npm run e2e -- --workers=2 passed 82 guest tests across Chromium and WebKit in 5.6 minutes. The two account-only cases were skipped in the guest build and passed separately. The six new Academy cases include accessibility checks, offline drafts, alternate answers, saving to I Learn, content search and sentence building.
- node grammar-preview.mjs captured the [desktop roadmap](previews/grammar/desktop-grammar.png), [phone roadmap](previews/grammar/phone-grammar.png) and [Arabic topic](previews/grammar/arabic-booklocative.png) alongside three other views. Desktop navigation clearance was corrected after visual inspection. Local Chromium measurements over three runs gave median LCP of 296 ms for Today, 308 ms for Learn, 488 ms for the legacy place drill and 488 ms for Vocabulary. No hosted field metrics are claimed.
- The main bundle is 726.48 kB, 259.73 kB gzip. The lazy Academy chunk, shared with vocabulary and listening, is 363.50 kB, 100.21 kB gzip. The existing main chunk size warning remains. Workbox precaches 135 entries totalling about 4,253 KiB.

## Remaining limitations

Related concepts sometimes share a lesson. Longer advanced texts, more natural alternatives, less frequent derivations, full verb government, dialect coverage and recorded pronunciation drills need further work. Morphology is deliberately restricted to the documented combinations. Generated meanings are glosses with a default reading, including a masculine singular reading in Arabic. They cannot resolve every pragmatic distinction. Recognition uses an intended model and its distractor. A mismatch can represent another valid reading. Open-ended writing requires a learner comparison.

The app uses the existing two explanation languages. Turkish appears in terminology, examples, tools and interface labels. Some shorter explanations would benefit from further scaffolding. Search covers the new book and its related titles, with the legacy drill finder retained separately. Browser checks use emulated viewports. Physical iPhone installation, native voice quality, live account services and external editorial review remain unverified. There was no production deployment.

## Session release supplement

The 100-topic inventory remains unchanged. Locative and conjunction notes contrast attached place endings with additive da and de. Professional register now contrasts two request forms and their case patterns. See GRAMMAR_RESEARCH.md for the TDK check. The three locative repair prompts and next-day challenge are additional practice outside the 600 roadmap slots. All additions remain drafts.

## Supplementary practice

Nine topic sets contain 36 prompts including four listening items using bundled synthetic audio. Six additional guided readings focus on academic language, ambiguity, implicit meaning, register, editing and presupposition. They supplement the existing 100 articles and give feedback without awarding streak credit. These drafts await [educator review](EDUCATOR_REVIEW.md).
