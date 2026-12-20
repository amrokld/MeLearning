import { repairTopic } from "./repairTopics.ts";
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
  if (x.concept === "place" || x.concept === "from") {
    const target = clean(x.expected);
    if (
      /(?:ta|te|tan|ten)$/.test(target) &&
      value === target.replace(/t([ae]n?)$/, "d$1")
    )
      return "harden";
    if (
      /(?:[dt][ae]n?)$/.test(target) &&
      value === target.replace(/[ae](?=n?$)/, (v) => (v === "a" ? "e" : "a"))
    )
      return "harmony";
  }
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
  outcome?: "Skipped" | "Advanced" | "Practised";
  since?: number;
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

  if (o.due)
    add(
      "Review due cards",
      "/cards",
      Math.min(4, Math.ceil((o.due * o.seconds) / 60)),
    );
  if (o.resume && o.unit) add("Resume lesson", "/unit/" + o.unit, 5);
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

export function result(e: Evidence) {
  if (!e.answer?.trim()) return null;
  const form = interpret(e);
  if (form) return form;
  const course =
    /^(pass|retry|recall) [AB][12]-\d+\.\d\/[3456] (independent|aided)$/.exec(
      e.action,
    );
  if (course)
    return {
      independent: course[2] === "independent",
      correct: course[1] !== "retry",
    };
  return null;
}
export function belongs(url: string, e: Evidence) {
  const a = e.action;
  if (url.startsWith("/unit/"))
    return a.split(" ")[1]?.startsWith(url.slice(6) + ".") && !!result(e);
  if (url.startsWith("/grammar")) {
    const id = interpret(e)?.id,
      slug = url.split("/")[2];
    return (
      !!id &&
      (slug ? id === slug || id.startsWith(slug + "-") : /^book/.test(id))
    );
  }
  if (url === "/cards") return a.startsWith("review ");
  if (!e.answer?.trim()) return false;
  return url === "/shop"
    ? /^shop [0-4]$/.test(a)
    : url === "/quick"
      ? a.startsWith("quick ")
      : url === "/profile#replay"
        ? a.startsWith("delayed ")
        : url === "/practice#repairs"
          ? a.startsWith("repair/")
          : url === "/practice"
            ? /^studio \d+ [123]$/.test(a) &&
              !["start", "exit", "retry"].includes(e.answer)
            : url === "/listen"
              ? a.startsWith("study listen")
              : url === "/vocabulary"
                ? /^study (?:lex-|[AB][12]-|[a-z]+-(?:root-)?\d+)/.test(a)
                : false;
}

export function weakAreas(events: Evidence[], today: string) {
  const rows = events
    .map(interpret)
    .filter((a) => a !== null)
    .filter((a) => a.day <= today && a.answer.trim() !== "")
    .sort((a, b) => a.time - b.time);
  const misses = new Map<string, typeof rows>();
  for (const a of rows) {
    if (a.correct && a.independent) {
      const rest = (misses.get(a.id) ?? []).filter((x) => x.day >= a.day);
      if (rest.length) misses.set(a.id, rest);
      else misses.delete(a.id);
    } else if (!a.correct && !["compare", "self"].includes(a.category)) {
      misses.set(a.id, [...(misses.get(a.id) ?? []), a]);
    }
  }
  const groups = new Map<string, typeof rows>();
  for (const batch of misses.values())
    for (const a of batch) {
      const concept = conceptFor(a);
      groups.set(concept, [...(groups.get(concept) ?? []), a]);
    }
  return [...groups]
    .filter(([, list]) => list.length >= 2)
    .map(([concept, list]) => ({
      concept,
      count: list.length,
      last: list.sort((a, b) => b.time - a.time)[0],
    }))
    .sort((a, b) => b.count - a.count || b.last.time - a.last.time);
}
export function revisit(id: string) {
  const topic = repairTopic(id);
  if (topic) return topic[2];
  if (/^(listen|lex)-/.test(id)) return "";
  if (/^book[a-z]+$/.test(id)) return id;
  const match = /^([a-z]+)-(\d+|apply|later)$/.exec(id);
  return match ? match[1] + (/^\d+$/.test(match[2]) ? "/" + match[2] : "") : "";
}

function conceptFor(a: NonNullable<ReturnType<typeof interpret>>) {
  const repair = repairTopic(a.id);
  if (repair) return repair[1];
  const id = a.id.split("-")[0];
  return id === "listen"
    ? "Listening"
    : a.category === "letters"
      ? "Spelling"
      : a.category === "harmony" ||
          ["booktwo", "bookfour", "bookvowels"].includes(id)
        ? "Vowel harmony"
        : /^(place|from|to|object|booklocative|booktoward|bookfrom|bookobject)$/.test(
              id,
            )
          ? "Case endings"
          : /^(now|yesterday|report|future|habit|booknow|bookpast|bookfuture|bookreport|bookhabit)$/.test(
                id,
              )
            ? "Tense"
            : /negative/.test(id)
              ? "Negation"
              : id === "bookorder" || a.category === "order"
                ? "Word order"
                : /^(lex|[AB][12])$/.test(id)
                  ? "Vocabulary"
                  : "Grammar";
}
export function weeklyForms(events: Evidence[], week: string[]) {
  const scores = new Map<string, { right: number; total: number }>();
  const seen = new Set<string>();
  for (const e of [...events].sort((a, b) => a.time - b.time)) {
    const a = interpret(e);
    if (
      !a?.independent ||
      !week.includes(e.day) ||
      !e.answer.trim() ||
      seen.has(a.id + "@" + a.day)
    )
      continue;
    seen.add(a.id + "@" + a.day);
    const concept = conceptFor({ ...a, category: "" }),
      score = scores.get(concept) ?? { right: 0, total: 0 };
    score.total++;
    if (a.correct) score.right++;
    scores.set(concept, score);
  }
  return [...scores]
    .filter(([, s]) => s.total >= 2)
    .sort(([, a], [, b]) => b.right / b.total - a.right / a.total);
}
