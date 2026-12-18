import { useState, useEffect, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { catalog, pack, cacheName, type Pack, type Unit } from "./packLoader";
import { grade, date } from "./logic";
import type { State } from "./main";
export const fresh = {
  unit: "",
  lesson: 0,
  step: 0,
  text: "",
  hint: false,
  assisted: false,
};
type Props = {
  state: State;
  save: (
    p: Partial<State>,
    action?: string,
    answer?: string,
  ) => Promise<boolean>;
  audio: (line: string) => ReactNode;
};
function Download({ u }: { u: Unit }) {
  const [label, set] = useState("Download");
  useEffect(() => {
    caches
      .open(cacheName)
      .then((c) => c.match(u.url))
      .then((hit) => {
        if (hit) set("Remove");
      })
      .catch(() => set("Retry"));
  }, [u]);
  return (
    <div className="download">
      <button
        type="button"
        disabled={label === "Saving…"}
        aria-label={label + " " + u.id}
        onClick={async () => {
          try {
            if (label === "Remove") {
              const c = await caches.open(cacheName);
              await Promise.all([u.url, ...u.clips].map((x) => c.delete(x)));
              set("Download");
            } else {
              set("Saving…");
              await pack(u, true);
              set("Remove");
            }
          } catch {
            set("Retry");
          }
        }}
      >
        {label}
      </button>
      <small>{(u.bytes / 1024).toFixed(1)} KB · text & audio</small>
    </div>
  );
}
export function Library({ state }: { state: State }) {
  const [query, Q] = useState(""),
    [size, S] = useState("");
  useEffect(() => {
    navigator.storage
      ?.estimate?.()
      .then((x) =>
        S(Math.round((x.quota ?? 0) / 1048576) + " MB estimated browser quota"),
      )
      .catch(() => {});
  }, []);
  const next = catalog
    .slice(
      Math.max(
        0,
        catalog.findIndex((u) => u.id === state.placement),
      ),
    )
    .find((u) =>
      u.topics.some((_, i) => !state.completed.includes(u.id + "." + (i + 1))),
    );
  return (
    <>
      <section className="next">
        <small>FIELD GUIDE　/　{state.completed.length} of 72 practised</small>
        <h2>
          {state.course.unit
            ? "Resume " + state.course.unit
            : (next?.name ?? "Review your course")}
        </h2>
        <p>
          {catalog.find((u) => u.id === state.course.unit)?.goal ?? next?.goal}
        </p>
        <Link
          className="go"
          to={"/unit/" + (state.course.unit || next?.id || "A1-1")}
        >
          Continue learning
        </Link>
      </section>
      <details>
        <summary>Draft course · offline access</summary>Language review pending.
        Save units to study offline.<p>{size}</p>
      </details>
      <label>
        Find a goal or form
        <input
          value={query}
          onChange={(e) => Q(e.target.value)}
          placeholder="park, travel, randevu…"
        />
      </label>

      {catalog
        .filter((u) =>
          [u.id, u.name, u.ar, u.goal, ...u.topics]
            .join(" ")
            .toLocaleLowerCase("tr")
            .includes(query.toLocaleLowerCase("tr")),
        )
        .map((u) => (
          <article className="chapter" key={u.id}>
            <Link className="row" to={"/unit/" + u.id}>
              <small>{u.id}</small> {u.name} ↗<br />
              <bdi lang="ar" dir="rtl">
                {u.ar}
              </bdi>
            </Link>
            {u.goal}
            <br />
            <small>{u.topics.join(" · ")}</small>
            <br />
            <Download u={u} />
          </article>
        ))}
    </>
  );
}
export function UnitPage({ state, save, audio, id }: Props & { id: string }) {
  const u = catalog.find((x) => x.id === id);
  const [data, D] = useState<Pack>(),
    [error, E] = useState(false),
    [tries, R] = useState(0),
    [msg, M] = useState(""),
    [busy, B] = useState(false);
  // biome-ignore lint/correctness/useExhaustiveDependencies: tries explicitly triggers a manual retry
  useEffect(() => {
    if (!u) return;
    let current = true;
    E(false);
    pack(u, true)
      .then((x) => {
        if (current) D(x);
      })
      .catch(() => {
        if (current) E(true);
      });
    return () => {
      current = false;
    };
  }, [u, tries]);
  const q = state.course.unit === id ? state.course : { ...fresh, unit: id };
  const write = (v: Partial<typeof q>, event = "", answer = "") =>
    save({ course: { ...q, ...v } }, event, answer);
  if (!u) return <Link to="/learn">Unit unavailable · Back to Learn</Link>;
  if (!data)
    return error ? (
      <>
        <p role="alert">Can’t load this unit. Reconnect or check free space.</p>
        <button type="button" onClick={() => R(tries + 1)}>
          Retry
        </button>
        <Link to="/learn">Learn</Link>
      </>
    ) : (
      <p role="status">Checking lesson files…</p>
    );
  const l = data.lessons[q.lesson],
    k = q.step;
  const prompt = [
    "Discover the phrase",
    "Choose the meaning",
    "Choose the matching form",
    "Put the chunks in order",
    "Fill the gap",
    "Listen and write",
    "Recall without the model",
    "Try a new situation",
  ][k];
  const done = state.completed.includes(l.id);
  const translation = (
    <>
      <p>{l.en}</p>
      <p dir="rtl" lang="ar">
        {l.arabic}
      </p>
    </>
  );
  const note = (
    <>
      <p>{l.why}</p>
      <p dir="rtl" lang="ar">
        {l.note}
      </p>
    </>
  );
  const attempt = async (answer: string, ok: boolean) => {
    if (busy) return;
    B(true);
    const action = l.id + "/" + k + (q.assisted ? " aided" : " independent");
    if (!ok) {
      await write({ assisted: true }, "retry " + action, answer);
      M(
        k === 1
          ? "Think about the speaker’s intention."
          : grade(
              answer,
              k === 6 ? [l.tr, l.scene[2]] : [k === 4 ? l.key : l.tr],
            ) +
              " " +
              (k === 4 ? l.key : l.tr),
      );
    } else if (k === 6) {
      if (
        await save(
          {
            course: { ...q, step: 7, text: "", hint: false },
          },
          "recall " + action,
          answer,
        )
      )
        M("");
    } else if (
      await write(
        { step: k + 1, text: "", hint: false, assisted: false },
        "pass " + action,
        answer,
      )
    )
      M("");
    B(false);
  };
  const input = (
    <textarea
      lang="tr"
      aria-label="Your answer"
      value={q.text}
      onChange={(e) => write({ text: e.target.value })}
    />
  );
  const key = k === 4 ? l.key : l.tr;
  const keys = k === 6 ? [l.tr, l.scene[2]] : [key];
  return (
    <>
      <header>
        <Link to="/learn">× Save & exit</Link>
        <progress aria-label="Lesson progress" value={k} max={7} />
      </header>
      <small>
        {id} · {u.name} · Draft
      </small>
      <div>
        {data.lessons.map((t, i) => (
          <button
            type="button"
            key={t.id}
            aria-pressed={q.lesson === i}
            onClick={() => {
              M("");
              write({ ...fresh, unit: id, lesson: i });
            }}
          >
            Lesson {i + 1}
            {state.completed.includes(t.id) ? " ✓" : ""}
          </button>
        ))}
      </div>
      <h1>{prompt}</h1>
      {k === 0 && (
        <>
          <small>
            {l.prerequisite ? "Builds on " + l.prerequisite + " · " : ""}
            {u.goal}
          </small>
          <h2 lang="tr">{l.tr}</h2>
          {audio(l.tr)}
          <details>
            <summary>In context · في السياق</summary>
            <div lang="tr" dir="ltr">
              <p>{l.scene[0]}</p>
              <strong>{l.tr}</strong>
              <p>{l.scene[1]}</p>
            </div>
            <small>Another way to say it · صياغة أخرى</small>
            <p lang="tr" dir="ltr">
              {l.scene[2]}
            </p>
          </details>
          {translation}
          <p lang="tr">{l.chunks.join(" · ")}</p>
          <details>
            <summary>Why?</summary>
            {note}
          </details>
          <button
            type="button"
            className="go"
            onClick={() => attempt("", true)}
          >
            Start practice
          </button>
        </>
      )}
      {k === 1 && (
        <>
          <h2 lang="tr">{l.tr}</h2>
          {data.lessons.map((t) => (
            <button
              type="button"
              key={t.id}
              className="row"
              onClick={() => attempt(t.en, t.id === l.id)}
            >
              {t.en}
              <br />
              <bdi dir="rtl" lang="ar">
                {t.arabic}
              </bdi>
            </button>
          ))}
        </>
      )}
      {k === 2 && (
        <>
          {translation}
          <h2 lang="tr">{l.tr.replace(l.key, "…")}</h2>
          {[l.key, l.other].sort().map((x) => (
            <button
              type="button"
              className="row"
              key={x}
              onClick={() => attempt(x, x === l.key)}
            >
              {x}
            </button>
          ))}
        </>
      )}
      {k === 3 && (
        <>
          {translation}
          <section lang="tr">{q.text || "… "}</section>
          {[2, 0, 1].map((i) => (
            <button
              type="button"
              key={i}
              onClick={() =>
                write({ text: (q.text + " " + l.chunks[i]).trim() })
              }
            >
              {l.chunks[i]}
            </button>
          ))}
          <button type="button" onClick={() => write({ text: "" })}>
            Clear
          </button>
        </>
      )}
      {k === 4 && <h2 lang="tr">{l.tr.replace(l.key, "…")}</h2>}
      {k === 5 && (
        <>
          {audio(l.tr)}
          <button
            type="button"
            onClick={() => write({ hint: true, assisted: true })}
          >
            Quiet alternative
          </button>
          {q.hint && translation}
        </>
      )}
      {k === 6 && translation}
      {k >= 4 && k <= 6 && input}
      {k >= 3 && k <= 6 && (
        <button
          type="button"
          className="go"
          disabled={!q.text.trim() || busy}
          onClick={() => attempt(q.text, grade(q.text, keys) === "match")}
        >
          Check
        </button>
      )}
      {k > 0 && k < 7 && (
        <button
          type="button"
          onClick={() => write({ hint: !q.hint, assisted: true })}
        >
          Hint
        </button>
      )}
      {q.hint && k !== 5 && (
        <section>
          {note}
          <p lang="tr">{l.chunks[0]}</p>
        </section>
      )}
      <p role="status">{data.dialogue.includes(msg) ? "" : msg}</p>
      {msg && !data.dialogue.includes(msg) && (
        <>
          {note}
          {k === 6 && <p lang="tr">{l.scene[2]}</p>}
        </>
      )}
      {k === 7 && (
        <>
          <p>{l.task}</p>
          {input}
          <details>
            <summary>Self-check</summary>
            <p>
              Did you meet the goal, choose a suitable level of politeness and
              give enough detail for a reply?
            </p>
            <p lang="tr">{l.example}</p>
          </details>
          <button
            type="button"
            className="go"
            disabled={!q.text.trim()}
            onClick={async () => {
              if (
                await save(
                  {
                    completed: [...new Set([...state.completed, l.id])],
                    days: [
                      ...new Set([...state.days, date(new Date(), state.zone)]),
                    ],
                    course: { ...fresh, unit: id, lesson: (q.lesson + 1) % 3 },
                  },
                  "transfer " + l.id,
                  q.text,
                )
              )
                M("Response saved for self-review.");
            }}
          >
            Save response
          </button>
          <p>Mission · {data.mission}</p>
        </>
      )}
      <details>
        <summary>Listen &amp; respond</summary>
        <p lang="tr">{data.dialogue[1]}</p>
        {audio(data.dialogue[0])}
        <details>
          <summary>Transcript</summary>
          <p lang="tr">{data.dialogue[0]}</p>
        </details>
        <h2 lang="tr">{data.dialogue[2]}</h2>
        {[3, 5].map((i) => (
          <button
            type="button"
            key={i}
            className="row"
            lang="tr"
            onClick={async () => {
              if (await save({}, "dialogue " + id, data.dialogue[i]))
                M(data.dialogue[i + 1]);
            }}
          >
            {data.dialogue[i]}
          </button>
        ))}
        {[data.dialogue[4], data.dialogue[6]].includes(msg) && (
          <p role="status" lang="tr">
            {msg}
            {audio(msg)}
          </p>
        )}
      </details>
      {data.lessons.every((t) => state.completed.includes(t.id)) && (
        <details>
          <summary>Unit checkpoint</summary>
          <p>{data.checkpoint}</p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const f = e.currentTarget;
              const answer = String(new FormData(f).get("answer"));
              if (await save({}, "checkpoint " + id, answer)) {
                f.reset();
                M("Saved for self-review.");
              }
            }}
          >
            <textarea name="answer" required aria-label="Checkpoint response" />
            <button type="submit">Save checkpoint</button>
          </form>
        </details>
      )}
      {done && (
        <small>Practice completed · see Profile for delayed recall</small>
      )}
    </>
  );
}
