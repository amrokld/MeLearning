import { grade, location, date } from "./logic.ts";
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
