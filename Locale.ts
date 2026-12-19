import { createContext, useContext } from "react";
import messages from "./interface.json";

export const Locale = createContext("en");
export function translate(language: string, text: string): string {
  if (language === "en" || !text) return text;
  const core = text.trim();
  const pair = messages[core as keyof typeof messages];
  if (!Array.isArray(pair)) {
    for (const prefix of [
      "Saved · ",
      "Correct · ",
      "Synced · ",
      "Cancel · ",
      "Compare · ",
      "Resume ",
      "Builds on ",
      "FSRS · due ",
    ])
      if (core.startsWith(prefix))
        return (
          translate(language, prefix.replace(" · ", "").trim()) +
          prefix.slice(prefix.trimEnd().endsWith("·") ? -3 : -1) +
          core.slice(prefix.length)
        );
    return text;
  }
  return text.replace(core, () =>
    language === "ar" ? pair[0] : language === "tr" ? pair[1] : text,
  );
}
export function useUi() {
  const language = useContext(Locale);
  return (text: string) => translate(language, text);
}
