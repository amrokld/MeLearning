import { Icon } from "./Icons";
import { useState, type ReactNode } from "react";
import { scenes, branch } from "./scenes";
export const empty = { scene: -1, first: 0, last: 0, stage: 0, repeat: "" };
type Session = typeof empty;
export function Studio({
  session: q,
  commit,
  audio,
}: {
  session: Session;
  commit: (p: Session, answer: string) => Promise<boolean>;
  audio: (t: string) => ReactNode;
}) {
  const [busy, set] = useState(false),
    [show, Q] = useState(true),
    [reverse, V] = useState(false);
  async function go(p: Partial<Session>, answer: string) {
    if (busy) return;
    set(true);
    try {
      await commit({ ...q, repeat: "", ...p }, answer);
    } finally {
      set(false);
    }
  }
  const x = scenes[q.scene];
  if (!x)
    return (
      <>
        <h2>Conversation studio</h2>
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
              {name}
              <br />
              <small>{goal}</small>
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
        ← All scenes
      </button>
      <h2>{x[0]}</h2>
      <p>{x[1]}</p>
      {q.stage < 3 ? (
        <>
          <progress
            aria-label="Conversation progress"
            value={q.stage + 1}
            max="3"
          />
          <button type="button" onClick={() => Q(!show)}>
            {show ? "Hide transcript" : "Show transcript"}
          </button>
          {q.repeat && <p lang="tr">↳ {q.repeat}</p>}
          {show && (
            <h2 className="unfold" key={line} aria-live="polite" lang="tr">
              {line}
            </h2>
          )}
          {audio(line)}
          {options.map((t, i) => (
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
            <summary>Ask for help</summary>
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
            {reverse ? "Show dialogue" : "Switch roles"}
          </button>
          {lines.map((t, i) => (
            <div key={t}>
              <small>{Boolean(i % 2) !== reverse ? "You" : "Partner"}</small>
              {reverse && !(i % 2) ? (
                <details>
                  <summary>Say your line, then check</summary>
                  <p lang="tr">{t}</p>
                  {audio(t)}
                </details>
              ) : (
                <>
                  <p lang="tr">{t}</p>
                  {audio(t)}
                </>
              )}
            </div>
          ))}
          <button
            type="button"
            className="go"
            onClick={() => go({ ...empty, scene: q.scene }, "retry")}
          >
            Try another ending
          </button>
        </>
      )}
    </section>
  );
}
