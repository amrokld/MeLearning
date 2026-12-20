import { topics, repairPath } from "./repairTopics";
import { Link } from "react-router-dom";
import { useLearning } from "./Learning";
import { weakAreas, revisit } from "./study";
import { useUi } from "./Locale";
import { shift } from "./progress";
import { Target } from "lucide-react";
export function WeakAreas() {
  const { events, today, ready } = useLearning(),
    ui = useUi(),
    groups = weakAreas(events, today);
  return (
    <section className="panel" id="weak">
      <h2>
        <Target aria-hidden />
        {ui("Weak areas")}
      </h2>
      {ready && !groups.length && (
        <p>{ui("Two related misses are needed to suggest practice.")}</p>
      )}
      {groups.map(({ concept, last, count }) => {
        const slug = revisit(last.id);
        const url = slug
          ? "/grammar/" + slug
          : concept === "Listening"
            ? "/listen"
            : "/vocabulary";
        return (
          <div key={concept}>
            <h3>
              {ui(concept)} · {count}
            </h3>
            <p>
              {ui("Latest answer")} · <bdi lang="tr">{last.answer}</bdi>
            </p>
            <p>
              {ui("Try again without hints")} · <bdi>{shift(last.day, 1)}</bdi>
            </p>
            <Link className="row" to={url}>
              {ui("Revisit")}
            </Link>
            {topics.some(([, name]) => name === concept) && (
              <Link
                className="row"
                to={repairPath(topics.find(([, name]) => name === concept)![0])}
              >
                {ui("Three short challenges")}
              </Link>
            )}
          </div>
        );
      })}
      <details>
        <summary>{ui("Choose a practice topic")}</summary>
        {topics.map(([key, name]) => (
          <Link key={key} className="row" to={repairPath(key)}>
            {ui(name)}
          </Link>
        ))}
      </details>
    </section>
  );
}
