import { preferences, Setup, Plan, Quick, label } from "./Setup";
import { lazy, Suspense } from "react";
import { localClips } from "./packLoader";
import voices from "./voices.json";
const Recorder = lazy(() => import("./Recorder"));
let playing: HTMLAudioElement | undefined;
import { Notes } from "./Notes";
import type { Note } from "./csv";
import { Progress } from "./CalendarView";
import { AfterHours } from "./AfterHours";
import { shift, zoneValid } from "./progress";
import { Library, UnitPage, fresh } from "./Course";
import { Studio, empty } from "./Studio";
import { useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { useEffect } from "react";
import {
  db,
  boot,
  connect,
  enqueue,
  deltaFor,
  queueSync,
  owner,
} from "./storage";
import { Account } from "./Account";
import { schedule, history, type Review } from "./reviews";
import { date, grade, location as loc } from "./logic";
import "./style.css";
const deviceId = localStorage.getItem("device") || crypto.randomUUID();
localStorage.setItem("device", deviceId);
const first = "Burada var mı bilmiyorum. Benim için kontrol eder misiniz?",
  simple = "Şarj aleti var mı?",
  models = [
    "Şu modeli arıyorum.",
    "Modelini bilmiyorum. Fotoğrafını gösterebilir miyim?",
  ],
  ends = [
    "Başka şubenizde var mı?",
    "Ne zaman gelir?",
    "Teşekkür ederim, iyi günler.",
  ];
const initial = {
  ...preferences,
  zone: "Europe/Istanbul",
  story: [-1, -1, -1, -1],
  course: fresh,
  completed: [] as string[],
  studio: empty,
  step: 0,
  revealed: -1,
  started: 0,
  draft: "",
  model: 0,
  end: 0,
  done: false,
  tomorrow: "",
  dark: window.matchMedia("(prefers-color-scheme: dark)").matches,
  labDraft: "",
  labRoot: "ev",
  labHint: false,
  shopHint: false,
  mode: "Type",
  mute: false,
  cards: [
    {
      id: "shop-charger",
      tr: simple,
      en: "Do you have a charger?",
      reviews: [] as Review[],
    },
  ] as (Note & { id: string; reviews: Review[] })[],
  errors: [] as string[],
  days: [] as string[],
  wins: [] as string[],
};
export type State = typeof initial;
function AudioLine({ line }: { line: string }) {
  const [msg, set] = useState("");
  async function play(rate: number) {
    set("");
    playing?.pause();
    const s = window.speechSynthesis;
    s?.cancel();
    const hash = (voices.starter as Record<string, string>)[line];
    const url =
      localClips.get(line) ??
      (typeof hash === "string" ? "/voice/" + hash + ".mp3" : undefined);
    if (url)
      try {
        const player = new Audio(url);
        playing = player;
        player.playbackRate = rate;
        await player.play();
        return;
      } catch {}
    for (let i = 0; s && i < 12; i++) {
      const voice = s
        .getVoices()
        .find((x) => /^tr[-_]TR$/i.test(x.lang) && x.localService);
      if (voice) {
        s.cancel();
        let a = new SpeechSynthesisUtterance(line);
        a.voice = voice;
        a.lang = "tr-TR";
        a.rate = rate;
        a.onerror = () => set(line);
        s.speak(a);
        return;
      }
      await new Promise((r) => setTimeout(r, 100));
    }
    set(line);
  }
  return (
    <>
      <button onClick={() => play(1)}>▶ Listen</button>{" "}
      <button onClick={() => play(0.7)}>Slow</button>
      {msg && (
        <p role="status">
          Audio unavailable · <bdi lang="tr">{msg}</bdi>
        </p>
      )}
    </>
  );
}
function App({ start }: { start: State }) {
  const [s, set] = useState(start),
    ref = useRef(s),
    [warn, error] = useState(""),
    mode = s.mode,
    M = (mode: string) => save({ mode }),
    [feedback, F] = useState(""),
    root = s.labRoot,
    [busy, saving] = useState(false),
    [undo, U] = useState(-1);
  const t = (x: string) => label(s.language, x);
  const nav = useNavigate(),
    path = useLocation().pathname,
    shop = path === "/shop" || (path === "/" && !s.done);
  useEffect(() => {
    if (s.mute) {
      playing?.pause();
      window.speechSynthesis?.cancel();
    }
  }, [s.mute]);
  document.documentElement.className = s.dark ? "dark" : "";

  useEffect(
    () =>
      connect(start, (updated) => {
        ref.current = updated;
        set(updated);
      }),
    [],
  );
  async function save(p: Partial<State>, action = "", answer = "") {
    const before = ref.current;
    const next = { ...before, ...p };

    ref.current = next;
    if (!action) set(next);
    try {
      await db.transaction("rw", db.tables, async () => {
        await db.table("state").put({ ...next, id: 1 });
        const event = action
          ? {
              uuid: crypto.randomUUID(),
              action,
              answer,
              time: Date.now(),
              day: date(new Date(), before.zone),
              zone: before.zone,
              version: 2,
              device: deviceId,
              review: /^(review|undo) /.test(action)
                ? {
                    prompt: next.cards[Number(action.split(" ")[1])].id,
                    version: 1,
                    scheduler: "ts-fsrs@5.4.2",
                    entry:
                      next.cards[Number(action.split(" ")[1])].reviews.at(-1),
                  }
                : undefined,
              pending: false,
            }
          : undefined;
        if (event) await db.table("events").add(event);
        await enqueue(deltaFor(before, p), event);
      });
      queueSync();
      if (action) set(ref.current);
      error("");
      return true;
    } catch {
      ref.current = s;
      error("Save failed. Check free space and retry.");
      return false;
    }
  }
  const k = s.step,
    isLab = path === "/lab",
    hint = isLab ? s.labHint : s.shopHint,
    H = (v: boolean) => save(isLab ? { labHint: v } : { shopHint: v }),
    d = isLab ? s.labDraft : s.draft,
    write = (v: string) => save(isLab ? { labDraft: v } : { draft: v }),
    lab = loc(root),
    labLine = lab.parts.join(""),
    target =
      k === -1
        ? simple
        : k === 0
          ? first
          : k === 3
            ? "Kulaklık var mı?"
            : "Pil var mı?";
  const audio = (line: string) =>
    !s.mute && <AudioLine key={line} line={line} />;
  const art = (
    <img
      className="art"
      alt="A charger is missing from the shelf"
      src="/shop.svg"
    />
  );
  const due = s.cards.findIndex(
      (c) => !c.suspended && !c.deleted && +schedule(c).due <= Date.now(),
    ),
    card = s.cards[due];
  const button = (label: string, fn: () => unknown) => (
    <button className="go" onClick={fn}>
      {label}
    </button>
  );
  async function turn(step: number, p: Partial<State> = {}, answer = d) {
    if (
      await save(
        { ...p, step, draft: "", mode: "Type", shopHint: false },
        "shop " + k,
        answer,
      )
    ) {
      F("");
      if (step === 5 && path === "/") nav("/shop", { replace: true });
      scrollTo(0, 0);
    }
  }
  const field = (
    <>
      <textarea
        aria-label="Turkish answer"
        lang="tr"
        placeholder="Write in Turkish…"
        value={d}
        onChange={(e) => write(e.target.value)}
      />
      <div className="keys">
        {[..."çğıİöşü"].map((c) => (
          <button
            key={c}
            onClick={() => {
              let a = document.querySelector("textarea")!,
                i = a.selectionStart;
              write(d.slice(0, i) + c + d.slice(a.selectionEnd));
              a.focus();
              requestAnimationFrame(() => a.setSelectionRange(i + 1, i + 1));
            }}
          >
            {c}
          </button>
        ))}
      </div>
    </>
  );
  function check(line: string, ok: () => unknown) {
    const g = grade(d, [
      line,
      ...(line === first ? ["Benim için kontrol eder misiniz?"] : []),
    ]);
    if (g === "match") return ok();
    save({ errors: [line, ...s.errors] }, "attempt " + line, d);
    F(
      d.toLocaleLowerCase("tr") === "parkda"
        ? "parkta · k makes d become t here. Compare okulda."
        : g,
    );
  }
  function add(tr: string, en: string) {
    return [...s.cards, { id: crypto.randomUUID(), tr, en, reviews: [] }];
  }
  const finish = () =>
    turn(5, {
      done: true,
      cards: add(target, k === 3 ? "Ask for headphones" : "Ask for a battery"),
      days: [...new Set([...s.days, date(new Date(), s.zone)])],
      tomorrow: k === 3 ? shift(date(new Date(), s.zone), 1) : "",
    });
  const next = () => (k < 1 ? turn(k + 1) : finish());
  const route = (to: string, label: string) => (
    <Link className="row" to={to}>
      {label} ↗
    </Link>
  );
  let page = (
    <>
      <Progress state={s} save={save} />
      <h1>{t("Today")}</h1>
      {art}
      <h2 lang="tr" dir="ltr">
        Hangi modeli arıyorsunuz?
      </h2>
      <p>Handle a follow-up in a shop.</p>
      {button(
        s.tomorrow && date(new Date(), s.zone) >= s.tomorrow
          ? "Ask for batteries"
          : "Continue · 6 min",
        async () => {
          if (k === 5)
            await turn(
              s.tomorrow && date(new Date(), s.zone) >= s.tomorrow ? 4 : 0,
            );
          nav("/shop");
        },
      )}
      {route(
        "/cards",
        "Two minutes · " +
          s.cards.filter(
            (c) => !c.suspended && !c.deleted && +schedule(c).due <= Date.now(),
          ).length +
          " due",
      )}
      {button("I said that today", () =>
        save({ wins: [first, ...s.wins] }, "win", first),
      )}
      {s.wins[0]}
      <Plan s={s} save={save} />
    </>
  );
  if (shop)
    page = (
      <>
        <header>
          <Link to="/today">× {t("Save & exit")}</Link>
          <button
            aria-label="Switch theme"
            onClick={() => save({ dark: !s.dark })}
          >
            {s.dark ? "☀" : "☾"}
          </button>
          <progress max="5" value={Math.max(0, k) + 1} />
        </header>
        <small>01　/　Kadıköy · Electronics</small>
        {k < 1 && art}
        {k === 1 || k === 2 ? (
          <>
            <h1 lang="tr">
              {k === 1
                ? "Hangi modeli arıyorsunuz?"
                : (s.model ? "Tabii, bakayım." : "Bu modeli biliyorum.") +
                  " Şu an elimizde yok."}
            </h1>
            {audio(
              k === 1 ? "Hangi modeli arıyorsunuz?" : "Şu an elimizde yok.",
            )}
            <p>
              {k === 1
                ? "Which model are you looking for?"
                : "Out of stock. What would you like to do?"}
            </p>
            {(k === 1 ? models : ends).map((x, i) => (
              <button
                className="row"
                key={x}
                onClick={() =>
                  turn(k + 1, k === 1 ? { model: i } : { end: i }, x)
                }
              >
                {x}
                <br />
                <small>
                  {
                    (k === 1
                      ? ["Point it out", "Offer a photo"]
                      : [
                          "Try another branch",
                          "Ask when it arrives",
                          "Leave politely",
                        ])[i]
                  }
                </small>
              </button>
            ))}
          </>
        ) : k === 5 ? (
          <>
            <h1>Phrase saved.</h1>
            <p>
              {s.tomorrow
                ? "Tomorrow you’ll ask for a different item."
                : "You handled another item."}
            </p>
            <Setup s={s} save={save} audio={audio} />
            {route("/today", t("Today"))}
            {route("/profile", "Preferences & backup")}
          </>
        ) : (
          <>
            <h1>
              {k === 0
                ? "You can’t find the charger. Ask someone to check."
                : k < 0
                  ? "Ask if they have a charger."
                  : k === 3
                    ? "Now ask for headphones."
                    : "Ask for a battery."}
            </h1>
            {k === 3 && (
              <p>
                Staff ·{" "}
                {["Evet, Moda’da var.", "Yarın gelir.", "İyi günler."][s.end]}
              </p>
            )}
            {k < 1 && audio(target)}{" "}
            <button onClick={() => H(!hint)}>{t("Hint")}</button>
            {k === 0 && (
              <button onClick={() => turn(-1)}>{t("Too hard")}</button>
            )}
            {(hint || feedback || mode === "Aloud") && (
              <section>
                <h2 lang="tr">{target}</h2>
                {k === 0 && (
                  <details>
                    <summary>Meaning & chunks</summary>I’m not sure if you have
                    it here. Could you check for me?
                    <p lang="ar" dir="rtl">
                      لا أعرف إن كان متوفراً هنا. هل يمكنكم التحقق من أجلي؟
                    </p>
                    Burada · here / bilmiyorum · I don’t know / benim için · for
                    me
                    <details>
                      <summary>var mı</summary>Is it available?
                    </details>
                    <details>
                      <summary>misiniz</summary>Polite question ending
                    </details>
                  </details>
                )}
              </section>
            )}
            <div className="dock">
              {["Type", "Build", "Aloud"].map((x) => (
                <button key={x} aria-pressed={mode === x} onClick={() => M(x)}>
                  {t(x)}
                </button>
              ))}
              {mode === "Build" && (
                <div>
                  {target
                    .split(" ")
                    .reverse()
                    .map((x) => (
                      <button
                        key={x}
                        onClick={() => save({ draft: (d + " " + x).trim() })}
                      >
                        {x}
                      </button>
                    ))}
                </div>
              )}
              {mode !== "Aloud" ? (
                field
              ) : (
                <Suspense fallback={<p>Loading recorder…</p>}>
                  <Recorder key={target} />
                </Suspense>
              )}
              <p role="status">{feedback}</p>
              {button(
                mode === "Aloud" ? "I repeated it" : t("Check answer"),
                () => (mode === "Aloud" ? next() : check(target, next)),
              )}
            </div>
          </>
        )}
      </>
    );
  else if (path === "/quick") page = <Quick s={s} save={save} />;
  else if (path === "/cards")
    page = (
      <>
        <h1>{t("Cards")}</h1>
        {busy && <p role="status">Saving review…</p>}
        {card ? (
          <section>
            <small>Recall before revealing</small>
            <h2>{card.en}</h2>
            {s.revealed === due ? (
              <>
                <h2 lang="tr">{card.tr}</h2>
                {audio(card.tr)}
                <p dir="rtl" lang="ar">
                  {card.ar}
                </p>
                <p>{card.example}</p>
                {card.context && <p>{card.context}</p>}
                <small>
                  {card.reviews.length
                    ? "FSRS · due " + schedule(card).due.toLocaleString()
                    : "New · first review"}
                </small>
                <div>
                  {([1, 2, 3, 4] as const).map((g) => {
                    let time = Date.now(),
                      updated = {
                        ...card,
                        reviews: [
                          ...card.reviews,
                          {
                            id: crypto.randomUUID(),
                            time,
                            g,
                            elapsed: Math.max(0, time - s.started),
                          },
                        ],
                      };
                    return (
                      <button
                        key={g}
                        disabled={busy}
                        onClick={async () => {
                          saving(true);
                          updated.reviews[updated.reviews.length - 1].elapsed =
                            Math.max(0, Date.now() - s.started);
                          updated.reviews[updated.reviews.length - 1].time =
                            Date.now();
                          if (
                            await save(
                              {
                                revealed: -1,
                                cards: s.cards.map((c, i) =>
                                  i === due ? updated : c,
                                ),
                              },
                              "review " + due,
                              String(g),
                            )
                          ) {
                            U(due);
                          }
                          saving(false);
                        }}
                      >
                        {["Again", "Hard", "Good", "Easy"][g - 1]} ·{" "}
                        {schedule(updated).due.toLocaleString()}
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              button(t("Reveal"), () =>
                save({ revealed: due, started: Date.now() }, "reveal"),
              )
            )}
          </section>
        ) : (
          <p>All caught up.</p>
        )}
        {undo >= 0 &&
          button("Undo", async () => {
            if (
              await save(
                {
                  revealed: -1,
                  cards: s.cards.map((c, i) =>
                    i === undo
                      ? {
                          ...c,
                          reviews: [
                            ...c.reviews,
                            {
                              id: crypto.randomUUID(),
                              time: Date.now(),
                              g: 1 as const,
                              undo: history(c.reviews).at(-1)!.id,
                            },
                          ],
                        }
                      : c,
                  ),
                },
                "undo " + undo,
              )
            )
              U(-1);
          })}
        <h2>{t("I heard this today")}</h2>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget,
              f = new FormData(form);
            if (
              await save(
                {
                  cards: add(
                    String(f.get("tr")),
                    String(f.get("en") || "Inbox · unverified"),
                  ),
                },
                "capture",
              )
            )
              form.reset();
          }}
        >
          <input required name="tr" placeholder="Turkish phrase" />
          <input name="en" placeholder="Situation or guess (optional)" />
          <button>{t("Save card")}</button>
        </form>
        <Notes cards={s.cards} save={save} />
      </>
    );
  else if (path === "/learn")
    page = (
      <>
        <h1>{t("Learn")}</h1>
        <Library state={s} />
        {route("/lab", "Suffix Lab · Neredesin?")}
        {route("/shop", "Finding items")}
        <h2>Field notes</h2>
        {[
          "Ben de evdeyim. · I’m home too.",
          "Evde misin? · Are you home?",
          "kitap → kitabı",
          "ağaç → ağacı",
          "saat → saati",
          "Ankara’da",
          "araba → arabaya",
          "ben → bana",
        ].map((x) => (
          <p key={x}>{x}</p>
        ))}
      </>
    );
  else if (path.startsWith("/unit/"))
    page = (
      <UnitPage
        key={path}
        id={path.slice(6)}
        state={s}
        save={save}
        audio={audio}
      />
    );
  else if (path === "/lab")
    page = (
      <>
        <h1>{t("Suffix Lab")}</h1>
        <h2>Neredesin?</h2>
        {["ev", "okul", "park", "iş"].map((x) => (
          <button
            key={x}
            aria-pressed={root === x}
            onClick={() => {
              save({ labRoot: x, labDraft: "", labHint: false });
              F("");
            }}
          >
            {x}
          </button>
        ))}
        <p>
          Last vowel <mark>{lab.v}</mark> · final letter <mark>{lab.last}</mark>
        </p>
        {field}
        {button("Predict", () => check(labLine, () => F("Correct")))}
        <p role="status">{feedback}</p>
        <button onClick={() => H(!hint)}>Unfold</button>
        {(feedback || hint) && (
          <section>
            <h2>{labLine}</h2>
            {audio(labLine)}
            <h2>{lab.parts.join(" + ")}</h2>Place + location + connector + I
            <p>
              After k or ş here use t. The vowel pair is a / ı after a or u
              here, e / i after e or i.
            </p>
            <a href="https://www.turkishtextbook.com/at-in-and-on-da-de/">
              Source · location
            </a>
          </section>
        )}
      </>
    );
  else if (path === "/practice")
    page = (
      <>
        <h1>{t("Practice")}</h1>
        <Studio
          session={s.studio}
          audio={audio}
          commit={(studio, answer) =>
            save(
              {
                studio,
                ...(studio.stage === 3
                  ? {
                      days: [...new Set([...s.days, date(new Date(), s.zone)])],
                    }
                  : {}),
              },
              "studio " + studio.scene + " " + studio.stage,
              answer,
            )
          }
        />
        {route("/shop", "Shop conversation")}
        {route("/lab", "Predict a suffix")}
        <AfterHours s={s} save={save} audio={audio} />
        <h2>Mistake notebook</h2>
        {s.errors.length
          ? s.errors.map((x, i) => (
              <details key={i}>
                <summary>Recall · {x.slice(0, 3)}…</summary>
                {x}
                {audio(x)}
                {button("Save to cards", () =>
                  save(
                    { cards: add(x, "Repair · " + x.slice(0, 3)) },
                    "repair",
                  ),
                )}
              </details>
            ))
          : "No corrections saved yet."}
      </>
    );
  else if (path === "/profile")
    page = (
      <>
        <h1>{t("Profile")}</h1>
        <Setup s={s} save={save} audio={audio} />
        <Progress full state={s} save={save} />
        <Account state={s} />
        {button(s.dark ? "Light theme" : "Dark theme", () =>
          save({ dark: !s.dark }),
        )}
        {button(s.mute ? "Enable sound" : "Mute", () =>
          save({ mute: !s.mute }),
        )}
        {button("Export backup", async () => {
          const a = document.createElement("a");
          a.href = URL.createObjectURL(
            new Blob([
              JSON.stringify({
                version: 1,
                state: s,
                events: await db.table("events").toArray(),
              }),
            ]),
          );
          a.download = "MeLearnig.json";
          a.click();
        })}
        {!owner && (
          <label>
            Restore on a fresh browser
            <input
              type="file"
              accept=".json"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                try {
                  const b = JSON.parse(await file.text()),
                    a: State = { ...initial, ...b.state };
                  if (
                    b.version !== 1 ||
                    !b.state ||
                    !zoneValid(a.zone) ||
                    !Array.isArray(a.story) ||
                    a.story.length !== 4 ||
                    !a.story.every((v) => [-1, 3, 5].includes(v)) ||
                    !a.course ||
                    ![0, 1, 2].includes(a.course.lesson) ||
                    ![0, 1, 2, 3, 4, 5, 6, 7].includes(a.course.step) ||
                    typeof a.course.text !== "string" ||
                    !Array.isArray(a.completed) ||
                    !a.studio ||
                    ![0, 1, 2, 3].includes(a.studio.stage) ||
                    ![0, 1].includes(a.studio.first) ||
                    ![0, 1].includes(a.studio.last) ||
                    typeof a.studio.repeat !== "string" ||
                    !Array.isArray(b.state.cards) ||
                    !Array.isArray(b.events) ||
                    !Array.isArray(a.cards) ||
                    !Number.isInteger(a.step) ||
                    a.step < -1 ||
                    a.step > 5 ||
                    Object.keys(initial).some(
                      (key) =>
                        typeof a[key as keyof State] !==
                        typeof initial[key as keyof State],
                    ) ||
                    ![a.days, a.errors, a.wins].every(
                      (xs) =>
                        Array.isArray(xs) &&
                        xs.every((x) => typeof x === "string"),
                    ) ||
                    !a.cards.every(
                      (c) =>
                        typeof c.tr === "string" &&
                        typeof c.en === "string" &&
                        Array.isArray(c.reviews) &&
                        c.reviews.every(
                          (r) =>
                            [1, 2, 3, 4].includes(r.g) &&
                            Number.isFinite(r.time),
                        ),
                    ) ||
                    !b.events.every(
                      (v: { uuid: string }) => typeof v.uuid === "string",
                    )
                  )
                    throw Error();
                  await db.transaction(
                    "rw",
                    db.table("state"),
                    db.table("events"),
                    async () => {
                      if (
                        (await db.table("state").count()) ||
                        (await db.table("events").count())
                      )
                        throw Error();
                      await db.table("state").add({ ...a, id: 1 });
                      await db.table("events").bulkAdd(b.events);
                    },
                  );
                  window.location.assign("/today");
                } catch {
                  error(
                    "Restore failed. Use a version 1 backup in an empty browser profile.",
                  );
                }
              }}
            />
          </label>
        )}
        {!s.installHidden &&
          !matchMedia("(display-mode: standalone)").matches && (
            <section>
              <p>
                In Safari use Share → Add to Home Screen. Keep a separate
                backup.
              </p>
              <button onClick={() => save({ installHidden: true })}>
                Dismiss installation tip
              </button>
            </section>
          )}
      </>
    );
  return (
    <main lang={s.language} dir={s.language === "ar" ? "rtl" : "ltr"}>
      {warn && <p role="alert">{warn}</p>}
      {!shop && !path.startsWith("/unit/") && (
        <header>
          <strong>
            <img width="32" src="/mark.svg" alt="" /> MeLearnig
          </strong>
          <button
            aria-label="Switch theme"
            onClick={() => save({ dark: !s.dark })}
          >
            {s.dark ? "☀" : "☾"}
          </button>
          <Link to="/profile">{t("Profile")}</Link>
        </header>
      )}
      {page}
      {!shop && !path.startsWith("/unit/") && (
        <nav>
          {["Today", "Learn", "Cards", "Practice"].map((x) => (
            <Link
              key={t(x)}
              onClick={() => {
                F("");
              }}
              to={"/" + x.toLowerCase()}
            >
              {t(x)}
            </Link>
          ))}
        </nav>
      )}
    </main>
  );
}
boot()
  .then((start) =>
    createRoot(document.getElementById("root")!).render(
      <BrowserRouter>
        <App
          start={{
            ...initial,
            ...start,
            cards: (start?.cards ?? initial.cards).map(
              (c: State["cards"][number], i: number) => ({
                ...c,
                id: c.id || "legacy-" + i,
              }),
            ),
          }}
        />
      </BrowserRouter>,
    ),
  )
  .catch(
    () =>
      (document.body.innerText =
        "Storage unavailable. Enable site storage and reload."),
  );
