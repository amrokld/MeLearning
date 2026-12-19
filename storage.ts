import { merge } from "./merge";
export { merge };
import { zoneValid } from "./progress";
import Dexie from "dexie";
import type { State } from "./main";
import { productName, previousStorageKey } from "./identity";
// Keep a returning profile on its original database. No copy, split history or lost outbox.
async function openStore(user = "") {
  const suffix = user ? "-account-" + user : "";
  const name = productName + suffix,
    previous = previousStorageKey + suffix;
  const d = new Dexie(
    (await Dexie.exists(name)) || !(await Dexie.exists(previous))
      ? name
      : previous,
  );
  d.version(1).stores({ state: "id", events: "++seq,&uuid" });
  d.version(2).stores({
    state: "id",
    events: "++seq,&uuid",
    outbox: "++seq,&id",
    meta: "key",
  });
  return d;
}
export let guest: Dexie;
export const configured = Boolean(
  import.meta.env.VITE_SUPABASE_URL &&
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
);
export let db: Dexie;
export let owner = "";
export let cloud: import("@supabase/supabase-js").SupabaseClient | undefined;
export async function boot() {
  guest = await openStore();
  db = guest;
  if (configured) {
    const { createClient } = await import("@supabase/supabase-js");
    cloud = createClient(
      import.meta.env.VITE_SUPABASE_URL,
      import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    );
    owner = (await cloud.auth.getSession()).data.session?.user.id ?? "";
    if (owner) db = await openStore(owner);
    cloud.auth.onAuthStateChange((kind, session) => {
      if (kind !== "INITIAL_SESSION" && (session?.user.id ?? "") !== owner)
        window.location.replace("/profile");
    });
  }
  return db.table("state").get(1);
}
export type EventRow = {
  uuid: string;
  action: string;
  answer: string;
  time: number;
  day: string;
  zone: string;
  version: number;
  device: string;
  review?: { prompt: string };
};
export async function enqueue(delta: Partial<State>, event?: EventRow) {
  if (!owner) return;
  if (delta.cards && delta.cards.length > 1) {
    const { cards, ...rest } = delta;
    for (const card of cards) await enqueue({ cards: [card] });
    if (event || Object.keys(rest).length) await enqueue(rest, event);
    return;
  }
  let device = (await db.table("meta").get("device"))?.value;
  if (!device) {
    device = crypto.randomUUID();
    await db.table("meta").put({ key: "device", value: device });
  }
  await db.table("outbox").add({
    id: event?.uuid ?? crypto.randomUUID(),
    device,
    occurred: new Date(event?.time ?? Date.now()).toISOString(),
    body: { v: 1, delta, event },
  });
}
export function deltaFor(before: State, p: Partial<State>) {
  const delta = { ...p };
  delete delta.revealed;
  delete delta.revealId;
  delete delta.started;
  delete delta.session;
  delete delta.exercise;
  delete delta.attempts;
  if (p.cards)
    delta.cards = p.cards.flatMap((c) => {
      const prior = before.cards.find((a) => a.id === c.id);
      if (prior === c) return [];
      return [{ ...c, reviews: c.reviews.slice(prior?.reviews.length ?? 0) }];
    });
  for (const key of ["errors", "wins", "days", "completed"] as const)
    if (p[key]) delta[key] = p[key].filter((x) => !before[key].includes(x));
  return delta;
}
let status = "",
  timer = 0,
  active = false,
  again = false,
  delay = 1000;
const listeners = new Set<() => void>();
function report(text: string) {
  status = text;
  listeners.forEach((fn) => {
    fn();
  });
}
export const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};
export const snapshot = () => status;
export function queueSync() {
  if (!owner) return;
  report("Pending");
  clearTimeout(timer);
  timer = window.setTimeout(() => void sync(), 400);
}
let initial: State, refresh: (s: State) => void;
export function connect(base: State, update: (s: State) => void) {
  initial = base;
  refresh = update;
  if (!owner) return;
  const start = () => void sync();
  window.addEventListener("online", start);
  window.addEventListener("offline", start);
  document.addEventListener("visibilitychange", start);
  start();
  return () => {
    window.removeEventListener("online", start);
    window.removeEventListener("offline", start);
    document.removeEventListener("visibilitychange", start);
  };
}
export async function sync() {
  if (!owner || !cloud) return;
  if (active) {
    again = true;
    return;
  }
  if (!navigator.onLine) {
    report("Offline · saved here");
    return;
  }
  active = true;
  report("Syncing…");
  try {
    if ((await cloud.auth.getSession()).data.session?.user.id !== owner)
      throw Error();
    const out = db.table("outbox");
    for (;;) {
      const batch = await out.orderBy("seq").limit(6).toArray();
      if (!batch.length) break;
      const { data, error } = await cloud.rpc("append_owned", {
        expected: owner,
        batch,
      });
      if (
        error ||
        !Array.isArray(data) ||
        batch.some((e) => !data.includes(e.id))
      )
        throw Error();
      await out.bulkDelete(batch.map((e) => e.seq));
    }
    for (;;) {
      const cursor = (await db.table("meta").get("cursor"))?.value ?? 0;
      const { data, error } = await cloud
        .from("study_events")
        .select("owner,position,body,received,id")
        .eq("owner", owner)
        .gt("position", cursor)
        .order("position")
        .limit(50);
      if (error || !data) throw Error();
      if (!data.length) break;
      await db.transaction("rw", db.tables, async () => {
        if (
          (await out.count()) ||
          ((await db.table("meta").get("cursor"))?.value ?? 0) !== cursor
        ) {
          again = true;
          return;
        }
        let state = { ...initial, ...(await db.table("state").get(1)) };
        for (const row of data) {
          if (
            row.owner !== owner ||
            row.body?.v !== 1 ||
            !Number.isSafeInteger(row.position)
          )
            throw Error();
          state = merge(state, row.body.delta, Date.parse(row.received));
          const e = row.body.event;
          if (
            e &&
            !(await db.table("events").where("uuid").equals(row.id).count())
          ) {
            const { seq, ...rest } = e;
            await db
              .table("events")
              .add({ ...rest, uuid: row.id, pending: false });
          }
        }
        await db.table("state").put({ ...state, id: 1 });
        await db
          .table("meta")
          .put({ key: "cursor", value: data.at(-1)!.position });
      });
      if (again || data.length < 50) break;
    }
    if (!again) {
      const updated = await db.table("state").get(1);
      if (updated && !again && !(await out.count()))
        refresh({ ...initial, ...updated });
      const last = new Date().toLocaleString();
      await db.table("meta").put({ key: "last", value: last });
      report("Synced · " + last);
      delay = 1000;
    }
  } catch {
    report("Sync failed · saved locally. Retry or sign in again.");
    clearTimeout(timer);
    timer = window.setTimeout(() => void sync(), delay);
    delay = Math.min(60000, delay * 2);
  } finally {
    active = false;
    if (again) {
      again = false;
      queueSync();
    }
  }
}
