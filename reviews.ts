import { fsrs, createEmptyCard, type Card } from "ts-fsrs";
export type Review = {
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
export function schedule(c: { reviews: Review[] }) {
  return history(c.reviews).reduce<Card>(
    (a, r) => scheduler.next(a, new Date(effective(r)), r.g).card,
    createEmptyCard(new Date(0)),
  );
}
