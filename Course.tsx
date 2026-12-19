import { useRef, useState, useEffect, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  catalog,
  available,
  pack,
  cacheName,
  type Pack,
  type Unit,
} from "./packLoader";
import { productName } from "./identity";
import related from "./related.json";
import { label } from "./Setup";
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
  const [label, set] = useState("Checking…"),
    [count, C] = useState(0);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => {
    let live = true;
    available(u)
      .then((ok) => {
        if (live) set(ok ? "Remove" : "Download");
      })
      .catch(() => set("Retry"));
    return () => {
      live = false;
      controller.current?.abort();
    };
  }, [u]);
  return (
    <div className="download">
      <button
        type="button"
        disabled={label === "Checking…"}
        aria-label={(label === "Saving…" ? "Cancel" : label) + " " + u.id}
        onClick={async () => {
          try {
            if (label === "Saving…") {
              controller.current?.abort();
              return;
            }
            if (label === "Remove") {
              const c = await caches.open(cacheName);
              await Promise.all([u.url, ...u.clips].map((x) => c.delete(x)));
              set("Download");
            } else {
              set("Saving…");
              C(0);
              controller.current = new AbortController();
              await pack(u, true, controller.current.signal, C);
              set("Remove");
            }
          } catch {
            set(controller.current?.signal.aborted ? "Download" : "Retry");
          }
        }}
      >
        {label === "Saving…"
          ? "Cancel · " + count + "/" + u.clips.length
          : label}
      </button>
      {label === "Retry" && (
        <p role="alert">
          Check connection and free space. Download incomplete.
        </p>
      )}
      <small>{(u.bytes / 1024).toFixed(1)} KB · v1 · text & audio</small>
    </div>
  );
}
export function Library({ state }: { state: State }) {
  const t = (text: string) => label(state.language, text);
  const [band, choose] = useState(
    () => sessionStorage.getItem("learn-band") || "All",
  );
  const [query, Q] = useState(
      () => sessionStorage.getItem("learn-search") || "",
    ),
    [size, S] = useState("");
  useEffect(() => {
    navigator.storage
      ?.estimate?.()
      .then((x) =>
        S(Math.round((x.quota ?? 0) / 1048576) + " MB estimated browser quota"),
      )
      .catch(() => {});
  }, []);
  useEffect(() => {
    sessionStorage.setItem("learn-band", band);
    sessionStorage.setItem("learn-search", query);
  }, [band, query]);
  const normal = (s: string) =>
    s
      .toLowerCase()
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .replaceAll("ı", "i");
  const list = catalog.filter(
    (u) =>
      (band === "All" || u.id.startsWith(band)) &&
      normal([u.name, u.ar, u.id, u.goal, ...u.topics].join(" ")).includes(
        normal(query.trim()),
      ),
  );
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
  const current =
    state.course.unit &&
    (state.course.step ||
      [1, 2, 3].some(
        (n) => !state.completed.includes(state.course.unit + "." + n),
      ))
      ? state.course.unit
      : "";
  return (
    <>
      <section className="next">
        <small>
          FIELD GUIDE　/　{state.completed.length} of {catalog.length * 3}{" "}
          practised
        </small>
        <h2>
          {current ? "Resume " + current : (next?.name ?? "Review your course")}
        </h2>
        <p>{catalog.find((u) => u.id === current)?.goal ?? next?.goal}</p>
        <Link className="go" to={"/unit/" + (current || next?.id || "A1-1")}>
          {t("Continue learning")}
        </Link>
      </section>
      <details>
        <summary>Draft course · offline access</summary>Language review pending.
        Save units to study offline.<p>{size}</p>
      </details>
      <Link className="labLink" to="/lab">
        {t("Suffix Lab")} · Neredesin? ↗
      </Link>
      <fieldset className="segment" aria-label="Course level">
        {["All", "A1", "A2", "B1", "B2"].map((x) => (
          <button
            type="button"
            key={x}
            aria-pressed={x === band}
            onClick={() => choose(x)}
          >
            {t(x)}
          </button>
        ))}
      </fieldset>
      <label>
        {t("Find a goal or form")}
        <input
          value={query}
          onChange={(e) => Q(e.target.value)}
          type="search"
          placeholder="park, work, randevu…"
        />
      </label>

      <div className="title">
        <small role="status">
          {list.length ? list.length + " / " + catalog.length : t("No results")}
        </small>
        {(query || band !== "All") && (
          <button
            type="button"
            onClick={() => {
              choose("All");
              Q("");
            }}
          >
            {t("Clear filters")}
          </button>
        )}
      </div>
      <div className="chapters">
        {list.map((u) => (
          <article className="chapter" key={u.id}>
            <Link className="row" to={"/unit/" + u.id}>
              <small>
                {u.id}
                {u.id.startsWith("B") && " · Preview"}
              </small>{" "}
              {u.name} ↗<br />
              <bdi lang="ar" dir="rtl">
                {u.ar}
              </bdi>
            </Link>
            {u.goal}
            <br />
            <small>{u.topics.join(" · ")}</small>
            <br />
            <Download u={u} />
            <div className="steps">
              {u.topics.map((topic, i) => (
                <span
                  key={topic}
                  data-done={state.completed.includes(u.id + "." + (i + 1))}
                >
                  {state.completed.includes(u.id + "." + (i + 1)) ? "✓ " : ""}
                  {i + 1}
                </span>
              ))}
            </div>
          </article>
        ))}
      </div>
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
  useEffect(() => {
    if (!data) return;
    const heading = document.querySelector<HTMLElement>("main h1");
    if (heading) {
      document.title =
        data.id +
        " · " +
        (q.lesson + 1) +
        " · " +
        (q.step + 1) +
        " · " +
        heading.textContent +
        " · " +
        productName;
      heading.focus({ preventScroll: true });
      if (heading.getBoundingClientRect().top < 0) window.scrollTo(0, 0);
    }
  }, [data, q.lesson, q.step]);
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
  const missing = data.lessons.filter(
    (x) =>
      !state.cards.some(
        (c) => c.id === "lesson:" + x.id || (!c.deleted && c.tr === x.tr),
      ),
  );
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
      <h1 tabIndex={-1} className="unfold" key={l.id + k} aria-live="polite">
        {prompt}
      </h1>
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
          {related.some((topic) => topic.unit === u.id) && (
            <details>
              <summary>{label(state.language, "Grammar Academy")}</summary>
              {related
                .filter((topic) => topic.unit === u.id)
                .map((topic) => (
                  <Link
                    className="row"
                    key={topic.id}
                    to={"/grammar/" + topic.id}
                  >
                    {state.language === "ar"
                      ? topic.ar
                      : state.language === "tr"
                        ? topic.tr
                        : topic.title}
                  </Link>
                ))}
            </details>
          )}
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
          {missing.length ? (
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                B(true);
                await save(
                  {
                    cards: [
                      ...state.cards,
                      ...missing.map((x) => ({
                        id: "lesson:" + x.id,
                        tr: x.tr,
                        en: x.en,
                        ar: x.arabic,
                        cloze: x.key,
                        deck: u.id + " · " + u.name,
                        context: x.scene[0],
                        example: x.scene[1],
                        tags: u.id.split("-")[0] + ",course",
                        variants: "all",
                        reviews: [],
                      })),
                    ],
                  },
                  "add deck " + id,
                );
                B(false);
              }}
            >
              Add unit deck · {missing.length} phrases
            </button>
          ) : (
            <Link to="/cards">View saved cards ↗</Link>
          )}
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
          <div className="success" role="status">
            {q.assisted ? "Guided recall" : "✓ Independent recall"}
          </div>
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
