import { recallFeedback, grade, location, date } from "./logic.ts";
import assert from "node:assert/strict";
for (const [i, x] of ["ev", "okul", "park", "iş"].entries())
  assert.equal(
    location(x).parts.join(""),
    ["evdeyim", "okuldayım", "parktayım", "işteyim"][i],
  );
for (const [a, b] of [
  ["I", "ı"],
  ["İ", "i"],
  ["Ankara’da", "Ankara'da"],
  ["ş", "s\u0327"],
])
  assert.equal(grade(a, [b]), "match");
assert.notEqual(grade("oldu", ["öldü"]), "match");
assert.equal(date(new Date("2026-01-01T21:00Z")), "2026-01-02");
import { schedule, history } from "./reviews.ts";
const one = { id: "a", time: 100000, g: 3 },
  two = { id: "b", time: 200000, g: 4 };
assert.deepEqual(
  schedule({ reviews: [two, one, one] }),
  schedule({ reviews: [one, two] }),
);
assert.deepEqual(
  history([{ id: "c", undo: "b", time: 300000, g: 1 }, two, one]),
  [one],
);
assert.deepEqual(
  history([two, { ...one, time: 99999999, received: 100000 }])[0].id,
  "a",
);
import { scenes, branch } from "./scenes.ts";
assert.equal(scenes.length, 24);
for (const i of scenes.keys()) {
  const paths = new Set();
  for (const a of [0, 1])
    for (const b of [0, 1]) {
      const lines = branch(i, a, b);
      assert.equal(lines.length, 7);
      assert.ok(lines.every((x) => x?.trim()));
      paths.add(lines.join("|"));
    }
  assert.equal(paths.size, 4);
}
import {
  qualified,
  streak,
  zoneValid,
  shift,
  calendar,
  performanceFor,
} from "./progress.ts";
const day = "2026-12-18",
  a = {
    day,
    action: "review 0",
    review: { prompt: "a" },
    answer: "1",
    time: 1,
  };
assert.deepEqual(calendar([], [a, a, { ...a, action: "reveal" }]), []);
assert.deepEqual(
  calendar(
    [],
    [a, { ...a, review: { prompt: "b" } }, { ...a, action: "attempt parkta" }],
  ),
  [day],
);
assert.equal(streak([day, day, shift(day, -1)], day).current, 2);
assert.equal(streak([day], shift(day, 8)).current, 0);
assert.equal(streak([day], shift(day, 8)).longest, 1);
assert.equal(shift("2024-02-28", 1), "2024-02-29");
assert.equal(zoneValid("Unknown/Town"), false);
assert.equal(
  date(new Date("2026-01-01T21:00Z"), "Europe/London"),
  "2026-01-01",
);
assert.equal(
  performanceFor(
    [
      { ...a, action: "retry A1-2.1/6 independent" },
      { ...a, action: "recall A1-2.1/6 independent", time: 2 },
    ],
    day,
  ).correct,
  0,
);
import { parseCSV, exportNotes, mapNotes } from "./csv.ts";
const note = {
  tr: "İstanbul, ışık",
  en: '"hello"\nworld',
  ar: "مرحباً",
  deck: "=2+2",
  tags: "@x",
};
const csv = exportNotes([note]);
assert.ok(csv.includes("'=2+2"));
assert.ok(csv.includes("'@x"));
assert.deepEqual(
  mapNotes(parseCSV(csv), { tr: 0, en: 1, ar: 2, deck: 3, tags: 4 })[0],
  note,
);
assert.throws(() => parseCSV('tr,en\na,"b'));
assert.throws(() => mapNotes([["t"], ["x"]], { tr: 0, en: 0 }));
import { merge } from "./merge.ts";
const original = { tr: "Çay", en: "Tea", id: "tea", reviews: [] };
const left = { ...original, tr: "Çay!", revision: "a", base: "original" };
const right = { ...original, en: "Black tea", revision: "b", base: "original" };
for (const [first, second] of [
  [left, right],
  [right, left],
]) {
  const merged = merge({ cards: [first] }, { cards: [second] }, 0).cards;
  assert.equal(merged.find((x) => x.id === "tea").en, "Black tea");
  assert.equal(merged.find((x) => x.suspended).tr, "Çay!");
}
const deleted = { ...left, deleted: true };
assert.equal(
  merge({ cards: [deleted] }, { cards: [right] }, 0).cards.find(
    (x) => x.id === "tea",
  ).deleted,
  true,
);
assert.equal(
  merge({ cards: [deleted] }, { cards: [original] }, 0).cards[0].deleted,
  true,
);

import { pairs } from "./progress.ts";
const initialTry = {
  day: "2026-12-26",
  action: "retry A1-1.1/6 independent",
  answer: "Ada",
  time: 1,
};
const freshTry = {
  day: "2027-01-02",
  action: "delayed A1-1.1 compare",
  answer: "Ben Ada",
  time: 2,
};
assert.equal(pairs([initialTry], "2027-01-01").due.length, 0);
assert.equal(pairs([initialTry, initialTry], freshTry.day).due.length, 1);
assert.equal(
  pairs([{ ...initialTry, action: "recall A1-1.1/6 aided" }], freshTry.day).due
    .length,
  0,
);
assert.equal(
  pairs([freshTry, initialTry, freshTry], freshTry.day).done.length,
  1,
);

import { queue, promptID } from "./reviews.ts";
const basePrompt = {
  id: "study",
  tr: "Ben geldim.",
  en: "I arrived.",
  variants: "all",
  cloze: "geldim",
  reviews: [],
};
const gradedPrompt = {
  ...basePrompt,
  reviews: [{ id: "go", g: 3, time: 1000000 }],
};
assert.deepEqual(
  queue([basePrompt], true).map((x) => x.kind),
  ["production", "recognition", "cloze"],
);
assert.equal(queue([basePrompt], false).length, 4);
assert.equal(
  queue([gradedPrompt, { ...basePrompt, id: "second" }], false, 1000001)[0]
    .index,
  1,
);
assert.equal(+schedule(gradedPrompt, "recognition").due, 0);
assert.ok(+schedule(gradedPrompt).due > 1000000);
assert.equal(promptID("study"), "study");
assert.equal(promptID("study", "cloze"), "study::cloze");
assert.equal(queue([{ ...basePrompt, deleted: true }], false).length, 0);
assert.equal(queue([{ ...basePrompt, cloze: "missing" }], false).length, 3);

assert.equal(grade("  İŞTE!  ", ["işte"]), "match");
assert.equal(
  pairs(
    [{ ...initialTry, action: "recall A1-12.1/6 independent" }],
    freshTry.day,
  ).due[0].id,
  "A1-12.1",
);

import { validate } from "./backup.ts";
const snapshot = {
  version: 1,
  state: {
    step: 0,
    days: [],
    completed: [],
    course: {
      unit: "",
      lesson: 0,
      step: 0,
      text: "",
      hint: false,
      assisted: false,
    },
    cards: [original],
  },
  events: [],
};
assert.deepEqual(validate(snapshot.state, snapshot), {
  state: snapshot.state,
  events: [],
});
for (const state of [
  { cards: [original, original] },
  { days: ["2026-02-30"] },
  { cards: [{ ...original, reviews: [{ time: 1, g: 9 }] }] },
]) {
  assert.throws(() =>
    validate(snapshot.state, {
      ...snapshot,
      state: { ...snapshot.state, ...state },
    }),
  );
}

import { plan, searchable, evaluate, evidence, retained } from "./study.ts";
assert.equal(searchable("  İŞIK "), searchable("isik"));
const ex = {
  expected: "parkta",
  concept: "place",
  variants: ["parkın içinde"],
};
assert.equal(evaluate("parktan", ex), "origin");
assert.equal(evaluate("Parkın içinde.", ex), "alternative");
assert.equal(evaluate("parkda", ex), "harden");
assert.equal(evaluate("parkte", ex), "harmony");
assert.equal(evaluate("burada", ex), "compare");
const opts = {
  unit: "A1-1",
  resume: true,
  weak: "place/0",
  due: 4,
  seconds: 20,
  repair: false,
  delayed: true,
  recovery: false,
  mute: false,
  goal: "Work",
};
for (const n of [5, 10, 15, 20, 30, 45]) {
  const steps = plan(n, opts);
  assert.deepEqual(plan(n, opts), steps);
  assert.equal(
    steps.reduce((sum, s) => sum + s.minutes, 0),
    n,
  );
}
assert.ok(
  !plan(45, { ...opts, mute: true, unit: "" }).some(
    (x) => x.url === "/listen" || x.url.startsWith("/unit/"),
  ),
);
assert.equal(
  evidence(
    [{ action: "study place-1 pass guided exact", day: "2026-01-01" }],
    "place-1",
  ).status,
  "Practising",
);
assert.equal(
  retained(
    [
      { g: 3, time: 0 },
      { g: 4, time: 100 },
    ],
    "UTC",
  ),
  false,
);
assert.equal(
  retained(
    [
      { g: 3, time: 0 },
      { g: 4, time: 86400000 },
    ],
    "UTC",
  ),
  true,
);

assert.match(
  recallFeedback("bugün ben geldim", ["Ben bugün geldim."]),
  /order/,
);
assert.match(recallFeedback("Ben geldim", ["Ben bugün geldim."]), /more word/);
assert.match(recallFeedback("Ankarada", ["Ankara’da"]), /apostrophe/);
assert.equal(recallFeedback("evdeyim", ["Evdeyim."]), "match");
assert.equal(
  recallFeedback("Dönüyorum", ["Evdeyim."]),
  "Compare your wording with the model.",
);

assert.equal(
  streak(["2026-02-30", "2026-13-99", "2027-01-01"], "2026-03-01").longest,
  0,
);
assert.equal(streak(["2026-03-07"], "2026-03-08").current, 1);
assert.equal(streak(["2026-03-07"], "2026-03-09").current, 0);
for (const [iso, local] of [
  ["2026-03-08T04:59Z", "2026-03-07"],
  ["2026-03-08T05:00Z", "2026-03-08"],
  ["2026-03-09T04:00Z", "2026-03-09"],
  ["2026-11-01T06:30Z", "2026-11-01"],
])
  assert.equal(date(new Date(iso), "America/New_York"), local);
assert.equal(plan(0, opts).length, 0);
assert.equal(
  plan(3, { ...opts, weak: "bookalphabet" })[0].url,
  "/grammar/bookalphabet",
);

import { weakAreas, revisit } from "./study.ts";
const miss = {
  day: "2026-01-01",
  time: 1,
  answer: "parkda",
  action: "study place-1 retry independent harden",
};
const twice = [miss, { ...miss, time: 2 }];
assert.equal(weakAreas([miss], day).length, 0);
assert.equal(weakAreas(twice, "2026-01-02")[0].concept, "Case endings");
for (const mode of ["guided", "independent"])
  assert.equal(
    weakAreas(
      [
        ...twice,
        {
          ...miss,
          day: "2026-01-02",
          time: 3,
          action: "study place-1 pass " + mode + " exact",
        },
      ],
      "2026-01-02",
    ).length,
    mode === "guided" ? 1 : 0,
  );
assert.equal(revisit("booklocative"), "booklocative");
assert.equal(revisit("place-2"), "place/2");

import { weeklyForms } from "./study.ts";
assert.deepEqual(
  weeklyForms(
    [
      ...twice,
      { ...miss, action: "study place-2 pass independent exact" },
      { ...miss, action: "study place-3 pass guided exact" },
    ],
    [miss.day],
  ),
  [["Case endings", { right: 1, total: 2 }]],
);

import { dialogueMeaning } from "./dialogue.ts";
for (const i of [21, 22, 23])
  for (const line of scenes[i].slice(2)) {
    const meaning = dialogueMeaning(i, line);
    assert.ok(meaning[0].length && /\p{Script=Arabic}/u.test(meaning[1]));
  }
