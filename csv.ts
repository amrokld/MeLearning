export const columns = [
  "tr",
  "en",
  "ar",
  "deck",
  "tags",
  "example",
  "cloze",
  "context",
  "pronunciation",
  "note",
] as const;
type Key = (typeof columns)[number];
export type Note = Partial<Record<Key, string>> & {
  tr: string;
  en: string;
  learning?: boolean;
  variants?: string;
  favourite?: boolean;
  suspended?: boolean;
  deleted?: boolean;
  revision?: string;
  base?: string;
};
export function escapeCell(t: string) {
  const value = /^[\s\uFEFF]*[=+@\-\t\r']/.test(t) ? "'" + t : t;
  return '"' + value.replaceAll('"', '""') + '"';
}
export function exportNotes(cards: Note[]) {
  return (
    "\uFEFF" +
    [
      columns.join(","),
      ...cards
        .filter((c) => !c.deleted)
        .map((c) => columns.map((k) => escapeCell(c[k] ?? "")).join(",")),
    ].join("\r\n")
  );
}
export function parseCSV(s: string) {
  if (s.length > 2097152) throw Error("Choose a file smaller than 2 MB.");
  const rows: string[][] = [];
  let row: string[] = [],
    v = "",
    quoted = false,
    closed = false;
  s = s.replace(/^\uFEFF/, "");
  for (let i = 0; i <= s.length; i++) {
    const ch = s[i];
    if (quoted) {
      if (ch === undefined) throw Error("Unclosed quote.");
      if (ch === '"') {
        if (s[i + 1] === '"') {
          v += '"';
          i++;
        } else {
          quoted = false;
          closed = true;
        }
      } else v += ch;
    } else if (ch === "," || ch === "\r" || ch === "\n" || ch === undefined) {
      if (v.length > 3000 || row.length >= 40)
        throw Error("Too many columns or a field is too long.");
      row.push(v.replace(/^'(?=[\s\uFEFF]*[=+@\-\t\r'])/, ""));
      v = "";
      closed = false;
      if (ch !== ",") {
        if (row.some((x) => x.trim())) rows.push(row);
        if (rows.length > 1001) throw Error("Import at most 1,000 cards.");
        row = [];
        if (ch === "\r" && s[i + 1] === "\n") i++;
      }
    } else if (ch === '"' && !v && !closed) quoted = true;
    else if (ch === '"' || closed || ch === "\0")
      throw Error("Invalid CSV quoting.");
    else v += ch;
  }
  if (
    rows.length < 2 ||
    rows[0].some((t) => !t.trim()) ||
    new Set(rows[0]).size !== rows[0].length ||
    rows.some((r) => r.length !== rows[0].length)
  )
    throw Error("Use a header and equally sized rows.");
  return rows;
}
export function mapNotes(
  rows: string[][],
  mapping: Partial<Record<Key, number>>,
) {
  const keys = columns.filter((k) => (mapping[k] ?? -1) >= 0);
  if (
    !keys.includes("tr") ||
    new Set(keys.map((k) => mapping[k])).size !== keys.length
  )
    throw Error("Map each field once, including Turkish.");
  return rows.slice(1).map((row, i) => {
    const c = Object.fromEntries(keys.map((k) => [k, row[mapping[k]!]]));
    if (!c.tr?.trim()) throw Error("Missing Turkish in row " + (i + 2));
    return { ...c, tr: c.tr, en: c.en || "Inbox · unverified" } as Note;
  });
}
