# Release checklist
Status is development. No production deployment has been authorized.

Use Node 22.21.0, npm ci, npx playwright install chromium webkit, and PostgreSQL 18 client and server tools on PATH. Run npm run audit:content, npm test, npm run integration, npm run test:account, npm run build and npm run e2e. The mock account harness owns its own build. Stop other local previews before browser tests. The ordinary build needs no secrets. Account deployment instructions are in ACCOUNT.md.

For a future authorized Vercel project, import the repository with Vite, use npm ci and npm run build and serve dist. Set only the public account variables described in ACCOUNT.md. Keep test and production Supabase projects separate. Enable HTTPS on one stable domain. Verify /shop, /unit/A1-1, /cards and /profile from a fresh browser. Check that missing assets and API paths do not receive the app shell. Before promotion install from Safari and run the physical checks below.

Use a separate staging database for recovery. Export before a migration and restrict backup access. Restore into an isolated matching project, verify auth IDs against event owners, then compare per-owner counts and UUIDs. Run RLS tests with two staging accounts. Compare scheduled dates against a local JSON backup before reconnecting the production client. Keep the original database until validation succeeds. Recovery has not been rehearsed on a hosted database.

On regression, pause promotion, retain the database, restore the last tested deployment from the hosting dashboard and test a fresh tab plus an existing standalone session. Keep migrations backward compatible. Never clear a learner’s local storage as an upgrade step. Confirm every pending upload and check an offline restore before retiring the old release.

## Physical device checks pending
- Safari installation, launch standalone, isolated guest and email code session
- Keyboard open, zoom, VoiceOver, mixed Arabic and Turkish, rotation
- Playback, microphone permission, record, interrupt by screen lock, replay and delete
- Airplane mode, course and card reload, reconnect twice and verify one upload
- Notification deep link and release update while an unfinished answer is present

## Hosting and capacity
Reviewed 2026-12-18. The [Vercel Hobby plan](https://vercel.com/docs/plans/hobby) includes 100 GB of fast data transfer and 10 GB of fast origin transfer. [Scheduled function limits](https://vercel.com/docs/cron-jobs/usage-and-pricing) restrict Hobby to daily runs. Pro permits minute-level schedules. Do not use a daily trigger for reminders promised at arbitrary local times.

[Supabase pricing](https://supabase.com/pricing) lists 500 MB of database storage, 1 GB file storage, 5 GB egress and 50,000 monthly active users for Free. Idle Free projects can pause after one week. Keep private events out of public storage and budget for database growth, SMTP, restore options, paid scheduling or any optional inference before choosing a plan. Verify limits again at launch. Local practice and synthesized packs need no paid provider.

See [email authentication](https://supabase.com/docs/guides/auth/auth-email-passwordless) for code template configuration. Provider configuration and inbox delivery remain untested.

## Optional services

Apply migrations 001 through 003 in order, then set the two public Supabase variables from .env.example. Keep SUPABASE_SERVICE_ROLE_KEY in the server environment only. Test OTP and deletion with a disposable account on staging first.

For reminders generate a unique VAPID pair with npx web-push generate-vapid-keys in a private terminal. Set VITE_VAPID_PUBLIC_KEY for the build and server. Store VAPID_PRIVATE_KEY, VAPID_CONTACT (mailto address) and a random CRON_SECRET on the server only. With a scheduler that supports five-minute execution, configure authenticated GET /api/dispatch using the cron secret as a bearer token. For Vercel Pro add "crons": [{"path":"/api/dispatch","schedule":"*/5 * * * *"}] to the root of vercel.json. Rebuild and opt in on an installed device. Confirm a single delivery, quiet hours, snooze, expiry and revocation. Delivery accepts only the Apple, Mozilla and Google endpoints listed in api/dispatch.mjs. No scheduler ships enabled.

For optional feedback, configure TUTOR_URL for the chat completions endpoint plus TUTOR_MODEL and TUTOR_KEY on the server. Enable VITE_TUTOR_ENABLED at build time only after checking provider retention and spending limits. Verify the daily cap and offline fallback in staging. Leave unset for local-only practice.

## Local rendering measurements
For checkpoint 13, Vite reported 179.11 kB gzip for the entry JavaScript. Three fresh headless Chromium 161.0.8219.4 contexts on Windows used a 390 × 844 viewport, localhost production preview, no network or CPU throttling, with other browser tests running concurrently. The shop route recorded LCP of 360, 360 and 700 ms and zero summed unexpected layout shifts in all three samples. Hint, text entry and checking an incomplete answer yielded maximum interaction event durations of 32, 32 and 40 ms. These are short lab samples. Field INP, production transport and physical phone performance remain unmeasured.

## Study release gates

- [ ] Check iPhone Safari and an installed phone PWA separately. Test a notch, home bar, 320 px layout, large text, VoiceOver, Arabic direction, keyboard focus and side swipes. Deny the microphone and background a pending request. Verify the recording indicator stops.
- [ ] Save a lesson, cancel a download, simulate storage pressure, retry, launch offline from a closed app, then upgrade the shell and verify the saved unit. Compare a restored schedule and I Learn list. Recheck sound after suspension.
- [ ] Repeat study and backup on Android Chrome, desktop Chromium and desktop Safari or WebKit. Verify tab order, reduced motion and both themes.
- [ ] On authorised staging, use two real email codes and devices. Test lost acknowledgements, simultaneous edits, clock skew, deletion, sign out, guest isolation and account deletion. Confirm backup recovery before deleting any test account.
- [ ] Test provider timeouts, concurrent tutor quota, malformed replies, push consent and delivery, quiet hours and opt out. Verify private endpoints and CSP requirements with the actual provider. Do not promote while blocking checks remain.
- [ ] Verify direct navigation to /grammar/place/2, /vocabulary, /listen and /privacy. Exercise deployment rollback without clearing the local database. Measure LCP, CLS and INP under representative device and network conditions.

## Curriculum upgrade checks

1. Preserve a prior A1-1 download, a partially typed answer and a reviewed card. Install the updated shell, turn off networking and verify the old unit still opens with audio and the review date is unchanged.
2. In each interface language, download A1-20 and A2-14, restart offline and save a writing task. Verify that swapping interface languages preserves the Turkish target, writing direction and stored answer.
3. Check the persistence request on a device with little free space. Test refusal, storage eviction and recovery from a separate private backup. Confirm that the offline label clears if one recording is missing.
4. Check Arabic and Turkish reminders on the installed app using a test account. Change the interface while a reminder is active and verify the next reminder and its deep link.
5. Record the device, OS, browser, build identifier and review date. Mark these checks pending until run on hardware.

## Session release manual checks

1. Back up a populated profile on an iPhone. In Safari open Today, check the flame and theme, then use Share → Add to Home Screen. Open from the icon and switch to Arabic.
2. Download a unit. Start a session and type a draft. Force close, turn on Airplane Mode, reopen, resume and try a lesson that was not downloaded. Verify replacement, skip, finish and the resulting recap. Restore connectivity.
3. With VoiceOver and Larger Text enabled, check the focus order, status announcements, right-to-left alignment, landscape keyboard and safe areas. Turn on Reduce Motion, complete three distinct recalls and compare header and Profile. Check again after local midnight.
4. Try a studio recording with permission denied, then granted. Background the app, return and delete the clip. Test an unavailable local Turkish voice with the transcript.
5. On an approved staging host keep an older installed shell open during an update. Save a draft, close all tabs and standalone clients, reopen online, then repeat offline. Confirm all saved cards, downloads and drafts remain. Record device, OS, build and results. Physical and hosted checks remain pending.

## Physical iPhone follow-up

Pending. Record reviewer, model, iOS version, build, date and evidence. In Safari and the installed home screen app, finish the first online load, close the app and reopen offline. Check Arabic navigation with VoiceOver and Larger Text. Complete three listening prompts, replay audio after interruption, then reopen after the next study-day boundary and complete the fourth. Confirm persistence, focus order, readable choices and explanations in the advanced readings. Log failures with route and steps. Track educator approval separately in [the review packet](EDUCATOR_REVIEW.md).
