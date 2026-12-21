import "./grammar-build.mjs";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
// Keep published v1 pack bytes stable. Apply wording changes after integrity checks.
const edits = JSON.parse(readFileSync("content/lesson-edits.json", "utf8"));
const ids = new Set(),
  unique = new Set(),
  index = [];
mkdirSync("public/course", { recursive: true });
const scenes = readFileSync("content/scenes.txt", "utf8")
  .trim()
  .split(/\r?\n/)
  .map((row) => row.split("|"));
assert.equal(scenes.length, 72);
for (const col of [0, 1, 2])
  assert.equal(new Set(scenes.map((x) => x[col])).size, 72);
const dialogs = readFileSync("content/dialogues.txt", "utf8")
  .trim()
  .split(/\r?\n/);
assert.equal(dialogs.length, 24);
const transfer = readFileSync("content/transfer.txt", "utf8")
  .trim()
  .split(/\r?\n/);
assert.equal(new Set(transfer).size, 72);
const replays = readFileSync("content/replay.txt", "utf8")
  .trim()
  .split(/\r?\n/)
  .map((x) => x.split("|"));
assert.equal(replays.length, 72);
for (const col of [0, 1])
  assert.equal(new Set(replays.map((row) => row[col])).size, 72);
const voices = JSON.parse(readFileSync("voices.json", "utf8"));
function clip(hash) {
  assert.match(hash, /^[a-f0-9]{64}$/);
  const file = readFileSync("audio-source/" + hash + ".mp3");
  assert.equal(createHash("sha256").update(file).digest("hex"), hash);
  assert.ok(file.length > 1000);
  return file;
}
mkdirSync("public/voice", { recursive: true });
for (const h of Object.values(voices.starter))
  writeFileSync("public/voice/" + h + ".mp3", clip(h));
const extension = new Map();
const lessonExtras = {};
const extensionText = readFileSync("content/extension.txt", "utf8")
  .trim()
  .split(/^# /m)
  .slice(1);
for (const group of extensionText) {
  const [header, ...rows] = group.trim().split(/\r?\n/);
  const [id, name, ar, turkish, goal, ...dialogue] = header.split("|");
  assert.ok(
    /^A[12]-\d+$/.test(id) &&
      !extension.has(id) &&
      rows.length === 3 &&
      dialogue.length === 7 &&
      turkish,
  );
  const lines = rows.map((line, i) => {
    const fields = line.split("|");
    assert.ok(
      fields.length === 14 && fields.every((x) => x.trim() === x && x),
      line,
    );
    const [
      chunks,
      en,
      arabic,
      key,
      other,
      why,
      note,
      before,
      after,
      alt,
      task,
      example,
      cue,
      model,
    ] = fields;
    const words = chunks.split(" / ");
    assert.equal(words.length, 3, line);
    lessonExtras[id + "." + (i + 1)] = {
      scene: [before, after, alt],
      task,
      example,
      cue,
      model,
    };
    return [words.join(" "), en, arabic, ...words, why, note, key, other].join(
      "|",
    );
  });
  extension.set(id, {
    body: [
      [
        name,
        ar,
        goal,
        lessonExtras[id + ".1"].task,
        lessonExtras[id + ".3"].cue,
      ].join("|"),
      ...lines,
    ].join("\n"),
    dialogue,
    turkish,
  });
}
assert.equal(extension.size, 22);
let prior = null,
  legacyUnit = 0;
const reference = JSON.parse(readFileSync("content/v1.json", "utf8"));
for (const band of ["A1", "A2", "B1", "B2"]) {
  const groups = readFileSync("content/" + band.toLowerCase() + ".txt", "utf8")
    .trim()
    .split(/^# /m)
    .slice(1);
  assert.equal(groups.length, 6);
  const size = band === "A1" ? 20 : band === "A2" ? 14 : 6;
  for (let n = 7; n <= size; n++)
    groups.push(extension.get(band + "-" + n).body);
  // Legacy units hash their original prerequisite. Keep that input immutable.
  if (legacyUnit) prior = ["A1", "A2", "B1"][legacyUnit / 6 - 1] + "-6.3";
  for (const [i, group] of groups.entries()) {
    const [header, ...lines] = group.trim().split(/\r?\n/);
    const [name, ar, goal, mission, checkpoint] = header.split("|");
    const id = band + "-" + (i + 1);
    assert.ok(name && ar && goal && mission && checkpoint);
    assert.equal(lines.length, 3);
    const lessons = lines.map((line, n) => {
      const fields = line.split("|");
      assert.equal(fields.length, 10, line);
      assert.ok(
        fields.every((t) => t.trim().length > 0 && t.normalize("NFC") === t),
      );
      const [tr, en, arabic, x, y, z, why, note, key, other] = fields;
      assert.ok(/[ء-ي]/u.test(arabic) && /[ء-ي]/u.test(note));
      assert.equal(tr, [x, y, z].join(" "));
      assert.ok(tr.includes(key) && key !== other && !unique.has(tr), tr);
      unique.add(tr);
      const lid = id + "." + (n + 1);
      assert.ok(!ids.has(lid) && (!prior || ids.has(prior)));
      if (!lessonExtras[lid]) {
        const pos = legacyUnit * 3 + n;
        const [task, example] = transfer[pos].split("|");
        const [cue, model] = replays[pos];
        lessonExtras[lid] = { task, example, cue, model, scene: scenes[pos] };
      }
      const { task, example, cue, model, scene } = lessonExtras[lid];
      assert.ok(
        cue && model && cue !== task && model !== tr && model !== example,
        lid,
      );
      assert.ok(task && example && example !== tr);
      assert.ok(scene, lid);
      assert.ok(
        scene.length === 3 &&
          scene.every(
            (part) =>
              part.trim() && part !== tr && part === part.normalize("NFC"),
          ),
        lid,
      );
      const l = {
        task,
        example,
        id: lid,
        prerequisite: prior,
        tr,
        en,
        arabic,
        chunks: [x, y, z],
        why,
        note,
        key,
        other,
      };
      ids.add(lid);
      prior = lid;
      return l;
    });
    const dialogue =
      extension.get(id)?.dialogue ?? dialogs[legacyUnit++].split("|");
    assert.equal(dialogue.length, 7);
    assert.equal(new Set(dialogue).size, 7);
    assert.ok(dialogue.every((t) => t.trim()));
    let media = 0;
    const clips = [...lessons.map((l) => l.tr), dialogue[0]].map((t) => {
      const h = voices.course[t],
        bytes = clip(h),
        url = "/course/" + h + ".mp3";
      media += bytes.length;
      writeFileSync("public" + url, bytes);
      return url;
    });
    const data = JSON.stringify({
      audio: Object.fromEntries(
        [...lessons.map((l) => l.tr), dialogue[0]].map((t) => [
          t,
          "/course/" + voices.course[t] + ".mp3",
        ]),
      ),
      dialogue,
      id,
      version: 1,
      lessons,
      mission,
      checkpoint,
    });
    const hash = createHash("sha256").update(data).digest("hex");
    const url = "/course/" + id + "-" + hash.slice(0, 12) + ".json";
    if (i < 6)
      assert.equal(hash, reference[id], "Breaking published unit " + id);
    writeFileSync("public" + url, data);
    index.push({
      id,
      name,
      ar,
      goal,
      hash,
      url,
      clips,
      bytes: Buffer.byteLength(data) + media,
      topics: lessons.map((l) => l.key),
    });
  }
  console.log(
    band,
    size,
    "draft units,",
    size * 3,
    "targets,",
    size * 4,
    "synthetic clips",
  );
}
for (const key of Object.keys(edits)) assert.ok(ids.has(key), key);
assert.equal(unique.size, 138);
assert.equal(legacyUnit, 24);
assert.equal(Object.keys(lessonExtras).length, 138);
for (const k of ["cue", "task", "model"])
  assert.equal(
    new Set(Object.values(lessonExtras).map((l) => l[k])).size,
    138,
    k,
  );
writeFileSync(
  "lessonExtras.json",
  JSON.stringify(
    Object.fromEntries(
      [...ids].map((id) => {
        const { scene, cue, model } = lessonExtras[id];
        return [id, { scene, cue, model }];
      }),
    ),
    null,
    2,
  ) + "\n",
);
writeFileSync("catalog.json", JSON.stringify(index, null, 2) + "\n");

const topics = new Set(),
  forms = new Set(),
  glossary = [];
for (const group of readFileSync("content/foundations.txt", "utf8")
  .trim()
  .split(/^# /m)
  .slice(1)) {
  const [head, ...rows] = group.trim().split(/\r?\n/);
  const [id, unit, title, en, ar, source] = head.split("|");
  assert.ok(
    !topics.has(id) &&
      /^[a-z]+$/.test(id) &&
      index.some((u) => u.id === unit) &&
      title &&
      en &&
      /[ء-ي]/u.test(ar) &&
      ["SPELL", "HARM"].includes(source),
  );
  topics.add(id);
  assert.ok(rows.length >= 3);
  const items = rows.map((row) => {
    const parts = row.split("|");
    assert.ok(
      parts.length === 8 &&
        parts.every((p) => p.trim() && p.normalize("NFC") === p),
      row,
    );
    const [root, meaning, arabic, pos, tr, translation, gloss, example] = parts;
    assert.ok(
      /[ء-ي]/u.test(arabic) &&
        /[ء-ي]/u.test(gloss) &&
        !forms.has(tr) &&
        example.toLocaleLowerCase("tr").includes(tr.toLocaleLowerCase("tr")),
      row,
    );
    forms.add(tr);
    return {
      root,
      meaning,
      arabic,
      pos,
      tr,
      en: translation,
      ar: gloss,
      example,
    };
  });
  glossary.push({ id, unit, title, en, ar, source, items });
}
const applications = readFileSync("content/applications.txt", "utf8")
  .trim()
  .split(/\r?\n/);
assert.equal(applications.length, glossary.length);
const tasks = new Set();
for (const line of applications) {
  const fields = line.split("|");
  assert.ok(
    fields.length === 10 &&
      fields.every((x) => x.trim() && x === x.normalize("NFC")),
    line,
  );
  const [id, arabic, turkish, en, ar, tr, alternative, later, laterAr, model] =
    fields;
  const topic = glossary.find((g) => g.id === id);
  assert.ok(
    topic &&
      !topic.application &&
      [arabic, ar, laterAr].every((x) => /[ء-ي]/u.test(x)) &&
      tr !== alternative &&
      model !== tr,
  );
  for (const prompt of [en, later]) {
    assert.ok(!tasks.has(prompt));
    tasks.add(prompt);
  }
  topic.application = {
    arabic,
    turkish,
    en,
    ar,
    tr,
    alternative,
    later,
    laterAr,
    model,
  };
}
const phrases = [];
for (const u of index) {
  const p = JSON.parse(readFileSync("public" + u.url, "utf8"));
  for (const l of p.lessons) {
    const edit = edits[l.id];
    if (edit) {
      assert.equal(edit.tr, l.tr, l.id);
      assert.ok(/[ء-ي]/u.test(edit.arabic), l.id);
    }
    phrases.push({
      id: l.id,
      tr: l.tr,
      en: edit?.en ?? l.en,
      ar: edit?.arabic ?? l.arabic,
      example: l.scene?.[0] ?? l.example,
      unit: u.id,
      pos: "phrase",
      title: u.name,
    });
  }
}
const vocabulary = [];
// Reviewed surface forms prevent accidental prefix matches (bin vs bina).
const formsInContext = new Map(
  Object.entries({
    ad: "adınız",
    domates: "domatesin",
    kilo: "kilosu",
    şube: "şubenizde",
    meydan: "meydana",
    sağ: "sağa",
    dönmek: "dönün",
    yapmak: "yapıyorsun",
    gitmek: "gitmiyorum",
    numara: "numaramın",
    gün: "günü",
    ay: "ayın",
    abla: "ablam",
    oda: "odada",
    mutfak: "mutfakta",
    raf: "rafın",
    elbise: "elbiseyi",
    denemek: "deneyebilir",
    metro: "metroyla",
    inmek: "ineceğim",
    kahvaltı: "kahvaltıda",
    içmek: "içiyorum",
    ofis: "ofiste",
    çalışmak: "çalışıyorum",
    yağmak: "yağıyor",
    sinema: "sinemaya",
    "yardım etmek": "yardım eder",
  }),
);
const curatedExamples = new Map(
  Object.entries({
    bin: "Bu bilgisayar bin lira.",
    ne: "Bu ne?",
    nasılsın: "Merhaba Ece, nasılsın?",
    Mısır: "Mısır’da yaşıyorum.",
    şeker: "Çayıma şeker koymuyorum.",
    kuzen: "İki kuzen aynı okulda okuyor.",
    oyun: "Birlikte oyun oynayalım mı?",
    rüzgârlı: "Bugün hava rüzgârlı.",
    "hoş bulduk": "Hoş bulduk, teşekkür ederiz.",
    şu: "Şu kitap senin mi?",
    "iyi akşamlar": "İyi akşamlar, nasılsınız?",
    "güle güle": "Güle güle, yine bekleriz.",
    "hoşça kal": "Hoşça kal, yarın görüşürüz.",
  }),
);
const heads = new Set();
for (const group of readFileSync("content/words.txt", "utf8")
  .trim()
  .split(/^#/m)
  .slice(1)) {
  const [num, ...rows] = group.trim().split(/\r?\n/);
  const unit = "A1-" + num;
  const chapter = index.find((u) => u.id === unit);
  assert.ok(chapter);
  for (const row of rows) {
    const [pos, words] = row.split("|");
    assert.ok(
      [
        "verb",
        "adverb",
        "noun",
        "number",
        "pronoun",
        "phrase",
        "adjective",
      ].includes(pos),
    );
    for (const triple of words.split(";")) {
      const [tr, en, ar] = triple.split("/");
      assert.ok(
        tr &&
          en &&
          ar &&
          /[ء-ي]/u.test(ar) &&
          !heads.has(tr) &&
          tr.normalize("NFC") === tr,
        tr,
      );
      heads.add(tr);
      const head = tr.toLocaleLowerCase("tr");
      const example =
        curatedExamples.get(tr) ??
        phrases.find((p) => {
          if (p.unit !== unit) return false;
          const words =
            " " +
            p.tr.toLocaleLowerCase("tr").replace(/[^\p{L}]+/gu, " ") +
            " ";
          return [head, formsInContext.get(head)].some(
            (form) => form && words.includes(" " + form + " "),
          );
        })?.tr ??
        "";
      vocabulary.push({
        id: "lex-" + Buffer.from(tr).toString("hex"),
        unit,
        title: chapter.name,
        pos,
        tr,
        en,
        ar,
        example,
      });
    }
  }
}
for (const key of curatedExamples.keys()) assert.ok(heads.has(key), key);
assert.ok(heads.size >= 600);
console.log(heads.size, "distinct A1 vocabulary headwords and expressions");
writeFileSync(
  "study.json",
  JSON.stringify({ glossary, phrases, vocabulary }, null, 2) + "\n",
);
console.log(
  topics.size,
  "draft topics",
  forms.size,
  "forms",
  phrases.length,
  "course phrases",
);

const related = glossary.map(({ id, unit, title, application }) => ({
  id,
  unit,
  title,
  ar: application.arabic,
  tr: application.turkish,
}));
writeFileSync("related.json", JSON.stringify(related, null, 2) + "\n");

const labels = JSON.parse(readFileSync("interface.json", "utf8"));
const activities = JSON.parse(readFileSync("lessonLanguage.json", "utf8"));
for (const [key, pair] of [
  ...Object.entries(labels),
  ...Object.entries(activities),
]) {
  assert.equal(pair.length, 2, key);
  assert.ok(
    pair.every((value) => typeof value === "string" && value.trim()),
    key,
  );
}
for (const g of glossary)
  assert.deepEqual(labels[g.title], [
    g.application.arabic,
    g.application.turkish,
  ]);
for (const u of index) {
  for (const key of [u.name, u.goal]) assert.ok(labels[key], key);
  const unit = JSON.parse(readFileSync("public" + u.url, "utf8"));
  for (const key of [
    unit.mission,
    unit.checkpoint,
    ...unit.lessons.flatMap((l) => [l.task, lessonExtras[l.id].cue]),
  ]) {
    assert.ok(activities[key], u.id + " " + key);
  }
}
for (const [band, count] of [
  ["A1", 20],
  ["A2", 14],
])
  assert.equal(index.filter((u) => u.id.startsWith(band + "-")).length, count);
console.log(
  Object.keys(labels).length,
  "interface and course labels,",
  Object.keys(activities).length,
  "activity translations per language",
);
