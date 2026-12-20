export function shift(day: string, days: number) {
  const d = new Date(day + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
export function validDay(day: string) {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(day) &&
    Number.isFinite(Date.parse(day)) &&
    new Date(day).toISOString().slice(0, 10) === day
  );
}
export function streak(days: string[], today: string) {
  const unique = [
    ...new Set(days.filter((x) => validDay(x) && x <= today)),
  ].sort();
  let current = 0,
    longest = 0,
    previous = "";
  for (const day of unique) {
    current = previous && shift(previous, 1) === day ? current + 1 : 1;
    longest = Math.max(longest, current);
    previous = day;
  }
  if (previous < shift(today, -1)) current = 0;
  const week = Array.from({ length: 7 }, (_, i) => shift(today, i - 6));
  return {
    current,
    longest,
    week,
    active: week.filter((day) => unique.includes(day)).length,
    next:
      [1, 3, 7, 14, 30, 60, 90, 180, 365].find((m) => m > current) ??
      current + 1,
  };
}
export type Recall = { day: string; prompt: string };
export function qualified(days: string[], activity: Recall[]) {
  const byDay = new Map<string, Set<string>>();
  for (const { day, prompt } of activity) {
    if (!byDay.has(day)) byDay.set(day, new Set());
    byDay.get(day)!.add(prompt);
  }
  return [
    ...new Set([
      ...days,
      ...[...byDay].filter(([, s]) => s.size >= 3).map(([day]) => day),
    ]),
  ].sort();
}
export function zoneValid(zone: string) {
  try {
    new Intl.DateTimeFormat("en", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}
type Attempt = {
  action: string;
  day: string;
  answer: string;
  review?: { prompt: string };
  time: number;
};
export function recall(e: Attempt) {
  if (e.action.startsWith("review ") && e.review?.prompt)
    return e.review.prompt;
  if (!e.answer?.trim()) return "";
  if (e.action.startsWith("study ")) return e.action.split(" ")[1] ?? "";
  if (e.action.startsWith("delayed ")) return e.action.split(" ")[1] + "/6";
  if (e.action.startsWith("repair/"))
    return e.action.split("/").slice(0, 3).join("/");
  if (e.action.startsWith("quick ")) return e.action.slice(6);
  if (e.action.startsWith("attempt ")) return e.action.slice(8);
  const match = /^(?:pass|retry|recall) ([AB][12]-\d+\.\d\/[3456]) /.exec(
    e.action,
  );
  return match?.[1] ?? "";
}
export function calendar(days: string[], events: Attempt[]) {
  return qualified(
    days,
    events
      .map((e) => ({ day: e.day, prompt: recall(e) }))
      .filter((x) => x.prompt),
  );
}
export function performanceFor(events: Attempt[], today: string) {
  const week = events.filter(
    (e) =>
      e.day >= shift(today, -6) &&
      e.day <= today &&
      /^(retry|recall) [AB][12]-\d+\.\d\/6 independent/.test(e.action) &&
      e.answer.trim(),
  );
  const unique = new Map<string, Attempt>();
  for (const e of week.sort((a, b) => a.time - b.time))
    if (!unique.has(e.action.split(" ")[1]))
      unique.set(e.action.split(" ")[1], e);
  const recent = [...unique.values()];
  return {
    correct: recent.filter((e) => e.action.startsWith("recall")).length,
    total: recent.length,
    missed: recent
      .filter((e) => e.action.startsWith("retry"))
      .map((e) => e.action.split(" ")[1].split("/")[0]),
  };
}

export function pairs(events: Attempt[], today: string) {
  const early = new Map<string, Attempt>(),
    completed = new Map<string, Attempt>();
  for (const e of [...events].sort(
    (a, b) => a.time - b.time || a.action.localeCompare(b.action),
  )) {
    if (e.day > today || !e.answer?.trim()) continue;
    const first =
      /^(?:retry|recall) ([AB][12]-[1-9]\d*\.[1-3])\/6 independent$/.exec(
        e.action,
      );
    if (first && !early.has(first[1])) early.set(first[1], e);
    const id = /^delayed ([AB][12]-[1-9]\d*\.[1-3]) (?:match|compare)$/.exec(
      e.action,
    )?.[1];
    if (
      id &&
      early.has(id) &&
      !completed.has(id) &&
      e.day >= shift(early.get(id)!.day, 7)
    )
      completed.set(id, e);
  }
  return {
    due: [...early]
      .filter(([id, x]) => !completed.has(id) && shift(x.day, 7) <= today)
      .map(([id, x]) => ({ id, early: x })),
    done: [...completed]
      .map(([id, later]) => ({ id, early: early.get(id)!, later }))
      .reverse(),
  };
}
