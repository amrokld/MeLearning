import type { State } from "./main";
import type { EventRow } from "./storage";
import { merge } from "./merge.ts";
import { columns } from "./csv.ts";
export function validDay(day: string) {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(day) &&
    Number.isFinite(Date.parse(day)) &&
    new Date(day).toISOString().startsWith(day)
  );
}
function unique(ids: string[]) {
  if (
    ids.some((id) => typeof id !== "string" || !id.trim()) ||
    new Set(ids).size !== ids.length
  )
    throw Error("Invalid identifier");
}
function validTime(x: number) {
  return Number.isFinite(x) && x >= 0 && x < 8640000000000000;
}
export function validate(initial: State, input: unknown) {
  const b = input as { version: number; state: State; events: EventRow[] };
  if (
    b.version !== 1 ||
    !Array.isArray(b.state?.cards) ||
    Array.isArray(b.state) ||
    !Array.isArray(b.events)
  )
    throw Error();
  const s = { ...initial, ...b.state };
  if (
    s.session &&
    (![
      s.session.started,
      s.session.end,
      s.session.budget,
      s.session.skips,
    ].every(validTime) ||
      s.session.steps.length > 50)
  )
    throw Error();
  if (s.exercise && s.exercise.day && !validDay(s.exercise.day)) throw Error();
  if (s.language && !["tr", "ar", "en"].includes(s.language)) throw Error();
  if (
    s.minutes !== undefined &&
    ![2, 5, 10, 15, 20, 30, 45].includes(s.minutes)
  )
    throw Error();
  for (const key of Object.keys(initial) as (keyof State)[])
    if (typeof s[key] !== typeof initial[key] || s[key] === null) throw Error();
  if (
    !Number.isInteger(s.step) ||
    s.step < -1 ||
    s.step > 5 ||
    !s.days.every(validDay) ||
    !s.completed.every((x) => typeof x === "string") ||
    typeof s.course.unit !== "string" ||
    typeof s.course.hint !== "boolean" ||
    typeof s.course.assisted !== "boolean"
  )
    throw Error();
  unique(s.cards.map((c) => c.id));
  unique(b.events.map((e) => e.uuid));
  for (const c of s.cards) {
    if (
      [c.learning, c.favourite, c.suspended, c.deleted].some(
        (x) => x !== undefined && typeof x !== "boolean",
      )
    )
      throw Error();
    if (
      columns.some((k) => c[k] !== undefined && typeof c[k] !== "string") ||
      !Array.isArray(c.reviews)
    )
      throw Error();
    unique(c.reviews.map((r, i) => r.id ?? "legacy-" + i));
    for (const r of c.reviews)
      if (
        !validTime(r.time) ||
        (r.received !== undefined && !validTime(r.received)) ||
        (r.kind !== undefined &&
          !["production", "recognition", "listening", "cloze"].includes(r.kind))
      )
        throw Error();
  }
  merge({ ...initial, cards: [] }, s, Date.now());
  for (const e of b.events)
    if (
      !validDay(e.day) ||
      !validTime(e.time) ||
      typeof e.action !== "string" ||
      typeof e.answer !== "string" ||
      (e.review && typeof e.review.prompt !== "string")
    )
      throw Error();
  return { state: s, events: b.events };
}
