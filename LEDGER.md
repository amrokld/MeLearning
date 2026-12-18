# MeLearnig implementation ledger
Partial development checkpoint. SPEC.md is authoritative in full. Every item without evidence below remains open. Do not publish.
Run from this directory with Node 22.21.0
    npm ci
    npm run dev
    npm test
    npm run build
    npm run e2e
    npm run preview
Edge installed locally required for current Playwright config. Stop preview before e2e. Regenerate artwork with node brand.mjs. Vercel candidate settings are Vite, npm run build, dist. No authorized target. Do not deploy before SPEC sections 7–10 pass.

1 Partial. React strict TS, Vite, tokens, vector concepts and icons, illustrated shop, IndexedDB draft, device Turkish speech fallback, alternative intentions, easier prompt, transfer and next date. Inspected shop.png 390x844 light. Still need separate drafts per route, persist mode/help, distinguish independent recall, improve build tokens and self-check, test every path and tomorrow, finish onboarding/diagnostic, typography, logo review, navigation and localization. Root currently shows confirmation again after completion.
2 Partial. npm run build and npm run e2e passed on Edge 390x844. shop.spec.ts verifies real service worker offline reload with draft, one branch, transfer, Good review, offline reload, JSON export and fresh browser restore with expected due card. No account sync. Local snapshot is single guest only. Avoid sensitive notes. Events lack full replay payload. Mistake list only stores target separately from attempt. No per-pack download.
NEXT run npm run build then npm run e2e as baseline. Split main.tsx persistence into typed event/outbox module with stable IDs and account partitions. Implement SPEC 8 migrations, local Postgres RLS integration and two-device replay tests before multiplying content. PostgreSQL 18 CLI present, Docker absent. Add account OTP, migration, conflict and deletion tests. Finish download and repair path.
3 Partial. npm test passed Turkish casing, NFC, apostrophe, meaning distinction, four location forms and midnight. FSRS 5.4.2 retention .90 no fuzz, single production prompt, basic undo and capture. Draft lab and field notes. A1 A2 B1 B2 each 0/6 complete units, 0/18 complete lessons, 0 reviewed packs or recordings. See SOURCES.md. All course authoring, auditing, source verification, full planner, card management/CSV, practice formats, remaining conversations, stories, audio packs, recording and tutor outstanding per sections 4–6.
4 Partial. Manifest, shell precache, manual theme, basic guest calendar and Vercel route config only. Progress rules, reminders, push, privacy controls, accessible responsive UI audit, all requested screenshot sets and production infrastructure pending.
5 Open. Initial build JS ~123 kB gzip. Four moderate npm findings need triage. Chromium and WebKit download initiated, completion unverified. No WebKit or physical iPhone checks, cloud tests, CI, release rehearsal, cost verification, deployment or production URL. Follow every remaining release scenario in SPEC.md.

## Checkpoint 2
Public source authorized. Original private brief stays local. Production deployment pending. Build and npm test passed. Edge production tests 2/2 passed including offline JSON restore, dark theme persistence, independent lab/shop drafts, build mode and hint persistence. System theme sets first visit. Returning to root after completion now opens Today. Next implement Postgres event ingestion and RLS tests.

PostgreSQL 18 npm run integration passed in a fresh isolated cluster. RLS owner read, direct write denial, duplicate and conflicting retransmissions tested with simulated auth.uid(). No live auth yet.

## Checkpoint 3
npm test and build passed. npm run e2e passed 6/6 on Chromium and WebKit (install via npx playwright install chromium webkit). Offline tests wait for Undo as commit acknowledgement before reloading. Forced termination before acknowledgement may lose the last tap. Seven widths across seven routes checked for horizontal overflow only. Review history now includes compensation, scheduler version in outbox, device and prompt IDs, plus deterministic replay tests for duplicate, reverse order, future skew and undo. This does not yet provide end-to-end sync. Next connect authenticated client partitions to append_study and test account migration, then finish checkpoint 2 in SPEC section 9.

## Checkpoint 4
Conversation studio in Practice. Shop, bus stop, café, flat viewing, interview and first shift each have 3 turns, repair and changed conditions, role reversal, transcript toggle, replay and two endings. npm test traversed 24 paths. npm run build and npm run e2e passed 8/8 (Chromium and WebKit) with mid-conversation reload and two bus stop endings. Draft dialogue language review outstanding. Inspected dark 390px screenshot. Sticky answer area can overlap expanded help while scrolling. Curriculum totals unchanged. No deployment. Next priority from checkpoint 3 remains account isolation and transport.

## In progress after aea6674
Checked baseline and migration. No local Supabase environment file. Implementing account-partitioned storage, email code flow, verified outbox and browser transport tests. Live provider checks remain separate.
## Checkpoint 5
Account transport and local isolation. npm run integration passed PostgreSQL 18 ownership, account-switch, RLS and idempotency tests. npm run test:account passed 2/2 in Chromium and WebKit with intercepted local API and service workers blocked for interception. It covers email form, guest copy, lost acknowledgement, retry, fresh browser and second account. npm test, build and npm run e2e -- shop.spec.ts passed 8/8 with service workers. See ACCOUNT.md. Live Supabase, email, physical device, simultaneous edit conflict handling, deletion, guest clearing and disaster recovery unverified or outstanding. Guest copy retained. Next build reviewable draft content packs and runner.

## Course work
Added 24 draft units and 72 distinct Turkish targets with English and Arabic meanings and teaching notes. Run npm run audit:content to validate and regenerate hashed public/course packs. Each band has six units, eighteen draft lessons, six branching exchanges, six listening texts, six missions and six checkpoint prompts. Zero reviewed lessons and zero recorded tracks. Voice synthesis depends on a Turkish system voice. Chrome and WebKit initial four course tests passed after fixing response body consumption. Expanded suite now includes separate production tasks, 72 new examples and transfer-gated completion. Further source and language review, longer lesson conversations, accepted variants, translation of additional instructions, release pinning and delayed mastery remain.

Checkpoint 6. Build and content audit passed. Combined course and shop suite 12/12 Chromium and WebKit. Both engines opened all 72 targets and Arabic meanings. A1-1 first lesson tested offline including reload mid-gap, quiet mode, saved transfer, two branches, removal and missing file. Next implement event-based study days, progress and weekly practice.

## Checkpoint 7
npm test, production builds, 2/2 mocked account and 16/16 guest browser tests passed. Added progress calendar, editable prospective IANA zone, distinct recall qualification, first-attempt weekly summary, four illustrated two-ending stories, card editor and bulk deck controls, validated CSV preview with duplicate choices, formula guards, suspended conflict copies and deletion handling. Unit tests cover reverse edit order and stale deletion. Multi-device conflict transport still needs real provider verification. Weekly replay still needs paired fresh tasks and learner-selected day. Story branches are static. Multiple prompt types and backlog planner pending. Next synthesize offline Turkish assets and verify recording privacy.

## Checkpoint 8
Added synthetic Turkish audio, recording, diagnostic and preferences. Build, strict types, 18/18 audio and shop tests and 8/8 setup, course and notes tests passed. Browser suites cover 200 MP3 hashes and loads, all waveforms in Chromium, WebKit metadata, offline slow playback, unit downloads with audio and removal, denial and fallback, Chromium synthetic stream playback and deletion. WebKit on Windows lacked Web Audio so physical mic and iPhone checks remain. Placement evidence is a short suggestion. Arabic and Turkish coverage limited to core navigation and some actions. Planner estimates and quick practice are initial. Advanced adaptive pacing, end-to-end translations, source review, push, delayed mastery and release checks outstanding. Next inspect primary screens and improve daily flow.

## UX work in progress
Followed the existing GitHub redirect to amrokld/MeLearning and verified origin/main. Product spelling unchanged. Self-hosted DM Sans, Fraunces and Noto Sans Arabic with licence files. Active tabs, course continuation, quieter Today, shorter FSRS intervals, tap-to-undo word building, labelled suffix pieces and improved focus visibility. Chromium and WebKit checks 22/22 including axe on 8 routes in both themes. 18 screenshots in previews. Lint and unit tests passed after explicit button types. Final audio and account rerun in progress.

Checkpoint 9. npm run lint passed. npm test passed. npm run test:account 2/2 passed and rebuilt guest mode. Guest e2e with two workers 30 passed, two mock-only account cases skipped by design. No physical iPhone or hosted sign-off. Next implement reminder and optional provider functions.

## Checkpoint 10
Added optional reminder scheduling and service worker notifications, local fallback, tutor and account deletion endpoints, provider setup and migration 003. Local PostgreSQL integration and service doubles passed. npm run check passed. First targeted browser run 15/16 with a WebKit plan tap failing. Repeated setup suite 12/12. Link probe 8/10, Council of Europe returned 403 and YEE catalogue 404. Neither counts as verified. Hosted and physical-device checks remain open. Next add delayed skill comparisons.

## Checkpoint 11
Added 72 distinct delayed writing prompts, one per target, day selector, first independent versus fresh evidence, persistent comparisons and foreground date refresh. Course validation checks uniqueness and avoids reuse of the matching transfer model. Replay is a single evidence point per skill and model comparison is conservative. Both engines completed an offline lesson, jumped eight days, submitted a replay, restored it and checked no duplicate. Setup selector now distinguishes the plan button from the shortcut. Scroll restoration runs before paint.

Verification for checkpoints 10 and 11. npm run check passed in the working tree and clean staged archive after npm ci (0 known vulnerabilities). npm run e2e -- --workers=2 finished 32 passed, two mock-only skips. npm run test:account separately passed both before replay. Real local Postgres policies passed. Replaced missing YEE link and updated CEFR reference. npm run links returned 9/10 with Council of Europe HTTP 403. No production deployment or live push, tutor, email, deletion or hosted recovery test. Physical Safari pending.

Next runnable task: run npm run audit:content and extend the per-lesson contextual dialogue, alternative answers, mistake feedback, Arabic support and source mapping starting with content/a1.txt. Revalidate the other bands. Review all drafts before publication. Remaining product work includes richer intermediate exchanges, adaptive drills, prompt families, full localization, clock anomaly handling and release scenarios in SPEC sections 9 and 10. No certification or review implied.
