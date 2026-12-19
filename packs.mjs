import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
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
let prior = null;
for (const band of ["A1", "A2", "B1", "B2"]) {
  const groups = readFileSync("content/" + band.toLowerCase() + ".txt", "utf8")
    .trim()
    .split(/^# /m)
    .slice(1);
  assert.equal(groups.length, 6);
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
      const [task, example] = transfer[ids.size].split("|");
      const [cue, model] = replays[ids.size];
      assert.ok(
        cue && model && cue !== task && model !== tr && model !== example,
        lid,
      );
      assert.ok(task && example && example !== tr);
      const scene = scenes[ids.size];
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
    const dialogue = dialogs[index.length].split("|");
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
    "6 draft units, 18 unique targets, 0 reviewed, 24 synthetic clips, 0 human recordings",
  );
}
assert.equal(unique.size, 72);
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
  for (const l of p.lessons)
    phrases.push({
      id: l.id,
      tr: l.tr,
      en: l.en,
      ar: l.arabic,
      example: l.scene?.[0] ?? l.example,
      unit: u.id,
      pos: "phrase",
      title: u.name,
    });
}
writeFileSync(
  "study.json",
  JSON.stringify({ glossary, phrases }, null, 2) + "\n",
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
