import { ArrowUpRight } from "lucide-react";
import { useActivity } from "./activity";
import { useUi } from "./Locale";
import {
  useRef,
  useState,
  useEffect,
  useLayoutEffect,
  type ReactNode,
} from "react";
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
import { grade, date, recallFeedback } from "./logic";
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
  const ui = useUi();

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
        aria-label={ui(label === "Saving…" ? "Cancel" : label) + " " + u.id}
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
        {ui(
          label === "Saving…"
            ? "Cancel · " + count + "/" + u.clips.length
            : label,
        )}
      </button>
      {label === "Retry" && (
        <p role="alert">
          {ui("Check connection and free space. Download incomplete.")}
        </p>
      )}
      <small>
        {(u.bytes / 1024).toFixed(1)} {ui("KB · v1 · text & audio")}
      </small>
    </div>
  );
}
export function Library({ state }: { state: State }) {
  const ui = useUi();

  const t = (text: string) => label(state.language, text);
  const [band, choose] = useState(
    () => sessionStorage.getItem("learn-band") || "All",
  );
  const [query, Q] = useState(
      () => sessionStorage.getItem("learn-search") || "",
    ),
    [size, S] = useState<number>(),
    [persistence, P] = useState<
      "unknown" | "available" | "pending" | "enabled" | "denied"
    >("unknown");
  useEffect(() => {
    const storage = navigator.storage;
    storage
      ?.estimate?.()
      .then(({ quota, usage }) => {
        if (quota != null && usage != null)
          S(Math.max(0, Math.floor((quota - usage) / 1048576)));
      })
      .catch(() => {});
    if (typeof storage?.persist === "function")
      storage
        .persisted()
        .then((ok) => P(ok ? "enabled" : "available"))
        .catch(() => P("denied"));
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
      normal(
        [ui(u.name), ui(u.goal), u.name, u.ar, u.id, u.goal, ...u.topics].join(
          " ",
        ),
      ).includes(normal(query.trim())),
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
          {ui("FIELD GUIDE /")} {state.completed.length} {ui("of")}{" "}
          {catalog.length * 3} {ui("practised")}
        </small>
        <h2>
          {ui(
            current
              ? "Resume " + current
              : (next?.name ?? "Review your course"),
          )}
        </h2>
        <p>
          {ui(catalog.find((u) => u.id === current)?.goal ?? next?.goal ?? "")}
        </p>
        <Link className="go" to={"/unit/" + (current || next?.id || "A1-1")}>
          {t("Continue learning")}
        </Link>
      </section>
      <details>
        <summary>{ui("Draft course · offline access")}</summary>
        {ui("Language review pending. Save units to study offline.")}
        {size != null && (
          <p>
            {ui("Estimated browser space remaining")} · {size} {ui("MiB")}
          </p>
        )}
        {persistence !== "unknown" && (
          <div>
            {persistence === "enabled" ? (
              <p role="status">
                {ui("Persistent storage enabled. Keep a separate backup.")}
              </p>
            ) : (
              <>
                <p>
                  {ui(
                    "This may help prevent automatic removal of offline data when space is low.",
                  )}
                </p>
                <button
                  type="button"
                  disabled={persistence === "pending"}
                  onClick={async () => {
                    P("pending");
                    try {
                      P(
                        (await navigator.storage.persist())
                          ? "enabled"
                          : "denied",
                      );
                    } catch {
                      P("denied");
                    }
                  }}
                >
                  {ui("Request persistent storage")}
                </button>
                {persistence === "denied" && (
                  <p role="status">
                    {ui(
                      "The browser did not grant persistent storage. Export a backup in Profile.",
                    )}
                  </p>
                )}
              </>
            )}
          </div>
        )}
      </details>
      <Link className="labLink" to="/lab">
        {t("Suffix Lab")} · Neredesin? <ArrowUpRight size={16} aria-hidden />
      </Link>
      <fieldset className="segment" aria-label={ui("Course level")}>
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
          placeholder={ui("park, work, randevu…")}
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
                {u.id.startsWith("B") && " · " + ui("Preview")}
              </small>{" "}
              {ui(u.name)} <ArrowUpRight size={16} aria-hidden />
              {state.language !== "ar" && (
                <>
                  <br />
                  <bdi lang="ar" dir="rtl">
                    {u.ar}
                  </bdi>
                </>
              )}
            </Link>
            {ui(u.goal)}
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
  const activity = useActivity();
  const ui = useUi();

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
  useLayoutEffect(() => {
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
  if (!u)
    return <Link to="/learn">{ui("Unit unavailable · Back to Learn")}</Link>;
  if (!data)
    return error ? (
      <>
        <p role="alert">
          {ui("Can’t load this unit. Reconnect or check free space.")}
        </p>
        <button type="button" onClick={() => R(tries + 1)}>
          {ui("Retry")}
        </button>
        <Link to="/learn">{ui("Learn")}</Link>
      </>
    ) : (
      <p role="status">{ui("Checking lesson files…")}</p>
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
          : recallFeedback(
              answer,
              k === 6 ? [l.tr, l.scene[2]] : [k === 4 ? l.key : l.tr],
            ),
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
      key={l.id + "-" + k}
      dir="ltr"
      lang="tr"
      aria-label={ui("Your answer")}
      value={q.text}
      onChange={(e) => write({ text: e.target.value })}
    />
  );
  const key = k === 4 ? l.key : l.tr;
  const keys = k === 6 ? [l.tr, l.scene[2]] : [key];
  return (
    <>
      <header>
        <Link to="/learn">{ui("× Save & exit")}</Link>
        <progress aria-label={ui("Lesson progress")} value={k} max={7} />
      </header>
      <small>
        {id} · {ui(u.name)} {ui("· Draft")}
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
            {ui("Lesson")} {i + 1}
            {state.completed.includes(t.id) ? " ✓" : ""}
          </button>
        ))}
      </div>
      <h1 tabIndex={-1} className="unfold" key={l.id + k} aria-live="polite">
        {ui(prompt)}
      </h1>
      {k === 0 && (
        <>
          <small>
            {l.prerequisite
              ? ui("Builds on") + " " + l.prerequisite + " · "
              : ""}
            {ui(u.goal)}
          </small>
          <h2 lang="tr">{l.tr}</h2>
          {audio(l.tr)}
          <details>
            <summary>{ui("In context · في السياق")}</summary>
            <div lang="tr" dir="ltr">
              <p>{l.scene[0]}</p>
              <strong>{l.tr}</strong>
              <p>{l.scene[1]}</p>
            </div>
            <small>{ui("Another way to say it · صياغة أخرى")}</small>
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
            <summary>{ui("Why?")}</summary>
            {note}
          </details>
          <button
            type="button"
            className="go"
            onClick={() => attempt("", true)}
          >
            {ui("Start practice")}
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
              {ui("Add unit deck ·")} {missing.length} {ui("phrases")}
            </button>
          ) : (
            <Link to="/cards">
              {ui("View saved cards")}
              <ArrowUpRight size={16} aria-hidden />
            </Link>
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
            {ui("Clear")}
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
            {ui("Quiet alternative")}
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
          {ui("Check")}
        </button>
      )}
      {k > 0 && k < 7 && (
        <button
          type="button"
          onClick={() => write({ hint: !q.hint, assisted: true })}
        >
          {ui("Hint")}
        </button>
      )}
      {q.hint && k !== 5 && (
        <section>
          {note}
          <p lang="tr">{l.chunks[0]}</p>
        </section>
      )}
      <p role="status">
        {ui(data.dialogue.includes(msg) ? "" : msg)}
        {msg && k >= 3 && k <= 6 && !data.dialogue.includes(msg) && (
          <>
            {" "}
            <bdi lang="tr">{k === 4 ? l.key : l.tr}</bdi>
          </>
        )}
      </p>
      {msg && !data.dialogue.includes(msg) && (
        <>
          {note}
          {k === 6 && <p lang="tr">{l.scene[2]}</p>}
        </>
      )}
      {k === 7 && (
        <>
          <div className="success" role="status">
            {q.assisted ? ui("Guided recall") : ui("✓ Independent recall")}
          </div>
          <p>{activity(l.task)}</p>
          {input}
          <details>
            <summary>{ui("Self-check")}</summary>
            <p>
              {ui(
                "Did you meet the goal, choose a suitable level of politeness and give enough detail for a reply?",
              )}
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
            {ui("Save response")}
          </button>
          <p>
            {ui("Mission ·")} {activity(data.mission)}
          </p>
        </>
      )}
      <details>
        <summary>{ui("Listen & respond")}</summary>
        <p lang="tr">{data.dialogue[1]}</p>
        {audio(data.dialogue[0])}
        <details>
          <summary>{ui("Transcript")}</summary>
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
          <summary>{ui("Unit checkpoint")}</summary>
          <p>{activity(data.checkpoint)}</p>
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
            <textarea
              name="answer"
              required
              aria-label={ui("Checkpoint response")}
            />
            <button type="submit">{ui("Save checkpoint")}</button>
          </form>
        </details>
      )}
      {done && (
        <small>
          {ui("Practice completed · see Profile for delayed recall")}
        </small>
      )}
    </>
  );
}
