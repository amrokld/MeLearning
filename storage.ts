import Dexie from "dexie";
import type { State } from "./main";
export function openStore(user = "") {
  const d = new Dexie(user ? "MeLearnig-account-" + user : "MeLearnig");
  d.version(1).stores({ state: "id", events: "++seq,&uuid" });
  d.version(2).stores({
    state: "id",
    events: "++seq,&uuid",
    outbox: "++seq,&id",
    meta: "key",
  });
  return d;
}
export const guest = openStore();
export const configured = Boolean(
  import.meta.env.VITE_SUPABASE_URL &&
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
);
export let db = guest;
export let owner = "";
export let cloud: import("@supabase/supabase-js").SupabaseClient | undefined;
export async function boot() {
  if (configured) {
    const { createClient } = await import("@supabase/supabase-js");
    cloud = createClient(
      import.meta.env.VITE_SUPABASE_URL,
      import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    );
    owner = (await cloud.auth.getSession()).data.session?.user.id ?? "";
    if (owner) db = openStore(owner);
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
  review?: unknown;
};
export async function enqueue(delta: Partial<State>, event?: EventRow) {
  if (!owner) return;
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
  delete delta.started;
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
export function merge(state: State, p: Partial<State>, received: number) {
  const next = { ...state };
  for (const key of Object.keys(state) as (keyof State)[]) {
    const value = p[key];
    if (value === undefined) continue;
    if (
      key === "completed" ||
      key === "cards" ||
      key === "errors" ||
      key === "wins" ||
      key === "days"
    )
      continue;
    if (typeof value !== typeof state[key] || value === null)
      throw Error("Bad patch");
    if (
      key === "studio" &&
      (!p.studio ||
        ![0, 1, 2, 3].includes(p.studio.stage) ||
        ![0, 1].includes(p.studio.first) ||
        ![0, 1].includes(p.studio.last) ||
        typeof p.studio.repeat !== "string" ||
        !Number.isInteger(p.studio.scene))
    )
      throw Error("Bad scene");
    if (
      key === "labRoot" &&
      !["ev", "okul", "park", "iş"].includes(String(value))
    )
      throw Error("Bad root");
    if (
      key === "course" &&
      (!p.course ||
        ![0, 1, 2].includes(p.course.lesson) ||
        ![0, 1, 2, 3, 4, 5, 6, 7].includes(p.course.step) ||
        typeof p.course.text !== "string")
    )
      throw Error("Bad course");
    Object.assign(next, { [key]: value });
  }
  for (const key of ["days", "wins", "errors", "completed"] as const)
    if (p[key]) {
      if (!Array.isArray(p[key]) || !p[key].every((x) => typeof x === "string"))
        throw Error("Bad list");
      next[key] = [...new Set([...p[key], ...state[key]])];
    }
  if (p.cards) {
    const cards = new Map(state.cards.map((c) => [c.id, c]));
    for (const c of p.cards) {
      if (
        !c.id ||
        typeof c.id !== "string" ||
        typeof c.tr !== "string" ||
        typeof c.en !== "string" ||
        !Array.isArray(c.reviews)
      )
        throw Error("Bad card");
      const prior = cards.get(c.id);
      const reviews = new Map(
        (prior?.reviews ?? []).map((r, i) => [r.id ?? "legacy-" + i, r]),
      );
      c.reviews.forEach((r, i) => {
        if (![1, 2, 3, 4].includes(r.g) || !Number.isFinite(r.time))
          throw Error("Bad grade");
        const id = r.id ?? "legacy-" + i;
        reviews.set(id, {
          ...r,
          id,
          received: reviews.get(id)?.received ?? received,
        });
      });
      cards.set(c.id, { ...c, reviews: [...reviews.values()] });
    }
    next.cards = [...cards.values()];
  }
  return next;
}
let status = "",
  timer = 0,
  active = false,
  again = false,
  delay = 1000;
const listeners = new Set<() => void>();
function report(text: string) {
  status = text;
  listeners.forEach((fn) => fn());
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
        let state = (await db.table("state").get(1)) ?? initial;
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
      if (updated && !again && !(await out.count())) refresh(updated);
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
