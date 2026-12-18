import { useState } from "react";
import { Link } from "react-router-dom";
import { pairs } from "./progress";
import type { EventRow } from "./storage";
import type { State } from "./main";
import { grade } from "./logic";
import prompts from "./content/replay.txt?raw";
import { catalog } from "./packLoader";
const questions = new Map(
  catalog.flatMap((u, i) =>
    u.topics.map(
      (_, j) =>
        [
          u.id + "." + (j + 1),
          prompts.trim().split(/\r?\n/)[3 * i + j].split("|"),
        ] as const,
    ),
  ),
);
const weekdays = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
export function Replay({
  state,
  save,
  events,
  today,
  full,
}: {
  state: State;
  save: (
    p: Partial<State>,
    action?: string,
    answer?: string,
  ) => Promise<boolean>;
  events: EventRow[];
  today: string;
  full: boolean;
}) {
  const [text, T] = useState(""),
    [busy, B] = useState(false);
  const { due, done } = pairs(events, today);
  const next = due.find((x) => questions.has(x.id));
  const [cue, model] = questions.get(next?.id ?? "") ?? [];
  const day = new Date(today + "T12:00Z").getUTCDay();
  if (!full)
    return next && day === state.replayDay ? (
      <Link className="row" to="/profile#replay">
        {weekdays[day]} replay · {due.length} ready ↗
      </Link>
    ) : null;
  return (
    <section id="replay">
      <label>
        Replay day
        <select
          value={state.replayDay}
          onChange={(e) => save({ replayDay: Number(e.target.value) })}
        >
          {weekdays.map((d, i) => (
            <option key={d} value={i}>
              {d}
            </option>
          ))}
        </select>
      </label>
      <p>
        {done.length
          ? done.filter((x) => x.later.action.endsWith(" match")).length +
            " / " +
            done.length +
            " delayed attempts matched the model."
          : "Not enough evidence for delayed recall."}{" "}
        A new situation opens seven days after your first independent recall.
        Other phrasings can be valid.
      </p>
      {done.length > 0 && (
        <details open>
          <summary>Compare my answers</summary>
          {done.slice(0, 10).map(({ id, early, later }) => (
            <article key={id}>
              <h3>
                {id} ·{" "}
                {later.action.endsWith(" match")
                  ? "Model match"
                  : "Compare wording"}
              </h3>
              <small>
                {early.day} · First recall ·{" "}
                {early.action.startsWith("recall")
                  ? "matched"
                  : "needed practice"}
              </small>
              <p lang="tr" dir="auto">
                {early.answer}
              </p>
              <small>
                {later.day} · {questions.get(id)?.[0]}
              </small>
              <p lang="tr" dir="auto">
                {later.answer}
              </p>
              <small>One possible answer</small>
              <p lang="tr">{questions.get(id)?.[1]}</p>
              <Link className="row" to={"/unit/" + id.split(".")[0]}>
                Practise this unit
              </Link>
            </article>
          ))}
        </details>
      )}
      {next && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!text.trim() || busy) return;
            B(true);
            if (
              await save(
                {},
                "delayed " +
                  next.id +
                  " " +
                  (grade(text, [model]) === "match" ? "match" : "compare"),
                text.trim(),
              )
            )
              T("");
            B(false);
          }}
        >
          <h3>Fresh attempt · {next.id}</h3>
          <label>
            {cue}
            <textarea
              lang="tr"
              dir="ltr"
              autoCorrect="off"
              spellCheck={false}
              maxLength={600}
              value={text}
              onChange={(e) => T(e.target.value)}
            />
          </label>
          <button className="go" disabled={!text.trim() || busy} type="submit">
            Compare answers
          </button>
        </form>
      )}
    </section>
  );
}
