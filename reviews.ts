import { fsrs, createEmptyCard, type Card } from "ts-fsrs";
export type Review = {
  priorLearning?: boolean;
  kind?: Kind;
  id?: string;
  time: number;
  g: 1 | 2 | 3 | 4;
  undo?: string;
  elapsed?: number;
  received?: number;
};
const scheduler = fsrs({ request_retention: 0.9, enable_fuzz: false });
export function effective(r: Review) {
  return r.received !== undefined && r.time > r.received + 300000
    ? r.received
    : r.time;
}
export function history(rows: Review[]) {
  const unique = new Map(rows.map((r, i) => [r.id ?? "legacy-" + i, r]));
  const undone = new Set(rows.flatMap((r) => (r.undo ? [r.undo] : [])));
  return [...unique.entries()]
    .filter(([id, r]) => !r.undo && !undone.has(id))
    .sort(
      ([a, x], [b, y]) =>
        effective(x) - effective(y) || (a < b ? -1 : a > b ? 1 : 0),
    )
    .map(([, r]) => r);
}
export function schedule(c: { reviews: Review[] }, kind: Kind = "production") {
  return history(c.reviews)
    .filter((r) => (r.kind ?? "production") === kind)
    .reduce<Card>(
      (a, r) => scheduler.next(a, new Date(effective(r)), r.g).card,
      createEmptyCard(new Date(0)),
    );
}
export type Kind = "production" | "recognition" | "listening" | "cloze";
type Candidate = {
  id: string;
  tr: string;
  en: string;
  cloze?: string;
  variants?: string;
  deleted?: boolean;
  suspended?: boolean;
  reviews: Review[];
};
export function promptID(id: string, kind: Kind = "production") {
  return kind === "production" ? id : id + "::" + kind;
}
export function queue(cards: Candidate[], mute: boolean, now = Date.now()) {
  const due: { index: number; kind: Kind; at: number; id: string }[] = [];
  let last = -1,
    when = -Infinity;
  for (const [index, c] of cards.entries()) {
    if (c.deleted || c.suspended) continue;
    const previous = history(c.reviews).at(-1);
    if (previous && effective(previous) > when) {
      last = index;
      when = effective(previous);
    }
    const kinds: Kind[] = ["production"];
    if (c.variants === "all") {
      if (c.en && c.en !== "Inbox · unverified") kinds.push("recognition");
      if (
        typeof c.cloze === "string" &&
        c.cloze.trim() &&
        c.tr.includes(c.cloze) &&
        c.cloze !== c.tr
      )
        kinds.push("cloze");
      if (!mute) kinds.push("listening");
    }
    for (const kind of kinds) {
      const at = +schedule(c, kind).due;
      if (at <= now) due.push({ index, kind, at, id: promptID(c.id, kind) });
    }
  }
  return due.sort(
    (a, b) =>
      Number(a.index === last) - Number(b.index === last) ||
      Number(a.at === 0) - Number(b.at === 0) ||
      a.at - b.at,
  );
}
