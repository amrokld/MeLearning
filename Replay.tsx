import { ArrowUpRight } from "lucide-react";
import { useActivity } from "./activity";
import { useUi } from "./Locale";
import { useState } from "react";
import { Link } from "react-router-dom";
import { weeklyForms } from "./study";
import { queue } from "./reviews";
import { useLearning } from "./Learning";
import { pairs } from "./progress";
import type { EventRow } from "./storage";
import type { State } from "./main";
import { grade } from "./logic";
import extras from "./lessonExtras.json";
const questions = new Map(
  Object.entries(extras).map(([id, { cue, model }]) => [id, [cue, model]]),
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
  const activity = useActivity();
  const { s } = useLearning(),
    stats = weeklyForms(events, s.week),
    dueCards = queue(state.cards, state.mute).length;
  const ui = useUi();

  const [text, T] = useState(""),
    [busy, B] = useState(false);
  const { due, done } = pairs(events, today);
  const next = due.find((x) => questions.has(x.id));
  const [cue, model] = questions.get(next?.id ?? "") ?? [];
  const day = new Date(today + "T12:00Z").getUTCDay();
  if (!full)
    return next && day === state.replayDay ? (
      <Link className="row" to="/profile#replay">
        {ui(weekdays[day])} {ui("replay ·")} {due.length} {ui("ready")}
        <ArrowUpRight size={16} aria-hidden />
      </Link>
    ) : null;
  return (
    <section>
      <p>
        <bdi dir="ltr">{s.active}/7</bdi> {ui("Study days")} · {dueCards}{" "}
        {ui("due")}
      </p>
      <h3>{ui("Independent attempts by topic")}</h3>
      {stats.length ? (
        stats.map(([concept, score]) => (
          <p key={concept}>
            {ui(concept)} · {score.right}/{score.total}
          </p>
        ))
      ) : (
        <p>{ui("Try two different prompts in one topic without hints.")}</p>
      )}
      <Link className="row" to={dueCards ? "/cards" : "/practice#weak"}>
        {ui(dueCards ? "Review due cards" : "Weak areas")}
      </Link>
      <label>
        {ui("Replay day")}
        <select
          value={state.replayDay}
          onChange={(e) => save({ replayDay: Number(e.target.value) })}
        >
          {weekdays.map((d, i) => (
            <option key={d} value={i}>
              {ui(d)}
            </option>
          ))}
        </select>
      </label>
      <p>
        {done.length ? (
          <>
            {done.filter((x) => x.later.action.endsWith(" match")).length} /{" "}
            {done.length} {ui("delayed attempts matched the model.")}
          </>
        ) : (
          ui("Not enough evidence for delayed recall.")
        )}{" "}
        {ui(
          "A new situation opens seven days after your first independent recall. Other phrasings can be valid.",
        )}
      </p>
      {done.length > 0 && (
        <details open>
          <summary>{ui("Compare my answers")}</summary>
          {done.slice(0, 10).map(({ id, early, later }) => (
            <article key={id}>
              <h3>
                {id} ·{" "}
                {later.action.endsWith(" match")
                  ? ui("Model match")
                  : ui("Compare wording")}
              </h3>
              <small>
                {early.day} {ui("· First recall ·")}{" "}
                {early.action.startsWith("recall")
                  ? ui("matched")
                  : ui("needed practice")}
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
              <small>{ui("One possible answer")}</small>
              <p lang="tr">{questions.get(id)?.[1]}</p>
              <Link className="row" to={"/unit/" + id.split(".")[0]}>
                {ui("Practise this unit")}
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
          <h3>
            {ui("Fresh attempt ·")} {next.id}
          </h3>
          <label>
            {activity(cue)}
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
            {ui("Compare answers")}
          </button>
        </form>
      )}
    </section>
  );
}
