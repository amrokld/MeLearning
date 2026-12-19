export function clean(t: string) {
  return t
    .normalize("NFC")
    .toLocaleLowerCase("tr")
    .replace(/[’‘]/g, "'")
    .trimEnd()
    .replace(/[.!?]+$/, "")
    .trim()
    .replace(/\s+/g, " ");
}
export function grade(t: string, keys: string[]) {
  const fold = (s: string) =>
    clean(s).replace(/[çğıöşü]/g, (c) => "cgiosu"["çğıöşü".indexOf(c)]);
  return keys.some((k) => clean(k) === clean(t))
    ? "match"
    : keys.some((k) => fold(k) === fold(t))
      ? "Check Turkish letters. Meaning can change."
      : "Compare your wording with the model.";
}
export function location(root: string) {
  if (!["ev", "park", "iş", "okul"].includes(root))
    throw Error("Unsupported root");
  const v = root.match(/[aeıioöuü]/g)!.at(-1)!,
    last = root.at(-1)!,
    back = "aıou".includes(v);
  return {
    v,
    last,
    parts: [
      root,
      ("fstkçşhp".includes(last) ? "t" : "d") + (back ? "a" : "e"),
      "y",
      back ? "ım" : "im",
    ],
  };
}
export function date(d = new Date(), timeZone = "Europe/Istanbul") {
  return d.toLocaleDateString("sv-SE", { timeZone });
}

/** Describe surface differences without judging unlisted meanings. */
export function recallFeedback(answer: string, models: string[]) {
  const result = grade(answer, models);
  if (result !== "Compare your wording with the model.") return result;
  const words = clean(answer).split(" ");
  for (const model of models) {
    const target = clean(model).split(" ");
    if (
      words.length === target.length &&
      [...words].sort().join(" ") === [...target].sort().join(" ")
    )
      return "Same words. Compare their order with the example.";
    if (
      target.length === words.length + 1 &&
      target.some(
        (_, i) =>
          target.filter((_, j) => i !== j).join(" ") === words.join(" "),
      )
    )
      return "The example has one more word. Find where it fits.";
    if (
      target.length === words.length &&
      target.every(
        (w, i) =>
          w === words[i] || w.replace(/'/g, "") === words[i].replace(/'/g, ""),
      )
    )
      return "Compare the apostrophe before the ending.";
  }
  return result;
}
