import { useUi } from "./Locale";
import { Icon } from "./Icons";
import { useState, type ReactNode } from "react";
import { scenes, branch } from "./scenes";
export const empty = { scene: -1, first: 0, last: 0, stage: 0, repeat: "" };
type Session = typeof empty;
export function Studio({
  session: q,
  commit,
  audio,
  savePhrase,
}: {
  session: Session;
  savePhrase: (line: string) => Promise<string>;
  commit: (p: Session, answer: string) => Promise<boolean>;
  audio: (t: string) => ReactNode;
}) {
  const ui = useUi();

  const [independent, D] = useState(false),
    [draft, T] = useState(""),
    [shown, H] = useState(false),
    [message, M] = useState("");
  const [busy, set] = useState(false),
    [show, Q] = useState(true),
    [reverse, V] = useState(false);
  async function go(p: Partial<Session>, answer: string) {
    if (busy) return;
    set(true);
    try {
      if (await commit({ ...q, repeat: "", ...p }, answer)) {
        T("");
        H(false);
        M("");
      }
    } finally {
      set(false);
    }
  }
  const x = scenes[q.scene];
  if (!x)
    return (
      <>
        <h2>{ui("Conversation studio")}</h2>
        <label>
          {ui("Practice style")}
          <select
            value={independent ? "independent" : "guided"}
            onChange={(e) => D(e.target.value === "independent")}
          >
            <option value="guided">{ui("Guided choices")}</option>
            <option value="independent">{ui("Try my own words first")}</option>
          </select>
        </label>
        {scenes.map(([name, goal], i) => (
          <button
            type="button"
            key={name}
            className="row scene"
            onClick={() => go({ ...empty, scene: i }, "start")}
          >
            <span>
              <Icon name={name} />
            </span>
            <div>
              {ui(name)}
              <br />
              <small>{ui(goal)}</small>
            </div>{" "}
            <span aria-hidden="true">›</span>
          </button>
        ))}
      </>
    );
  const lines = branch(q.scene, q.first, q.last),
    line = lines[q.stage * 2];
  const options =
    q.stage === 0 ? [x[3], x[5]] : q.stage === 1 ? [x[7]] : [x[9], x[11]];
  return (
    <section>
      <button type="button" onClick={() => go(empty, "exit")}>
        {ui("← All scenes")}
      </button>
      <h2>{ui(x[0])}</h2>
      <p>{ui(x[1])}</p>
      {q.stage < 3 ? (
        <>
          <progress
            aria-label={ui("Conversation progress")}
            value={q.stage + 1}
            max="3"
          />
          <button type="button" onClick={() => Q(!show)}>
            {show ? ui("Hide transcript") : ui("Show transcript")}
          </button>
          {q.repeat && <p lang="tr">↳ {q.repeat}</p>}
          {show && (
            <h2 className="unfold" key={line} aria-live="polite" lang="tr">
              {line}
            </h2>
          )}
          {audio(line)}
          {independent && (
            <>
              <label>
                {ui("What would you say?")}
                <textarea
                  dir="ltr"
                  lang="tr"
                  value={draft}
                  onChange={(e) => T(e.target.value)}
                />
              </label>
              {!shown ? (
                <button type="button" onClick={() => H(true)}>
                  {ui("Compare replies")}
                </button>
              ) : (
                <p>
                  {ui(
                    "Self-assessment · choose the closest intention to continue. Your wording may differ.",
                  )}
                </p>
              )}
            </>
          )}
          {(!independent || shown) &&
            options.map((t, i) => (
              <button
                type="button"
                className="row"
                key={t}
                disabled={busy}
                lang="tr"
                onClick={() =>
                  go(
                    {
                      stage: q.stage + 1,
                      ...(q.stage === 0
                        ? { first: i }
                        : q.stage === 2
                          ? { last: i }
                          : {}),
                    },
                    t,
                  )
                }
              >
                {t}
              </button>
            ))}
          <details>
            <summary>{ui("Ask for help")}</summary>
            {[
              "Tekrar eder misiniz?",
              "Biraz daha yavaş konuşabilir misiniz?",
            ].map((t) => (
              <button
                type="button"
                key={t}
                onClick={() => {
                  Q(true);
                  go({ repeat: t }, t);
                }}
                lang="tr"
              >
                {t}
              </button>
            ))}
          </details>
        </>
      ) : (
        <>
          <h2 lang="tr">{line}</h2>
          {audio(line)}
          <button type="button" onClick={() => V(!reverse)}>
            {reverse ? ui("Show dialogue") : ui("Switch roles")}
          </button>
          <p role="status">{ui(message)}</p>
          {lines.map((t, i) => (
            <div key={t}>
              <small>
                {Boolean(i % 2) !== reverse ? ui("You") : ui("Partner")}
              </small>
              {reverse && !(i % 2) ? (
                <details>
                  <summary>{ui("Say your line, then check")}</summary>
                  <p lang="tr">{t}</p>
                  {audio(t)}
                </details>
              ) : (
                <>
                  <p lang="tr">{t}</p>
                  {audio(t)}
                </>
              )}
              <button
                type="button"
                onClick={async () => M(await savePhrase(t))}
              >
                {ui("Save phrase")}
              </button>
            </div>
          ))}
          <button
            type="button"
            className="go"
            onClick={() => go({ ...empty, scene: q.scene }, "retry")}
          >
            {ui("Try another ending")}
          </button>
        </>
      )}
    </section>
  );
}
