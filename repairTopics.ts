export const topics = [
  ["case", "Case endings", "booklocative"],
  ["harmony", "Vowel harmony", "booktwo"],
  ["tense", "Tense", "bookpast"],
  ["negative", "Negation", "booknegative"],
  ["order", "Word order", "bookorder"],
  ["spelling", "Spelling", "bookwriting"],
  ["words", "Vocabulary", "bookroots"],
  ["listening", "Listening", "bookquestions"],
  ["questions", "Grammar", "bookparticle"],
] as const;
export function repairPath(key: string) {
  return key === "case" ? "/grammar/coach" : "/grammar/coach/" + key;
}
export function repairTopic(id: string) {
  const m = /^(?:listen-)?coach-(?:([a-z]+)-)?[0-3]$/.exec(id);
  return m && topics.find(([key]) => key === (m[1] ?? "case"));
}
