import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  decline,
  harmony,
  verbs,
  persons,
  nouns,
  conjugate,
  verbMeaning,
  lookup,
} from "./morphology.ts";
import { evidence, plan } from "./study.ts";
import { merge } from "./merge.ts";
const book = JSON.parse(readFileSync("grammarBook.json", "utf8"));
test("grammar graph and independent prompts", () => {
  assert.equal(book.length, 100);
  const seen = new Set();
  for (const t of book) {
    assert.ok(t.prerequisites.every((x) => seen.has(x)));
    assert.ok(!seen.has(t.id));
    seen.add(t.id);
    assert.equal(t.exercises[3].answer, t.examples[2].tr);
    assert.ok(t.examples.slice(0, 2).every((x) => x.tr !== t.examples[2].tr));
    assert.match(t.slug, /^book[a-z]+$/);
  }
  assert.equal(lookup("İŞ"), "iş");
  assert.equal(lookup("IŞIK"), "ışık");
  assert.notEqual(lookup("sık"), lookup("sik"));
});
test("suffix order, lexical alternations and harmonic classes", () => {
  for (const [s, caseNo, x] of [
    ["park", 3, "parkta"],
    ["ev", 3, "evde"],
    ["iş", 3, "işte"],
    ["okul", 3, "okulda"],
    ["ağız", 1, "ağzı"],
    ["ağaç", 2, "ağaca"],
    ["kitap", 1, "kitabı"],
    ["saat", 2, "saate"],
    ["araba", 5, "arabanın"],
    ["şehir", 1, "şehri"],
    ["renk", 1, "rengi"],
  ])
    assert.equal(decline(s, false, false, caseNo).value, x);
  assert.equal(decline("ev", true, true, 4).value, "evlerimizden");
  assert.equal(decline("araba", false, true, 3).value, "arabamızda");
  assert.equal(decline("kitap", false, true, 1).value, "kitabımızı");
  assert.equal(harmony("göl").I, "ü");
  assert.throws(() => decline("unknown", false, false, 0));
  for (const [s] of nouns)
    for (let i = 0; i < 7; i++)
      for (let flags = 0; flags < 4; flags++) {
        const a = decline(s, !!(flags & 1), !!(flags & 2), i);
        assert.equal(a.parts.join(""), a.value);
      }
});
test("conjugation fixtures and complete supported grid", () => {
  for (const [name, t, p, n, q, x] of [
    ["gel", 1, 1, 1, 1, "gelmedin mi?"],
    ["yaz", 2, 0, 0, 1, "yazmış mıyım?"],
    ["git", 3, 0, 0, 0, "gideceğim"],
    ["git", 3, 3, 1, 0, "gitmeyeceğiz"],
    ["de", 3, 2, 0, 0, "diyecek"],
    ["ye", 0, 1, 0, 1, "yiyor musun?"],
    ["git", 1, 5, 0, 1, "gittiler mi?"],
    ["gel", 4, 3, 1, 0, "gelmeyiz"],
    ["gel", 4, 0, 1, 1, "gelmez miyim?"],
    ["al", 4, 0, 0, 0, "alırım"],
    ["oku", 0, 2, 1, 0, "okumuyor"],
    ["başla", 0, 0, 0, 0, "başlıyorum"],
    ["et", 4, 2, 0, 0, "eder"],
    ["ye", 3, 5, 0, 1, "yiyecekler mi?"],
  ])
    assert.equal(
      conjugate(
        verbs.findIndex((v) => v[1] === name),
        t,
        p,
        !!n,
        !!q,
      ).value,
      x,
    );
  for (const i of verbs.keys())
    for (const j of persons.keys())
      for (let t = 0; t < 5; t++)
        for (let f = 0; f < 4; f++) {
          const args = [i, t, j, !!(f & 1), !!(f & 2)];
          const { parts, value } = conjugate(...args);
          assert.equal(value, parts.join("") + (f & 2 ? "?" : ""));
          const { en, ar } = verbMeaning(...args);
          assert.match(ar, /[ء-ي]/u);
          assert.doesNotMatch(en + ar + value, /undefined|NaN|  /);
        }
  assert.throws(() => conjugate(999, 0, 0, false, false));
});
test("evidence and planner handoff survive restore validation", () => {
  const id = "booklocative";
  const event = (day, independent) => ({
    day,
    answer: "okuldayım",
    time: Date.parse(day),
    action:
      "study " +
      id +
      " pass " +
      (independent ? "independent" : "guided") +
      " translate",
  });
  const rows = [event("2026-02-08", false)];
  assert.equal(evidence(rows, id).status, "Practising");
  rows.push(event("2026-02-09", true));
  assert.equal(evidence(rows, id).status, "Demonstrated independently");
  rows.push(event("2026-02-10", true));
  assert.equal(evidence(rows, id).status, "Retained over time");
  const steps = plan(15, {
    due: 0,
    seconds: 20,
    unit: "A1-1",
    resume: false,
    weak: id,
    repair: false,
    delayed: false,
    recovery: false,
    mute: false,
    goal: "Work",
  });
  assert.ok(steps.some((s) => s.url === "/grammar/" + id));
  const session = { started: 0, index: 0, end: 0, budget: 15, skips: 0, steps };
  assert.doesNotThrow(() =>
    merge(
      { session, cards: [], errors: [], wins: [], days: [], completed: [] },
      { session },
      Date.now(),
    ),
  );
});

import { topics, repairTopic } from "./repairTopics.ts";
import { prompts } from "./repairPrompts.ts";
import { readings } from "./reading.ts";
test("repair content is addressable and bilingual, listening clips are bundled", () => {
  const slugs = new Set(
    JSON.parse(readFileSync("grammarBook.json", "utf8")).map((x) => x.slug),
  );
  const clips = JSON.parse(readFileSync("voices.json", "utf8")).starter;
  const messages = JSON.parse(readFileSync("interface.json", "utf8"));
  assert.equal(topics.length, 9);
  for (const [key, name, slug] of topics) {
    assert.ok(slugs.has(slug) && messages[name], name);
    assert.equal(prompts[key].length, 4);
    for (const [i, [en, ar, tr, example]] of prompts[key].entries()) {
      assert.ok(en && example && tr && /\p{Script=Arabic}/u.test(ar));
      const id =
        (key === "listening" ? "listen-" : "") +
        "coach-" +
        (key === "case" ? "" : key + "-") +
        i;
      assert.equal(repairTopic(id)[0], key);
      if (key === "listening") assert.ok(clips[tr], tr);
    }
  }
  assert.equal(Object.keys(readings).length, 6);
  for (const [slug, r] of Object.entries(readings)) {
    assert.ok(slugs.has(slug) && r.choices[r.answer] && r.text.length > 140);
    assert.ok(r.question[1] && r.reason[1]);
  }
});

test("Turkish examples and bilingual corrections stay aligned with the published lessons", () => {
  const study = JSON.parse(readFileSync("study.json", "utf8"));
  const changes = JSON.parse(readFileSync("content/lesson-edits.json", "utf8"));
  assert.equal(study.phrases.length, 138);
  for (const [id, edit] of Object.entries(changes)) {
    const phrase = study.phrases.find((p) => p.id === id);
    assert.equal(phrase.tr, edit.tr);
    assert.equal(phrase.ar, edit.arabic);
    if (edit.en) assert.equal(phrase.en, edit.en);
  }
  for (const topic of book) {
    for (const e of topic.examples) {
      assert.equal(e.parts.replaceAll("·", ""), e.tr);
      assert.match(e.ar, /[ء-ي]/u);
      assert.doesNotMatch(e.tr, /gitece/iu);
    }
  }
  assert.equal(
    book.find((t) => t.id === "concede").examples[0].tr,
    "Yağsa bile gideceğiz.",
  );
  for (const word of [
    "bin",
    "ne",
    "nasılsın",
    "şarj aleti",
    "on dört",
    "iyi akşamlar",
  ]) {
    const e = study.vocabulary.find((w) => w.tr === word);
    assert.ok(
      (
        " " +
        e.example.toLocaleLowerCase("tr").replace(/[^\p{L}]+/gu, " ") +
        " "
      ).includes(" " + word + " "),
      word,
    );
  }
});
