import { useUi } from "./Locale";
import { useState, useEffect, type ReactNode } from "react";
import { grade, location, clean } from "./logic";
import { db, type EventRow } from "./storage";
import type { State } from "./main";
const roots = ["park", "okul", "iş", "ev"];
const meanings = ["in the park", "at school", "at work", "at home"];
const prompts: Record<string, string> = {
  "Neredesin?": "Ask where someone is.",
  "Ne zaman gelir?": "Ask when it will arrive.",
  "Şarj aleti var mı?": "Ask for a charger.",
  "Kulaklık var mı?": "Ask for headphones.",
  "Pil var mı?": "Ask for a battery.",
  "Burada var mı bilmiyorum. Benim için kontrol eder misiniz?":
    "Say you’re unsure they have it. Ask them to check.",
};
type Props = {
  line: string;
  audio: (s: string) => ReactNode;
  save: (p: Partial<State>, action: string, answer: string) => Promise<boolean>;
};
function Difference({
  actual,
  expected,
}: {
  actual: string;
  expected: string;
}) {
  const a = clean(actual),
    b = clean(expected);
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return (
    <p dir="ltr" lang="tr">
      {actual} → {expected.slice(0, i)}
      <mark>{expected.slice(i, i + 1)}</mark>
      {expected.slice(i + 1)}
    </p>
  );
}
export function Repair({ line, audio, save }: Props) {
  const ui = useUi();

  const [events, set] = useState<EventRow[]>([]),
    [step, S] = useState(-1),
    [answer, A] = useState(""),
    [help, H] = useState(false),
    [miss, M] = useState(0),
    [msg, F] = useState(""),
    [busy, B] = useState(false);
  useEffect(() => {
    if (step >= 0 && step < 3) return;
    let alive = true;
    db.table("events")
      .filter(
        (e) =>
          e.action === "attempt " + line ||
          (e.action === "quick " + line &&
            grade(e.answer, [line]) !== "match") ||
          e.action.startsWith("repair/" + line + "/"),
      )
      .toArray()
      .then((rows) => {
        if (alive) set(rows.sort((a, b) => b.time - a.time));
      });
    return () => {
      alive = false;
    };
  }, [line, step]);
  const attempts = events.filter(
    (e) => e.action === "attempt " + line || e.action === "quick " + line,
  );
  const last = attempts[0];
  const i = roots.findIndex((x) => location(x).parts.join("") === line);
  const alternate = i === -1 ? -1 : (i + 1) % 4;
  const item = i < 0 ? line : location(roots[alternate]).parts.join("");
  const transfer = line.startsWith("Burada")
    ? "Şarj aleti var mı?"
    : line === "Pil var mı?"
      ? "Kulaklık var mı?"
      : "Pil var mı?";
  const items =
    i < 0
      ? [
          [prompts[line] || "Recall the phrase.", line],
          [prompts[transfer], transfer],
          [
            ui("Back in the conversation.") +
              " " +
              ui(prompts[line] || "Recall your phrase."),
            line,
          ],
        ]
      : [
          ["Say you’re " + meanings[i] + ".", line],
          ["Now say you’re " + meanings[alternate] + ".", item],
          [
            "Reply to Neredesin? Start with Şu an and say you’re " +
              meanings[i] +
              ".",
            "Şu an " + line + ".",
          ],
        ];
  const [cue, key] = items[step] ?? [];
  const wins = events.filter((e) => e.action.endsWith("/independent"));
  const practice = step >= 0 && step < 3;
  function advance(n: number) {
    S(n);
    H(false);
    A("");
    M(0);
    F("");
  }
  return (
    <div className="repair">
      {!practice && (
        <>
          <small>
            {attempts.length} {ui("missed ·")} {wins.length}{" "}
            {ui("independent matches")}
          </small>
          {last && (
            <>
              <p>
                {ui("Your last attempt ·")} {last.day}
              </p>
              <Difference actual={last.answer} expected={line} />
            </>
          )}
          {i === 0 ? (
            <p>
              {ui("Location · par")}
              <mark>k</mark> {ui("ends in a voiceless consonant. Use")}{" "}
              <b>ta</b>{" "}
              {ui("here, as in parkta. Compare okulda. Add yım for “I am”.")}
            </p>
          ) : i >= 0 ? (
            <p>
              {ui("Location ·")} {location(roots[i]).parts.join(" + ")}
              {ui(". Match the suffix to the last vowel and use t after ş.")}
            </p>
          ) : (
            <p>
              {last && grade(last.answer, [line]).startsWith("Check")
                ? ui("Turkish spelling · Check dotted and undotted letters.")
                : line === "Neredesin?"
                  ? ui(
                      "Location · Start with nerede and add sin for the person you are asking.",
                    )
                  : line === "Ne zaman gelir?"
                    ? ui("Time · Ne zaman asks when. Put gelir after it.")
                    : "Question form · Write the question particle separately. Compare var mı and kontrol eder misiniz."}
            </p>
          )}
          {audio(line)}
          {step === 3 && (
            <p className="success" role="status">
              {ui(
                "Three prompts complete. Try again tomorrow without the model.",
              )}
            </p>
          )}
          <button type="button" className="go" onClick={() => advance(0)}>
            {ui("Three-minute drill")}
          </button>
        </>
      )}
      {practice && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!answer.trim() || busy) return;
            B(true);
            const match = grade(answer, [key]) === "match";
            if (
              await save(
                {},
                "repair/" +
                  line +
                  "/" +
                  step +
                  "/" +
                  (match ? (help || miss ? "guided" : "independent") : "retry"),
                answer,
              )
            ) {
              if (match) advance(step + 1);
              else {
                M(miss + 1);
                F(grade(answer, [key]));
                if (miss >= 1) H(true);
              }
            }
            B(false);
          }}
        >
          <small>
            {ui("Recall ·")} {step + 1} / 3
          </small>
          <label>
            {ui(cue)}
            <textarea
              dir="ltr"
              lang="tr"
              value={answer}
              onChange={(e) => A(e.target.value)}
              autoCorrect="off"
              spellCheck={false}
            />
          </label>
          <p role="status">{ui(msg)}</p>
          {help && (
            <section>
              <p lang="tr">{key}</p>
              {audio(key)}
              <button
                type="button"
                onClick={() => {
                  H(false);
                  A("");
                  M(miss + 1);
                  F("");
                }}
              >
                {ui("Hide and retry")}
              </button>
            </section>
          )}
          {!help && (
            <button type="button" onClick={() => H(true)}>
              {ui("Show model")}
            </button>
          )}
          <button
            className="go"
            type="submit"
            disabled={!answer.trim() || busy}
          >
            {ui("Check recall")}
          </button>
          <button type="button" onClick={() => advance(-1)}>
            {ui("End drill")}
          </button>
        </form>
      )}
    </div>
  );
}
