import { useState, useEffect, lazy, Suspense } from "react";
import { Link, useLocation } from "react-router-dom";
import { glossary, phrases } from "./study.json";
import { evidence, evaluate, searchable, type Exercise } from "./study";
import { useEvidence, type Props } from "./Daily";
import { label } from "./Setup";
import { queue, history } from "./reviews";
import { shift } from "./progress";
import { date, clean } from "./logic";
const Recorder = lazy(() => import("./Recorder"));
interface Word {
  id: string;
  tr: string;
  en: string;
  ar: string;
  example: string;
  unit: string;
  pos: string;
  title: string;
  root?: string;
  topic?: string;
  accepted?: string[];
}
const words: Word[] = [
  ...glossary.flatMap((g) =>
    g.items.flatMap((w, i) => [
      { ...w, id: g.id + "-" + i, unit: g.unit, title: g.title, topic: g.id },
      {
        ...w,
        id: g.id + "-root-" + i,
        tr: w.root,
        en: w.meaning,
        ar: w.arabic,
        unit: g.unit,
        title: g.title,
        topic: g.id,
      },
    ]),
  ),
  ...phrases,
];
const conjugations = [
  ["gelmek", "geliyorum", "gelmiyorum", "geliyor muyum?"],
  ["gitmek", "gidiyorum", "gitmiyorum", "gidiyor muyum?"],
  ["aramak", "arıyorum", "aramıyorum", "arıyor muyum?"],
  ["okumak", "okuyorum", "okumuyorum", "okuyor muyum?"],
];
function Explorer() {
  const [index, I] = useState(0);
  return (
    <details>
      <summary>Conjugation explorer</summary>
      <label>
        Present continuous · I
        <select value={index} onChange={(e) => I(Number(e.target.value))}>
          {conjugations.map(([verb], i) => (
            <option value={i} key={verb}>
              {verb}
            </option>
          ))}
        </select>
      </label>
      {conjugations[index].slice(1).map((line, i) => (
        <p key={line}>
          {["Positive", "Negative", "Question"][i]} ·{" "}
          <bdi lang="tr">{line}</bdi>
        </p>
      ))}
    </details>
  );
}
function SaveWord({ word: w, s, save }: Props & { word: Word }) {
  const existing = s.cards.find(
    (c) => !c.deleted && (c.id === w.id || clean(c.tr) === clean(w.tr)),
  );
  const [note, N] = useState(existing?.note ?? ""),
    [msg, M] = useState("");
  async function put(kind: string) {
    const separate = kind === "Separate card";
    const prior = separate ? undefined : existing;
    const card = {
      ...(prior ?? {
        id: crypto.randomUUID(),
        tr: w.tr,
        en: w.en,
        ar: w.ar,
        example: w.example,
        reviews: [],
        deck: "Vocabulary",
        context: w.id,
      }),
      note,
      learning: kind === "Add to I Learn" || !!prior?.learning,
      favourite: kind === "Favourite" ? !prior?.favourite : !!prior?.favourite,
      base: prior?.revision ?? "original",
      revision: crypto.randomUUID(),
    };
    const cards = prior
      ? s.cards.map((c) => (c.id === prior.id ? card : c))
      : [...s.cards, card];
    if (await save({ cards }, "vocabulary " + w.id)) M("Saved · " + card.tr);
  }
  return (
    <details>
      <summary>{existing ? "Edit saved card" : "Save to cards"}</summary>
      <label>
        Personal note
        <textarea
          value={note}
          maxLength={1000}
          onChange={(e) => N(e.target.value)}
        />
      </label>
      {existing && (
        <p>
          Already in {existing.deck || "Cards"} ·{" "}
          {history(existing.reviews).length} reviews. Changes use this card
          unless you choose a separate copy.
        </p>
      )}
      {[
        "Save note",
        "Add to I Learn",
        "Favourite",
        ...(existing ? ["Separate card"] : []),
      ].map((x) => (
        <button
          type="button"
          key={x}
          aria-pressed={
            x === "Favourite"
              ? !!existing?.favourite
              : x === "Add to I Learn"
                ? !!existing?.learning
                : undefined
          }
          onClick={() => put(x)}
        >
          {x === "Save note" && !existing ? "Save to deck" : x}
        </button>
      ))}
      <p role="status">{msg}</p>
    </details>
  );
}
function Drill({
  word: w,
  listen = false,
  ...props
}: Props & { word: Word; listen?: boolean }) {
  const { s, save, audio } = props,
    t = (x: string) => label(s.language, x);
  const id = (listen ? "listen-" : "") + w.id.replaceAll(".", "-");
  const day = date(new Date(), s.zone);
  const prior = s.attempts[id];
  const current =
    prior && (!prior.result || prior.day === day)
      ? prior
      : { id, text: "", aided: false, result: "", day };
  const [busy, B] = useState(false);
  const x: Exercise = {
    id,
    prompt: s.explanation === "ar" && w.ar ? w.ar : w.en,
    expected: w.tr,
    concept: w.topic ?? "vocab",
    variants: w.accepted ?? [],
    hint: w.tr.slice(0, 1) + "…",
    independent: !current.aided,
  };
  async function check() {
    if (busy || !current.text.trim()) return;
    B(true);
    const result = evaluate(current.text, x),
      pass = ["exact", "normalised", "alternative"].includes(result);
    await save(
      {
        exercise: { ...current, result: pass ? "match" : result, aided: true },
      },
      "study " +
        id +
        " " +
        (pass ? "pass" : "retry") +
        " " +
        (x.independent ? "independent" : "guided") +
        " " +
        result,
      current.text,
    );
    B(false);
  }
  return (
    <section className="drill">
      <h2>{listen ? t("Listen and write") : t("Say it in Turkish")}</h2>
      {listen ? (
        s.mute ? (
          <button type="button" onClick={() => save({ mute: false })}>
            Enable sound
          </button>
        ) : (
          audio(w.tr)
        )
      ) : (
        <p dir="auto">
          {x.prompt}{" "}
          {w.root && w.root !== w.tr && (
            <>
              {" "}
              · <bdi lang="tr">{w.root}</bdi>
            </>
          )}
        </p>
      )}
      <label>
        {t("Your answer")}
        <textarea
          lang="tr"
          dir="ltr"
          value={current.text}
          disabled={busy}
          onChange={(e) =>
            save({ exercise: { ...current, text: e.target.value, result: "" } })
          }
        />
      </label>
      <button
        type="button"
        className="go"
        disabled={busy || !current.text.trim()}
        onClick={check}
      >
        {t("Check")}
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() =>
          save({ exercise: { ...current, aided: true, result: "model" } })
        }
      >
        {t(listen ? "Show transcript" : "Show model")}
      </button>
      <div role="status">
        {current.result && (
          <>
            <p>
              {
                (
                  {
                    match: "✓ Match",
                    letters: "Check Turkish letters. Meaning can change.",
                    origin:
                      "You gave the starting point. Drop final n to describe a location.",
                    location:
                      "You gave a location. Add n for a starting point.",
                    compare: "Different wording. Compare the meaning yourself.",
                    model: "Model answer",
                  } as Record<string, string>
                )[current.result]
              }
            </p>
            <bdi lang="tr">{w.tr}</bdi> · {w.en}
            <p lang="tr" dir="ltr">
              {w.example}
            </p>
            {!listen && audio(w.tr)}
          </>
        )}
        {current.aided && <small>{t("Further attempts are guided.")}</small>}
      </div>
      {current.result && <SaveWord {...props} word={w} />}
    </section>
  );
}
function Vocabulary(props: Props) {
  const { s, audio } = props,
    t = (v: string) => label(s.language, v);
  const [q, Q] = useState(""),
    [filter, F] = useState("All"),
    [limit, L] = useState(16),
    [active, A] = useState("");
  const due = new Set(queue(s.cards, s.mute).map((d) => s.cards[d.index].id));
  const byText = new Map(
    s.cards.filter((c) => !c.deleted).map((c) => [clean(c.tr), c]),
  );
  const entries: Word[] = [
    ...words,
    ...s.cards
      .filter(
        (c) => !c.deleted && !words.some((w) => clean(w.tr) === clean(c.tr)),
      )
      .map((c) => ({
        ...c,
        ar: c.ar ?? "",
        example: c.example ?? "",
        title: c.deck ?? "Cards",
        unit: "",
        pos: "custom",
      })),
  ];
  const matches = entries.filter((w) => {
    const c = byText.get(clean(w.tr));
    if (
      !searchable(
        [w.tr, w.en, w.ar, w.title, w.root, w.example, c?.note].join(" "),
      ).includes(searchable(q))
    )
      return false;
    return (
      filter === "All" ||
      w.pos === filter ||
      w.unit.slice(0, 2) === filter ||
      filter === w.title ||
      (filter === "Favourites" && c?.favourite) ||
      (filter === "I Learn" && c?.learning) ||
      (filter === "Due" && c && due.has(c.id)) ||
      (filter === "Difficult" &&
        c &&
        (history(c.reviews).at(-1)?.g ?? 4) < 3) ||
      (filter === "Encountered" && (s.completed.includes(w.id) || !!c))
    );
  });
  return (
    <>
      <label>
        {t("Search Turkish, English or Arabic")}
        <input type="search" value={q} onChange={(e) => Q(e.target.value)} />
      </label>
      <label>
        {t("Filter vocabulary")}
        <select value={filter} onChange={(e) => F(e.target.value)}>
          {[
            ...new Set([
              "All",
              "Encountered",
              "Favourites",
              "Due",
              "I Learn",
              "Difficult",
              "custom",
              "A1",
              "A2",
              "B1",
              "B2",
              ...entries.map((w) => w.pos),
              ...entries.map((w) => w.title),
            ]),
          ].map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
      </label>
      <p role="status">{matches.length} entries</p>
      {matches.slice(0, limit).map((w) => (
        <div key={w.id}>
          <button
            type="button"
            className="row"
            aria-expanded={active === w.id}
            onClick={() => A(w.id === active ? "" : w.id)}
          >
            <bdi lang="tr">{w.tr}</bdi> · {w.en}
            <br />
            <bdi lang="ar">{w.ar}</bdi>
          </button>
          {active === w.id && (
            <section>
              <small>
                {w.pos} · {w.title}
              </small>
              <p lang="tr" dir="ltr">
                {w.example}
              </p>
              {audio(w.tr)}
              {w.unit && <Link to={"/unit/" + w.unit}>{w.unit}</Link>}{" "}
              {w.topic && <Link to={"/grammar/" + w.topic}>Grammar</Link>}
              <SaveWord {...props} word={w} />
              <details>
                <summary>{t("Practise now")}</summary>
                <Drill {...props} word={w} />
              </details>
            </section>
          )}
        </div>
      ))}
      {matches.length > limit && (
        <button type="button" onClick={() => L(limit + 24)}>
          {t("More words")}
        </button>
      )}
    </>
  );
}
function Transfer({
  topic: g,
  events,
  ...props
}: Props & {
  topic: (typeof glossary)[number];
  events: ReturnType<typeof useEvidence>;
}) {
  const a = g.application;
  const [expanded, X] = useState(false);
  const early = evidence(events, g.id + "-apply").attempts.find(
    (x) => x.independent,
  );
  const due = early && shift(early.day, 7);
  const today = date(new Date(), props.s.zone);
  const later =
    !!due &&
    today >= due &&
    !evidence(events, g.id + "-later").attempts.some((x) => x.day >= due);
  const task: Word = {
    id: g.id + (later ? "-later" : "-apply"),
    tr: later ? a.model : a.tr,
    en: later ? a.later : a.en,
    ar: later ? a.laterAr : a.ar,
    accepted: later ? [] : [a.alternative],
    title: g.title,
    unit: g.unit,
    pos: "phrase",
    example: "",
  };
  return (
    <details
      open={later || props.s.exercise.id === task.id || expanded}
      onToggle={(e) => X(e.currentTarget.open)}
    >
      <summary>
        {later ? "One-week challenge" : "Use it in a situation"}
      </summary>
      <p>Try a full sentence. Compare other natural responses yourself.</p>
      {(expanded || later || props.s.exercise.id === task.id) && (
        <Drill {...props} word={task} key={task.id} />
      )}
      {due && !later && (
        <small>
          First attempt · {early?.day} · Follow-up date · {due}
        </small>
      )}
    </details>
  );
}
export default function Academy(props: Props) {
  const { s, save } = props,
    t = (x: string) => label(s.language, x);
  const [, mode, key, position] = useLocation().pathname.split("/");
  const [query, Q] = useState(""),
    [index, I] = useState(() => {
      const prior = s.exercise.id.split("-");
      return (
        Number(
          position ??
            (prior[0] === key && /^\d+$/.test(prior[1]) ? prior[1] : 0),
        ) || 0
      );
    });
  const rows = useEvidence();
  const g = glossary.find((x) => x.id === key);
  const title = t(
    mode === "listen"
      ? "Listen and write"
      : mode === "grammar"
        ? "Grammar Academy"
        : "Vocabulary Library",
  );
  useEffect(() => {
    document.title = title + " · MeLearning";
    document.querySelector("h1")?.focus({ preventScroll: true });
  }, [title]);
  const id = g?.id + "-" + index;
  const item = words.find((w) => w.id === id);
  const seen = evidence(rows, id);
  const listening = phrases.find((w) => w.id === s.listening) ?? phrases[0];
  return (
    <>
      <Link to={mode === "listen" ? "/practice" : "/learn"}>
        ‹ {t(mode === "listen" ? "Practice" : "Learn")}
      </Link>
      <h1 tabIndex={-1}>{title}</h1>
      {mode === "vocabulary" ? (
        <Vocabulary {...props} />
      ) : mode === "listen" ? (
        <>
          <label>
            {t("Recording")}
            <select
              value={listening.id}
              onChange={(e) => save({ listening: e.target.value })}
            >
              {phrases.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.id} · {p.title}
                </option>
              ))}
            </select>
          </label>
          <p>
            Download the corresponding unit for offline audio. Synthetic Turkish
            voice.
          </p>
          <Drill key={listening.id} {...props} word={listening} listen />
          <details>
            <summary>{t("Speak and compare")}</summary>
            <Suspense fallback={null}>
              <Recorder />
            </Suspense>
          </details>
        </>
      ) : g && item ? (
        <>
          <Link to="/grammar">{t("All topics")}</Link>
          <h2>
            {s.language === "ar"
              ? g.application.arabic
              : s.language === "tr"
                ? g.application.turkish
                : g.title}
          </h2>
          <p dir="auto">{s.explanation === "ar" ? g.ar : g.en}</p>
          <div className="roots">
            {g.items.map((a, i) => (
              <button
                type="button"
                lang="tr"
                key={a.root}
                aria-pressed={index === i}
                onClick={() => I(i)}
              >
                {a.root}
              </button>
            ))}
          </div>
          <small>
            {seen.status} · {seen.attempts.length} past attempts
          </small>
          {seen.attempts.length > 0 && (
            <details>
              <summary>Attempt history</summary>
              {seen.attempts
                .slice(-10)
                .reverse()
                .map((a) => (
                  <p key={a.time}>
                    {a.day} · {a.independent ? "Independent" : "Guided"} ·{" "}
                    <bdi lang="tr">{a.answer}</bdi> ·{" "}
                    {a.correct ? "Match" : "Compare"}
                  </p>
                ))}
            </details>
          )}
          <Drill {...props} key={id} word={item} />
          <details
            key={"comparison-" + id}
            onToggle={(e) => {
              if (e.currentTarget.open)
                void save({
                  exercise: {
                    id,
                    day: date(new Date(), s.zone),
                    text: s.attempts[id]?.text ?? "",
                    aided: true,
                    result: "model",
                  },
                });
            }}
          >
            <summary>Compare forms · guided</summary>
            {g.items.map((w) => {
              let n = 0;
              while (n < w.root.length && w.tr[n] === w.root[n]) n++;
              return (
                <p key={w.tr} dir="ltr" lang="tr">
                  {w.root} → {w.tr.slice(0, n)}
                  <mark>{w.tr.slice(n)}</mark> · {w.example}
                </p>
              );
            })}
          </details>
          <Transfer {...props} topic={g} events={rows} />
          <Link className="row" to={"/unit/" + g.unit}>
            Related lesson · {g.unit}
          </Link>
          <a
            href={
              "https://yazim.tdk.gov.tr/content/" +
              (g.source === "HARM"
                ? "02-sesler-ve-ses-uyumlari"
                : "03-bazi-kelime-ve-eklerin-yazilisi") +
              ".html"
            }
          >
            TDK · spelling reference
          </a>
        </>
      ) : (
        <>
          <p>
            Draft practice · choose a form, try it from memory and compare
            examples.
          </p>
          <Explorer />
          <label>
            {t("Find a topic")}
            <input
              type="search"
              value={query}
              onChange={(e) => Q(e.target.value)}
            />
          </label>
          {glossary
            .filter((x) =>
              searchable(JSON.stringify(x)).includes(searchable(query)),
            )
            .map((x) => (
              <Link key={x.id} className="row" to={"/grammar/" + x.id}>
                <small>{x.unit.slice(0, 2)}</small>{" "}
                {s.language === "ar"
                  ? x.application.arabic
                  : s.language === "tr"
                    ? x.application.turkish
                    : x.title}{" "}
                ↗<br />
                <small>
                  {
                    x.items.filter(
                      (_, i) => evidence(rows, x.id + "-" + i).attempts.length,
                    ).length
                  }{" "}
                  / {x.items.length} practised
                </small>
              </Link>
            ))}
        </>
      )}
    </>
  );
}
