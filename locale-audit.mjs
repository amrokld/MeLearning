import { parse } from "@babel/parser";
import fs from "node:fs";
import assert from "node:assert/strict";
const read = (file) => fs.readFileSync(file, "utf8");
const files = fs.readdirSync(".").filter((f) => f.endsWith(".tsx"));
const messages = JSON.parse(read("interface.json")),
  activity = JSON.parse(read("lessonLanguage.json"));
const labels = new Set(),
  calls = [],
  untranslated = [],
  dynamic = [];
for (const [name, dict] of Object.entries({ messages, activity }))
  for (const [key, pair] of Object.entries(dict)) {
    assert.ok(
      Array.isArray(pair) &&
        pair.length === 2 &&
        pair.every((v) => typeof v === "string" && v.trim().length),
      name + " " + key,
    );
  }
for (const f of files) {
  const root = parse(read(f), {
    sourceType: "module",
    plugins: ["typescript", "jsx"],
  });
  function visit(n) {
    if (!n || typeof n.type !== "string") return;
    const line = f + "#L" + n.loc.start.line;
    if (
      f === "Setup.tsx" &&
      n.type === "VariableDeclarator" &&
      n.id.name === "labels"
    ) {
      for (const item of n.init.properties) {
        const key = item.key.value ?? item.key.name;
        assert.ok(
          item.value.elements.length === 3 &&
            item.value.elements.every((x) => x.value?.trim()),
          key,
        );
        labels.add(key);
      }
    }
    if (
      n.type === "CallExpression" &&
      n.callee.type === "Identifier" &&
      ["ui", "t", "activity", "translate", "label"].includes(n.callee.name)
    ) {
      const key =
        n.arguments[
          n.callee.name === "translate" || n.callee.name === "label" ? 1 : 0
        ];
      function inspect(arg) {
        if (arg?.type === "StringLiteral")
          calls.push([line, n.callee.name, arg.value.trim()]);
        else if (arg?.type === "ConditionalExpression") {
          inspect(arg.consequent);
          inspect(arg.alternate);
        } else if (
          arg?.type === "MemberExpression" &&
          arg.object.type === "ArrayExpression"
        )
          arg.object.elements.forEach(inspect);
        else
          dynamic.push([
            line,
            read(f).slice(n.start, n.end).replace(/\s+/g, " ").slice(0, 110),
          ]);
      }
      inspect(key);
    }
    if (n.type === "JSXExpressionContainer") {
      function visible(x) {
        if (x.type === "ConditionalExpression") {
          visible(x.consequent);
          visible(x.alternate);
        } else if (x.type === "LogicalExpression") {
          visible(x.right);
        } else if (
          x.type === "StringLiteral" &&
          Object.hasOwn(messages, x.value)
        ) {
          untranslated.push([line, x.value]);
        }
      }
      visible(n.expression);
    }
    if (n.type === "JSXText" && /[A-Za-z]{3}/.test(n.value))
      untranslated.push([line, n.value.trim()]);
    if (
      n.type === "JSXAttribute" &&
      ["placeholder", "title", "aria-label", "alt"].includes(n.name.name) &&
      n.value &&
      n.value.type === "StringLiteral"
    )
      untranslated.push([line, n.value.value]);
    for (const v of Object.values(n))
      if (Array.isArray(v)) v.forEach(visit);
      else visit(v);
  }
  visit(root);
}
const missing = calls.filter(
  ([, fn, k]) =>
    k &&
    !(fn === "activity"
      ? activity[k]
      : messages[k] || (["label", "t"].includes(fn) && labels.has(k))),
);
console.log({
  files: files.length,
  labels: labels.size,
  messages: Object.keys(messages).length,
  activity: Object.keys(activity).length,
  calls: calls.length,
  dynamic: dynamic.length,
  raw: untranslated.length,
});
if (process.argv.includes("--inventory")) console.log(untranslated, dynamic);
assert.deepEqual(missing, []);
const allowed = new Set([
  "English",
  "Hangi modeli arıyorsunuz?",
  "Neredesin?",
  "· Neredesin?",
  "var mı",
  "misiniz",
  "Başka şubenizde var mı?",
  "",
]);
assert.deepEqual(
  untranslated.filter(([, text]) => !allowed.has(text)),
  [],
);
const { glossary, phrases, vocabulary } = JSON.parse(read("study.json"));
const catalog = JSON.parse(read("catalog.json"));
const computed = [
  ...catalog.flatMap((u) => [u.name, u.goal]),
  ...phrases.concat(vocabulary, glossary).flatMap((w) => [w.title, w.pos]),
  ...glossary.flatMap((g) => g.items.map((w) => w.pos)),
];
for (const k of new Set(computed.filter(Boolean))) assert.ok(messages[k], k);
for (const [k, v] of Object.entries(messages)) {
  const params = (text) => (text.match(/\{[a-z]+\}/gi) ?? []).sort();
  for (const translation of v)
    assert.deepEqual(params(translation), params(k), k);
}
