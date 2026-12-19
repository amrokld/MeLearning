import { useContext } from "react";
import { Locale } from "./Locale";
import activities from "./lessonLanguage.json";
export function useActivity() {
  const language = useContext(Locale);
  return (prompt: string) => {
    const pair = activities[prompt as keyof typeof activities];
    return pair && (language === "ar" || language === "tr")
      ? pair[language === "ar" ? 0 : 1]
      : prompt;
  };
}
