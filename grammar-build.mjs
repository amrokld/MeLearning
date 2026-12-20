import fs from "node:fs";
import assert from "node:assert/strict";
const refs = JSON.parse(fs.readFileSync("grammarSources.json", "utf8"));
const correction = new Set(
  "two hypothesis show questions plural exist possess compound toward from with count infinitive now nownegative command report ability unable wish compare passive cause voices verbal subject qualities embedded when nested concede limit negation connectors morph loss embedding modality aspect presuppose academic implicit register editing".split(
    " ",
  ),
);
const cross =
  "two:four harden:soften bare:object toward:object locative:from locative:toward locative:links negative:nownegative exist:possess genitive:compound show:people roots:derive now:habit future:now past:report particle:nownegative ki:links ability:unable need:modality if:hypothesis regret:implicit subject:relative purpose:reason immediate:when chain:duration focus:literary negation:idiom ambiguity:embedded voices:passive register:academic"
    .split(" ")
    .map((x) => x.split(":"));
const sourceGroups = {
  AL: "alphabet casing",
  ST: "syllables",
  PO: "possess genitive compound ambiguity",
  PP: "links before concede",
  Y: "people show",
  L: "alphabet two",
  H: "alphabet casing vowels sounds two four harden soften buffer plural loss",
  S: "locative particle links ki nownegative rhetoric",
  P: "writing casing",
  Z: "syllables",
  A: "toward locative from object genitive",
  O: "object bare",
  U: "toward",
  T: "roots derive jobs",
  R: "nested subject relative qualities",
  W: "order adjective focus literary",
  B: "ability unable modality",
  E: "report modality layer",
  V: "passive voices cause stack",
  I: "now nownegative",
  D: "future planned",
  N: "report layer",
  F: "habit habitno",
};
const groups = {
  alphabet: "Sounds",
  roots: "Structure",
  people: "Reference",
  two: "Harmony",
  plural: "Nouns",
  bare: "Case",
  infinitive: "Predicates",
  past: "Time",
  ability: "Mood",
  compare: "Description",
  ki: "Word building",
  before: "Linking",
  copula: "Narrative",
  passive: "Voice",
  verbal: "Clauses",
  chain: "Linking",
  layer: "Scope",
  nested: "Clauses",
  focus: "Discourse",
  morph: "Structure",
  modality: "Discourse",
  literary: "Interpretation",
  idiom: "Style",
};
const aliases = {
  locative:
    "İsmin -de hâli bulunma hali -da -de -ta -te -DA yer حالة المكان الظرفية",
  object: "belirtme yükleme -ı -i -(y)I",
  toward: "-a -e yönelme hali",
  from: "-dan -den -tan -ten",
  particle: "mı mi mu mü soru edatı",
  report: "-miş -mış öğrenilen geçmiş",
  past: "-di -dı",
  habit: "simple present",
  now: "-iyor şimdiki zaman",
  roots: "suffix ordering",
};
const recalls = new Map(
  fs
    .readFileSync("content/recall.txt", "utf8")
    .trim()
    .split(/\r?\n/)
    .map((line) => {
      const [id, ...data] = line.split("|");
      return [id, data];
    }),
);
const tables = fs
  .readFileSync("content/grammar-tables.txt", "utf8")
  .trim()
  .split(/\r?\n/)
  .map((line) => {
    const fields = line.split("|");
    assert.equal(fields.length, 4, line);
    const [id, tr, en, ar] = fields;
    assert.ok(id && tr && en && /[ء-ي]/u.test(ar), line);
    return { id, tr, en, ar };
  });
const gaps = JSON.parse(fs.readFileSync("content/grammar-gaps.json", "utf8"));
const topics = [];
let level, base, category;
for (const line of fs
  .readFileSync("content/grammar.txt", "utf8")
  .trim()
  .split(/\r?\n/)) {
  if (line.startsWith("#")) {
    [level, base] = line.slice(1).split(" ");
    continue;
  }
  const [head, en, ar, a, b, wrong, contrast] = line.split("|");
  const [id, tr, title, arabic] = head.split("/");
  category = groups[id] ?? category;
  const [parts, meaning, gloss, ...alternatives] = recalls.get(id);
  const examples = [a, b, [parts, meaning, gloss].join("/")].map((x) => {
    const [parts, en, ar] = x.split("/");
    return { parts, tr: parts.replaceAll("·", ""), en, ar };
  });
  const [note, noteAr] = contrast.split("/");
  const sources = [
    ...new Set([
      base,
      "G",
      ...Object.entries(sourceGroups)
        .filter(([, ids]) => ids.split(" ").includes(id))
        .map(([k]) => k),
    ]),
  ];
  const prior = topics.at(-1);
  const target = +correction.has(id);
  const formula = examples[target].parts.replaceAll("·", " + ");
  const related = cross
    .filter((pair) => pair.includes(id))
    .flat()
    .filter((x) => x !== id);
  const exercises = [
    "recognise",
    "gap",
    "repair",
    "translate",
    "order",
    "produce",
  ].map((type, i) => ({
    type,
    index: [target, target, target, 2, 1 - target, 2][i],
    answer:
      i === 1
        ? (gaps[id]?.answer ?? examples[target].parts.split(/[ ·]/).at(-1))
        : examples[[target, target, target, 2, 1 - target, 2][i]].tr,
  }));
  topics.push({
    id,
    slug: "book" + id,
    level,
    category,
    order: topics.length + 1,
    gap: gaps[id] ?? null,
    formula,
    table: tables.filter((x) => x.id === id),
    prerequisites: prior ? [prior.id] : [],
    related,
    sources,
    version: 1,
    status: "draft",
    tr,
    title,
    arabic,
    en,
    ar,
    alternatives,
    examples,
    wrong,
    target,
    note,
    noteAr,
    aliases: aliases[id] ?? "",
    exercises,
  });
}
assert.equal(recalls.size, topics.length);
const ids = new Set();
const required = (s, id) =>
  assert.ok(
    typeof s === "string" && s.trim() && s.normalize("NFC") === s,
    id + " missing or non-normalised " + s,
  );
for (const [i, t] of topics.entries()) {
  const { id } = t;
  assert.ok(
    /^[a-z]+$/.test(id) &&
      !ids.has(id) &&
      t.order === i + 1 &&
      t.prerequisites.every((x) => ids.has(x)),
    id,
  );
  ids.add(id);
  if (!t.related.length) t.related.push((topics[i + 1] ?? topics[i - 1]).id);
  assert.ok(
    t.related.every((x) => topics.some((y) => y.id === x) && x !== id),
    id,
  );
  for (const s of [
    t.tr,
    t.title,
    t.arabic,
    t.category,
    t.en,
    t.ar,
    t.note,
    t.noteAr,
    t.wrong,
  ])
    required(s, id);
  for (const s of [t.ar, t.noteAr, t.arabic, ...t.examples.map((x) => x.ar)])
    assert.match(s, /[ء-ي]/u, id);
  for (const x of t.examples) {
    for (const s of [x.tr, x.en, x.ar, x.parts]) required(s, id);
    if (x.audio) assert.ok(fs.existsSync("public/" + x.audio), id);
  }
  for (const x of t.exercises) {
    required(x.answer, id);
    if (x.type !== "gap") assert.equal(x.answer, t.examples[x.index].tr);
    assert.ok(
      t.examples[2].tr !== t.examples[0].tr &&
        t.examples[2].tr !== t.examples[1].tr,
      t.id,
    );
  }
  assert.notEqual(t.wrong, t.examples[t.target].tr);
  assert.ok(
    t.sources.length &&
      t.sources.every((k) => refs[k]?.url.startsWith("https://")),
    id,
  );
}
for (const [id, item] of Object.entries(gaps)) {
  assert.ok(ids.has(id));
  for (const key of ["prompt", "en", "ar", "answer", "model", "note", "noteAr"])
    required(item[key], id);
}
assert.ok(tables.every((x) => ids.has(x.id)));
const levels = ["0", "A1", "A2", "B1", "B2", "C1", "C2"];
assert.deepEqual([...new Set(topics.map((t) => t.level))], levels);
const counts = levels
  .map((k) => k + " · " + topics.filter((t) => t.level === k).length)
  .join(", ");
console.log(counts);
fs.writeFileSync("grammarBook.json", JSON.stringify(topics, null, 2) + "\n");
fs.writeFileSync(
  "GRAMMAR_COVERAGE.md",
  `# Grammar coverage

${counts}. Level 0 denotes foundations. ${topics.length} topic pages, ${topics.length * 3} translated example records and ${topics.length * 6} activity slots. Some examples recur across concepts. The six stages are recognition, missing component, correction, translation, reconstruction and self-assessed production. Exercise slots reuse two teaching examples and one separate recall model and do not represent six independently authored situations. The supplementary tables contain ${tables.length} additional annotated forms or passages. Previous drills are counted separately.

All rows have bilingual draft explanations, segmented examples and practice validated for structure. No row has professional approval. The source register explains which families were cross-checked. Each prerequisite points to the previous reading in the recommended sequence, not an access restriction. Refer to [research](GRAMMAR_RESEARCH.md).

## Limits

Grouped concepts share pages, including idiom and register contrasts. The inventory is not an exhaustive descriptive grammar. Advanced passages need expansion beyond sentence pairs. Extended auditory stress training, exhaustive verb government, dialects, idiom variation, more independent transfer prompts and human review of Arabic and Turkish are open. Guided examples use surface segmentation, not automatic parsing. Playback depends on available local speech or recorded examples.

| ID | Level | Turkish | English | Arabic | Prior | Related | Sources | Explanation | Examples | Exercises | Review |
|---|---|---|---|---|---|---|---|---|---|---|---|
${topics
  .map((t) =>
    [
      t.id,
      t.level,
      t.tr,
      t.title,
      t.arabic,
      t.prerequisites.join(", ") || "—",
      t.related.join(", "),
      t.sources.join(", "),
      "EN + AR",
      "3",
      "6",
      "Draft",
    ].join(" | "),
  )
  .map((l) => "| " + l + " |")
  .join("\n")}
`,
);
