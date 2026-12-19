import { clean, grade } from "./logic.ts";
import { history, effective, type Review } from "./reviews.ts";
import { date } from "./logic.ts";
export interface Exercise {
  id: string;
  prompt: string;
  expected: string;
  variants: string[];
  concept: string;
  hint: string;
  independent: boolean;
}
export function evaluate(text: string, x: Exercise) {
  const value = clean(text);
  if (!value) return "missing";
  if (value === clean(x.expected))
    return text.trim() === x.expected ? "exact" : "normalised";
  if (x.variants.some((v) => clean(v) === value)) return "alternative";
  if (grade(text, [x.expected]).startsWith("Check")) return "letters";
  if (x.concept === "place" && value === clean(x.expected) + "n")
    return "origin";
  if (x.concept === "from" && value + "n" === clean(x.expected))
    return "location";
  return "compare";
}
export function searchable(text: string) {
  return text
    .normalize("NFC")
    .toLocaleLowerCase("tr")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replaceAll("ı", "i")
    .trim();
}
export interface Evidence {
  action: string;
  day: string;
  answer: string;
  time: number;
}
export function interpret(e: Evidence) {
  const found = /^study ([\w-]+) (pass|retry) (guided|independent) (\w+)$/.exec(
    e.action,
  );
  return found
    ? {
        id: found[1],
        correct: found[2] === "pass",
        independent: found[3] === "independent",
        category: found[4],
        day: e.day,
        answer: e.answer,
        time: e.time,
      }
    : null;
}
export function evidence(events: Evidence[], id: string) {
  const attempts = events
    .map(interpret)
    .filter((x) => x !== null)
    .filter((x) => x.id === id)
    .sort((a, b) => a.time - b.time);
  const last = attempts.at(-1);
  const wins = new Set(
    attempts.filter((a) => a.correct && a.independent).map((a) => a.day),
  );
  return {
    last,
    attempts,
    status: !last
      ? "Not started"
      : !last.correct
        ? "Needs review"
        : wins.size > 1
          ? "Retained over time"
          : wins.size
            ? "Demonstrated independently"
            : "Practising",
  };
}
export function retained(rows: Review[], zone: string) {
  const active = history(rows).filter(
    (r) => (r.kind ?? "production") === "production",
  );
  return (
    (active.at(-1)?.g ?? 0) >= 3 &&
    new Set(
      active
        .filter((r) => r.g >= 3)
        .map((r) => date(new Date(effective(r)), zone)),
    ).size >= 2
  );
}
export interface Step {
  title: string;
  url: string;
  minutes: number;
}
export interface Session {
  steps: Step[];
  index: number;
  started: number;
  end: number;
  skips: number;
  budget: number;
}
export const blank: Session = {
  steps: [],
  index: 0,
  started: 0,
  end: 0,
  skips: 0,
  budget: 0,
};
export function plan(
  budget: number,
  o: {
    due: number;
    seconds: number;
    unit: string;
    resume: boolean;
    weak: string;
    repair: boolean;
    delayed: boolean;
    recovery: boolean;
    mute: boolean;
    goal: string;
  },
) {
  const steps: Step[] = [];
  let left = o.recovery ? Math.min(10, budget) : budget;
  function add(title: string, url: string, n: number) {
    if (left <= 0) return;
    const minutes = Math.min(n, left);
    steps.push({ title, url, minutes });
    left -= minutes;
  }
  if (o.weak) add("Revisit a difficult form", "/grammar/" + o.weak, 3);
  if (o.resume && o.unit) add("Resume lesson", "/unit/" + o.unit, 5);
  if (o.due)
    add(
      "Review due cards",
      "/cards",
      Math.min(4, Math.ceil((o.due * o.seconds) / 60)),
    );
  if (o.delayed) add("Delayed writing", "/profile#replay", 3);
  if (o.repair) add("Repair a mistake", "/practice#repairs", 3);
  if (!o.resume && o.unit) add("Continue learning", "/unit/" + o.unit, 5);
  if (!o.weak) add("Grammar practice", "/grammar/place", 3);
  add("Use vocabulary", "/vocabulary", 3);
  if (!o.mute) add("Listen and write", "/listen", 4);
  add(
    o.goal === "Shopping" ? "Shop conversation" : "Conversation studio",
    o.goal === "Shopping" ? "/shop" : "/practice",
    6,
  );
  add("Independent writing", "/quick", 3);
  add("Explore grammar", "/grammar", left);
  return steps;
}
