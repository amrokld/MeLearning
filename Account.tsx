import { useState, useSyncExternalStore, useEffect } from "react";
import {
  owner,
  cloud,
  guest,
  db,
  enqueue,
  merge,
  subscribe,
  snapshot,
  sync,
  queueSync,
} from "./storage";
import type { State } from "./main";
export function Account({ state }: { state: State }) {
  const [email, E] = useState(""),
    [code, C] = useState(""),
    [sent, S] = useState(false),
    [message, M] = useState(""),
    [local, L] = useState<State>(),
    [busy, B] = useState(false),
    [last, T] = useState("");
  const status = useSyncExternalStore(subscribe, snapshot);
  // biome-ignore lint/correctness/useExhaustiveDependencies: reload local import and sync metadata on sync transitions
  useEffect(() => {
    if (owner) {
      guest.table("state").get(1).then(L);
      db.table("meta")
        .get("last")
        .then((x) => T(x?.value ?? ""));
    }
  }, [status]);
  if (!cloud)
    return (
      <p>
        Guest · local only. Clearing storage can erase your progress. Cloud
        backup isn’t configured.
      </p>
    );
  async function run(fn: () => Promise<void>) {
    B(true);
    M("");
    try {
      await fn();
    } catch {
      M(
        "Couldn’t finish. Check your connection or code and retry. Local progress is still here.",
      );
    } finally {
      B(false);
    }
  }
  if (!owner)
    return (
      <section>
        <h2>Back up your progress</h2>
        <p>
          Guest data stays here until you choose to merge it. Clearing storage
          can erase it.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            run(async () => {
              if (sent) {
                const { error } = await cloud!.auth.verifyOtp({
                  email,
                  token: code.trim(),
                  type: "email",
                });
                if (error) throw error;
              } else {
                const { error } = await cloud!.auth.signInWithOtp({ email });
                if (error) throw error;
                S(true);
              }
            });
          }}
        >
          <label>
            Email
            <input
              required
              type="email"
              autoComplete="email"
              value={email}
              disabled={sent}
              onChange={(e) => E(e.target.value.trim())}
            />
          </label>
          {sent && (
            <label>
              Email code
              <input
                required
                inputMode="numeric"
                autoComplete="one-time-code"
                value={code}
                onChange={(e) => C(e.target.value)}
              />
            </label>
          )}
          <button type="submit" disabled={busy}>
            {sent ? "Verify code" : "Send sign-in code"}
          </button>
        </form>
        {sent && (
          <button
            type="button"
            onClick={() => {
              C("");
              S(false);
            }}
          >
            Use another email or resend
          </button>
        )}
        <p role="status">{message}</p>
      </section>
    );
  return (
    <section>
      <h2>Account</h2>
      <p role="status">{status || "Checking…"}</p>
      {last && <small>Last sync · {last}</small>}
      <button type="button" onClick={() => sync()}>
        Retry sync
      </button>
      {local && (
        <details>
          <summary>Review guest progress</summary>
          <p>
            Guest · {local.cards.length} cards and {local.days.length} days.
            Account · {state.cards.length} cards and {state.days.length} days.
          </p>
          <p>
            Merge uploads guest cards, notes, attempts and study days. The guest
            copy stays on this device. Only merge your own data.
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              run(async () => {
                const events = await guest.table("events").toArray();
                await db.transaction("rw", db.tables, async () => {
                  if (await db.table("meta").get("imported")) {
                    M("Already merged on this device.");
                    return;
                  }
                  const cards = local.cards.map((c, i) => ({
                    ...c,
                    id: c.id || "legacy-" + i,
                  }));
                  const patch = {
                    cards,
                    completed: local.completed ?? [],
                    days: local.days,
                    wins: local.wins,
                    errors: local.errors,
                    done: state.done || local.done,
                  };
                  const updated = merge(
                    (await db.table("state").get(1)) ?? state,
                    patch,
                    Date.now(),
                  );
                  await db.table("state").put({ ...updated, id: 1 });
                  for (const c of cards) await enqueue({ cards: [c] });
                  await enqueue({ ...patch, cards: [] });
                  for (const event of events) {
                    const { seq, ...rest } = event;
                    if (
                      !(await db
                        .table("events")
                        .where("uuid")
                        .equals(rest.uuid)
                        .count())
                    ) {
                      await db.table("events").add(rest);
                      await enqueue({}, rest);
                    }
                  }
                  await db.table("meta").put({ key: "imported", value: true });
                });
                queueSync();
                M("Guest copy retained. Check sync status before leaving.");
              })
            }
          >
            Merge this guest history
          </button>
        </details>
      )}
      <button
        type="button"
        disabled={busy}
        onClick={() =>
          run(async () => {
            if (
              (await db.table("outbox").count()) &&
              !confirm(
                "Pending changes will stay on this device until you sign in again. Export before leaving. Sign out anyway?",
              )
            )
              return;
            const { error } = await cloud!.auth.signOut({ scope: "local" });
            if (error) throw error;
          })
        }
      >
        Sign out on this device
      </button>
      <details>
        <summary>Manage sessions and delete account</summary>
        <button
          type="button"
          onClick={() =>
            run(async () => {
              const { error } = await cloud!.auth.signOut({ scope: "others" });
              if (error) throw error;
              M(
                "Other sessions signed out. Existing tokens may work until expiry.",
              );
            })
          }
        >
          Sign out other sessions
        </button>
        <p>
          Sign in again within five minutes of deletion. Export first. Removing
          the account permanently erases cloud data and this account’s local
          copy. Guest data and files you exported are separate.
        </p>
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            run(async () => {
              if (
                prompt(
                  "Type DELETE to permanently remove this account and its history.",
                ) !== "DELETE"
              )
                return;
              const session = (await cloud!.auth.getSession()).data.session;
              if (!session || session.user.id !== owner) throw Error();
              const response = await fetch("/api/delete-account", {
                method: "POST",
                headers: {
                  authorization: "Bearer " + session.access_token,
                  "content-type": "application/json",
                },
                body: JSON.stringify({ confirm: "DELETE" }),
              });
              if (response.status !== 204) {
                M(
                  "Could not delete. Check the service configuration and sign in again.",
                );
                return;
              }
              await db.delete();
              await cloud!.auth.signOut({ scope: "local" });
              window.location.replace("/profile");
            })
          }
        >
          Delete my account
        </button>
      </details>
      <p role="status">{message}</p>
    </section>
  );
}
