# Account setup and recovery
Guest mode needs no keys. For a separate development Supabase project apply supabase/migrations in order. Set the two public variables from .env.example in .env.local, then rebuild. Never use a service role key. Configure the email sign-in template to display {{ .Token }}. Test a fresh signup and returning sign-in with a controlled address before enabling accounts for others.

The client keeps a separate IndexedDB per account and the existing guest store. Sign-out leaves the account database on that browser for pending uploads. This is unsuitable for shared devices. Sign out and clear site data only after a verified restore or backup. Use Profile to export before clearing storage. Guest import is a one-time copy for that account on this device. It keeps the guest database and combines cards, attempts and study dates. Do not merge someone else's work.

    auth.users 1 ── * study_events
    IndexedDB state + events + outbox → append_owned → study_events → cursor pull

owner identifies the authenticated account. id identifies an immutable event. device and seq identify a local enqueue operation. position orders committed rows for one account. occurred is the client UTC timestamp. received is server time. body contains a versioned change and optional action, including the scheduler and prompt version for reviews. No audio is sent.

Run npm run integration with initdb, pg_ctl and psql on PATH. This starts an isolated PostgreSQL cluster with a simulated auth schema and no application data. npm run test:account uses only a local mock and rebuilds with normal settings afterward. These tests cannot verify email delivery. Rehearse live recovery on an empty browser profile by signing into the same account, waiting for Synced and comparing exported event UUIDs, cards and review intervals. Preserve both backups if counts differ. Do not clear the source browser.

## Session scope and recovery

The public account key belongs in the browser. A service role credential can be configured only on the server for protected optional endpoints. The local study itinerary and Academy drafts remain per browser and account. Submitted answers are study events. Saved vocabulary uses existing card revisions and review history, including I Learn membership. JSON export includes the local drafts. Before changing devices, export and protect the file. It contains personal text.

Use a fresh guest profile to inspect the JSON summary and confirm full restore. The state and event changes share one IndexedDB transaction. Check the cards, review dates and language before any optional guest merge. A nonempty guest profile can import missing cards only, without importing unrelated preferences, events or changing an existing card. Deleted identifiers remain reserved. Hosted account recovery and two-device behaviour still need staging.
