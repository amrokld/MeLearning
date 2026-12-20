import type { State } from "./main";
import { zoneValid } from "./progress.ts";
export function merge(state: State, p: Partial<State>, received: number) {
  const next = { ...state };
  for (const key of Object.keys(state) as (keyof State)[]) {
    const value = p[key];
    if (value === undefined) continue;
    if (
      key === "session" &&
      (!p.session ||
        !Array.isArray(p.session.steps) ||
        !Number.isInteger(p.session.index) ||
        p.session.index < 0 ||
        p.session.index > p.session.steps.length ||
        !p.session.steps.every(
          (x) =>
            typeof x.title === "string" &&
            typeof x.url === "string" &&
            /^\/(?:unit\/[AB][12]-\d+|grammar(?:\/[a-z]+(?:\/\d+)?)?|practice(?:#repairs)?|profile#replay|cards|listen|quick|shop|vocabulary)$/.test(
              x.url,
            ) &&
            Number.isFinite(x.minutes) &&
            x.minutes > 0 &&
            (x.since === undefined ||
              (Number.isSafeInteger(x.since) && x.since >= 0)) &&
            (x.outcome === undefined ||
              ["Practised", "Skipped", "Advanced"].includes(x.outcome)),
        ))
    )
      throw Error("Bad plan");
    if (
      key === "attempts" &&
      (!p.attempts ||
        Array.isArray(p.attempts) ||
        Object.entries(p.attempts).some(
          ([id, x]) =>
            !x ||
            id !== x.id ||
            typeof x.text !== "string" ||
            typeof x.aided !== "boolean" ||
            typeof x.result !== "string" ||
            typeof x.day !== "string",
        ))
    )
      throw Error("Bad exercise drafts");
    if (
      key === "exercise" &&
      (!p.exercise ||
        typeof p.exercise.id !== "string" ||
        typeof p.exercise.text !== "string" ||
        typeof p.exercise.aided !== "boolean" ||
        typeof p.exercise.result !== "string")
    )
      throw Error("Bad exercise");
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
    if (key === "zone" && !zoneValid(String(value)))
      throw Error("Bad time zone");
    if (
      key === "story" &&
      (!Array.isArray(value) ||
        value.length !== 4 ||
        !value.every((v) => typeof v === "number" && [-1, 3, 5].includes(v)))
    )
      throw Error("Bad story");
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
      let card = c;
      if (prior && prior.revision !== c.revision) {
        if (!c.revision || prior.base === c.revision) card = prior;
        else if (c.base !== (prior.revision ?? "original")) {
          const keepOld =
            prior.deleted ||
            (!c.deleted && (prior.revision ?? "") > c.revision);
          const copy = keepOld ? c : prior;
          card = keepOld ? prior : c;
          if (!copy.deleted && copy.revision) {
            const id = copy.id + "-conflict-" + copy.revision;
            if (!cards.has(id))
              cards.set(id, {
                ...copy,
                id,
                deck: "Recovered conflicts",
                suspended: true,
                reviews: [],
              });
          }
        }
      }
      cards.set(c.id, { ...card, reviews: [...reviews.values()] });
    }
    next.cards = [...cards.values()];
  }
  return next;
}
