import { ArrowUpRight } from "lucide-react";
import { useUi, Locale, translate } from "./Locale";
import { Reminders, ReminderNotice } from "./ReminderPanel";
import { Street, Win } from "./Street";
const Repair = lazy(() =>
  import("./Repair").then((m) => ({ default: m.Repair })),
);
const Tutor = lazy(() => import("./Tutor").then((m) => ({ default: m.Tutor })));
const Deck = lazy(() => import("./Deck").then((m) => ({ default: m.Deck })));
import { Icon } from "./Icons";
import { preferences, Setup, Plan, Quick, label } from "./Setup";
import { lazy, Suspense } from "react";
import { productName } from "./identity";
import { localClips, upgradeDownloads } from "./packLoader";
import voices from "./voices.json";
import { blank } from "./study";
import { WeakAreas } from "./WeakAreas";
import { Daily, EvidencePanel } from "./Daily";
const Academy = lazy(() => import("./Academy"));
const Recorder = lazy(() => import("./Recorder"));
let playing: HTMLAudioElement | undefined;
let generation = 0;
function silence() {
  generation++;
  playing?.pause();
  playing = undefined;
  window.speechSynthesis?.cancel();
}
const Notes = lazy(() => import("./Notes").then((m) => ({ default: m.Notes })));
import type { Note } from "./csv";
import { Progress } from "./CalendarView";
const AfterHours = lazy(() =>
  import("./AfterHours").then((m) => ({ default: m.AfterHours })),
);
const Recovery = lazy(() =>
  import("./Recovery").then((m) => ({ default: m.Recovery })),
);
import { shift } from "./progress";
import { fresh } from "./courseState";
const Library = lazy(() =>
  import("./Course").then((m) => ({ default: m.Library })),
);
const UnitPage = lazy(() =>
  import("./Course").then((m) => ({ default: m.UnitPage })),
);
import { empty } from "./courseState";
const Studio = lazy(() =>
  import("./Studio").then((m) => ({ default: m.Studio })),
);
import { useState, useRef, useMemo } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { useLayoutEffect, useEffect } from "react";
import {
  db,
  boot,
  connect,
  enqueue,
  deltaFor,
  queueSync,
  owner,
} from "./storage";
const Account = lazy(() =>
  import("./Account").then((m) => ({ default: m.Account })),
);
import { queue, promptID, type Review } from "./reviews";
import { date, grade, location as loc } from "./logic";
import "./fonts.css";
import "./style.css";
import "./polish.css";
import "./session.css";
import { Learning, LiveStreak } from "./Learning";
import {
  Moon,
  Sun,
  ChevronRight,
  Volume2,
  VolumeX,
  ShieldCheck,
  Settings2,
} from "lucide-react";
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
  session: blank,
  listening: "A1-1.1",
  exercise: { id: "", text: "", aided: false, result: "", day: "" },
  attempts: {} as Record<
    string,
    { id: string; text: string; aided: boolean; result: string; day: string }
  >,
  zone: "Europe/Istanbul",
  story: [-1, -1, -1, -1],
  course: fresh,
  completed: [] as string[],
  studio: empty,
  step: 0,
  revealed: -1,
  revealId: "",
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
      ar: "هل لديكم شاحن؟",
      reviews: [] as Review[],
    },
  ] as (Note & { id: string; reviews: Review[] })[],
  errors: [] as string[],
  days: [] as string[],
  wins: [] as string[],
};
export type State = typeof initial;
function AudioLine({ line }: { line: string }) {
  const ui = useUi();

  const [msg, set] = useState("");
  async function play(rate: number) {
    set("");
    silence();
    const request = generation;
    const s = window.speechSynthesis;
    const hash = (voices.starter as Record<string, string>)[line];
    const clip = (voices.course as Record<string, string>)[line];
    const url =
      localClips.get(line) ??
      (typeof clip === "string" ? "/course/" + clip + ".mp3" : undefined) ??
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
      if (request !== generation) return;
      const voice = s
        .getVoices()
        .find((x) => /^tr[-_]TR$/i.test(x.lang) && x.localService);
      if (voice) {
        s.cancel();
        let a = new SpeechSynthesisUtterance(line);
        a.voice = voice;
        a.lang = "tr-TR";
        a.rate = rate;
        a.onerror = () => {
          if (request === generation) set(line);
        };
        s.speak(a);
        return;
      }
      await new Promise((r) => setTimeout(r, 100));
    }
    if (request === generation) set(line);
  }
  return (
    <>
      <button type="button" onClick={() => play(1)}>
        <Volume2 aria-hidden size={19} /> {ui("Listen")}
      </button>{" "}
      <button type="button" onClick={() => play(0.7)}>
        {ui("Slow")}
      </button>
      {msg && (
        <p role="status">
          {ui("Audio unavailable ·")} <bdi lang="tr">{msg}</bdi>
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
    chooseMode = (mode: string) => save({ mode }),
    [feedback, F] = useState(""),
    root = s.labRoot;
  const t = (x: string) => label(s.language, x);
  const ui = (text: string) => translate(s.language, text);
  const nav = useNavigate(),
    path = useLocation().pathname,
    shop = path === "/shop" || (path === "/" && !s.done);
  // biome-ignore lint/correctness/useExhaustiveDependencies: navigation and mute changes stop pending playback
  useEffect(() => {
    silence();
    const interrupt = () => {
      if (document.hidden) silence();
    };
    document.addEventListener("visibilitychange", interrupt);
    return () => document.removeEventListener("visibilitychange", interrupt);
  }, [s.mute, path]);
  useLayoutEffect(() => {
    if (path === "/lab" || path === "/learn")
      sessionStorage.setItem("learnTab", path);
    const key = "scroll" + path;
    const restore = Number(sessionStorage.getItem(key) ?? 0);

    // UnitPage sets its own localized title and focus for each lesson step.
    if (path.startsWith("/unit/")) return;
    const anchor = window.location.hash.slice(1);
    const observer = new MutationObserver(focusRoute);
    function focusRoute() {
      const heading = document.querySelector<HTMLElement>("main h1");
      const target = document.getElementById(anchor);
      if (!heading) return false;
      document.title = heading.textContent + " · " + productName;
      if (anchor && !target) return false;
      observer.disconnect();
      if (target) target.scrollIntoView();
      else window.scrollTo(0, restore);
      const title = target ?? heading;
      title.tabIndex = -1;
      title.focus({ preventScroll: true });
      return true;
    }
    if (!focusRoute())
      observer.observe(document.querySelector("main") ?? document.body, {
        childList: true,
        subtree: true,
      });
    const listener = () => sessionStorage.setItem(key, String(window.scrollY));
    window.addEventListener("scroll", listener, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", listener);
    };
  }, [path]);
  document.documentElement.className = s.dark ? "dark" : "";
  useEffect(() => {
    document.documentElement.lang = s.language;
    navigator.serviceWorker?.controller?.postMessage({
      type: "study-language",
      language: s.language,
    });
  }, [s.language]);

  useEffect(
    () =>
      connect(start, (updated) => {
        ref.current = updated;
        set(updated);
      }),
    [start],
  );
  async function save(p: Partial<State>, action = "", answer = "") {
    const before = ref.current;
    const next = { ...before, ...p };
    if (p.exercise)
      next.attempts = { ...before.attempts, [p.exercise.id]: p.exercise };

    ref.current = next;
    // Keep typing responsive, but only show a committed session step or language.
    const waitForCommit = Boolean(
      action ||
      p.exercise?.result ||
      p.days ||
      p.session ||
      p.dark !== undefined ||
      p.language ||
      p.explanation,
    );
    if (!waitForCommit) set(next);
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
                    prompt: promptID(
                      next.cards[Number(action.split(" ")[1])].id,
                      next.cards[Number(action.split(" ")[1])].reviews.at(-1)
                        ?.kind,
                    ),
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
      if (waitForCommit) set(ref.current);
      error("");
      return true;
    } catch {
      if (ref.current === next) {
        ref.current = before;
        set(before);
      }
      error("Save failed. Check free space and retry.");
      return false;
    }
  }
  const k = s.step,
    isLab = path === "/lab",
    hint = isLab ? s.labHint : s.shopHint,
    toggleHint = (v: boolean) => save(isLab ? { labHint: v } : { shopHint: v }),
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
      alt={ui("A charger is missing from the shelf")}
      src="/shop.svg"
    />
  );
  const [clock, tick] = useState(Date.now);
  useEffect(() => {
    const refresh = () => tick(Date.now());
    const timer = setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  const pending = useMemo(
    () => queue(s.cards, s.mute, Math.max(Date.now(), clock)),
    [s.cards, s.mute, clock],
  );
  const [savingAction, markSaving] = useState(false);
  const pendingAction = useRef(false);
  async function runAction(fn: () => unknown) {
    if (pendingAction.current) return;
    pendingAction.current = true;
    markSaving(true);
    try {
      await fn();
    } finally {
      pendingAction.current = false;
      markSaving(false);
    }
  }
  const button = (label: string, fn: () => unknown) => (
    <button
      type="button"
      className="go"
      disabled={savingAction}
      onClick={() => runAction(fn)}
    >
      {ui(label)}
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
      return true;
    }
    return false;
  }
  const field = (
    <>
      <textarea
        aria-label={ui("Turkish answer")}
        lang="tr"
        placeholder={ui("Write in Turkish…")}
        value={d}
        onChange={(e) => write(e.target.value)}
      />
      <div className="keys">
        {[..."çğıİöşü"].map((c) => (
          <button
            type="button"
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
  async function check(line: string, ok: () => unknown) {
    const g = grade(d, [
      line,
      ...(line === first ? ["Benim için kontrol eder misiniz?"] : []),
    ]);
    if (g === "match") return ok();
    if (!d.trim()) {
      F("Try an answer or open the hint for a model.");
      return;
    }
    // Learners may navigate away as soon as they see the correction.
    const saved = await save(
      { errors: [line, ...s.errors] },
      "attempt " + line,
      d,
    );
    if (!saved) return;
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
  const roots = ["ev", "okul", "park", "iş"];
  const changeRoot = (x: string) => {
    save({ labRoot: x, labDraft: "", labHint: false });
    F("");
  };
  const meaning = ["home", "school", "park", "work"][roots.indexOf(root)];
  const route = (to: string, label: string) => (
    <Link className="row shortcut" to={to}>
      <span className="well">
        <Icon name={to} />
      </span>
      {ui(label)}
      <ChevronRight className="forward" size={18} aria-hidden />
    </Link>
  );
  let page = (
    <>
      <div className="title">
        <h1>{t("Today")}</h1>
        <Link to="/quick">
          {ui("2 min")}
          <ArrowUpRight size={16} aria-hidden />
        </Link>
      </div>

      <ReminderNotice s={s} save={save} />
      <Daily s={s} save={save} />
      <div className="desk">
        <div className="hero">
          {art}
          <small>{ui("01 / Kadıköy · Electronics")}</small>
          <h2 lang="tr">Hangi modeli arıyorsunuz?</h2>
          <p>{t("Handle a follow-up in a shop.")}</p>
          {button(
            s.tomorrow && date(new Date(), s.zone) >= s.tomorrow
              ? "Ask for batteries"
              : t("Continue · 6 min"),
            async () => {
              if (
                k === 5 &&
                !(await turn(
                  s.tomorrow && date(new Date(), s.zone) >= s.tomorrow ? 4 : 0,
                ))
              )
                return;
              nav("/shop");
            },
          )}
        </div>
        <div className="agenda">
          <div className="title">
            <h2>{ui("Plan settings")}</h2>
            <Link to="/cards">
              {pending.length} {ui("due")}
              <ArrowUpRight size={16} aria-hidden />
            </Link>
          </div>
          <Plan s={s} save={save} />
        </div>
        <Win s={s} save={save} first={first} />
      </div>
      {route("/practice#weak", "Weak areas")}
      <Progress state={s} save={save} />
    </>
  );
  if (shop)
    page = (
      <>
        <header>
          <Link to="/today">× {t("Save & exit")}</Link>
          <button
            type="button"
            aria-label={t("Switch theme")}
            aria-pressed={s.dark}
            onClick={() => save({ dark: !s.dark })}
          >
            {s.dark ? (
              <Sun size={21} aria-hidden />
            ) : (
              <Moon size={21} aria-hidden />
            )}
          </button>
          <progress
            aria-label={ui("Scene progress")}
            max="5"
            value={Math.max(0, k) + 1}
          />
        </header>
        <small>{ui("01 / Kadıköy · Electronics")}</small>
        {k < 1 && art}
        {k === 1 || k === 2 ? (
          <>
            <h1 key={k} className="unfold" lang="tr">
              {k === 1
                ? ui("Hangi modeli arıyorsunuz?")
                : (s.model ? "Tabii, bakayım." : "Bu modeli biliyorum.") +
                  " Şu an elimizde yok."}
            </h1>
            {audio(
              k === 1 ? "Hangi modeli arıyorsunuz?" : "Şu an elimizde yok.",
            )}
            <p>
              {k === 1
                ? ui("Which model are you looking for?")
                : ui("Out of stock. What would you like to do?")}
            </p>
            {(k === 1 ? models : ends).map((x, i) => (
              <button
                type="button"
                className="row"
                key={x}
                disabled={savingAction}
                onClick={() =>
                  runAction(() =>
                    turn(k + 1, k === 1 ? { model: i } : { end: i }, x),
                  )
                }
              >
                {x}
                <br />
                <small>
                  {ui(
                    (k === 1
                      ? ["Point it out", "Offer a photo"]
                      : [
                          "Try another branch",
                          "Ask when it arrives",
                          "Leave politely",
                        ])[i],
                  )}
                </small>
              </button>
            ))}
          </>
        ) : k === 5 ? (
          <>
            <h1>{ui("Phrase saved.")}</h1>
            <p>
              {s.tomorrow
                ? ui("Tomorrow you’ll ask for a different item.")
                : ui("You handled another item.")}
            </p>
            <Setup s={s} save={save} audio={audio} />
            {route("/today", t("Today"))}
            {route("/profile", "Preferences & backup")}
          </>
        ) : (
          <>
            <h1>
              {k === 0
                ? ui("You can’t find the charger. Ask someone to check.")
                : k < 0
                  ? ui("Ask if they have a charger.")
                  : k === 3
                    ? ui("Now ask for headphones.")
                    : ui("Ask for a battery.")}
            </h1>
            {k === 3 && (
              <p>
                {ui("Staff ·")}{" "}
                {["Evet, Moda’da var.", "Yarın gelir.", "İyi günler."][s.end]}
              </p>
            )}
            {k < 1 && audio(target)}{" "}
            <button type="button" onClick={() => toggleHint(!hint)}>
              {t("Hint")}
            </button>
            {k === 0 && (
              <button type="button" onClick={() => turn(-1)}>
                {t("Too hard")}
              </button>
            )}
            {(hint || feedback || mode === "Aloud") && (
              <section>
                <h2 lang="tr">{target}</h2>
                {k === 0 && (
                  <details>
                    <summary>{ui("Meaning & chunks")}</summary>
                    {ui(
                      "I’m not sure if you have it here. Could you check for me?",
                    )}
                    <p lang="ar" dir="rtl">
                      لا أعرف إن كان متوفراً هنا. هل يمكنكم التحقق من أجلي؟
                    </p>
                    {ui(
                      "Burada · here / bilmiyorum · I don’t know / benim için · for me",
                    )}
                    <details>
                      <summary>var mı</summary>
                      {ui("Is it available?")}
                    </details>
                    <details>
                      <summary>misiniz</summary>
                      {ui("Polite question ending")}
                    </details>
                  </details>
                )}
              </section>
            )}
            <div className="dock">
              <div className="segment">
                {["Type", "Build", "Aloud"].map((x) => (
                  <button
                    type="button"
                    key={x}
                    aria-pressed={mode === x}
                    onClick={() => chooseMode(x)}
                  >
                    {t(x)}
                  </button>
                ))}
              </div>
              {mode === "Build" && (
                <div className="tokens" lang="tr">
                  {target
                    .split(" ")
                    .reverse()
                    .map((x) => (
                      <button
                        type="button"
                        key={x}
                        disabled={d.split(" ").includes(x)}
                        onClick={() => {
                          F("");
                          save({ draft: (d + " " + x).trim() });
                        }}
                      >
                        {x}
                      </button>
                    ))}
                  <button
                    type="button"
                    lang="en"
                    disabled={!d}
                    onClick={() =>
                      write(d.trim().split(" ").slice(0, -1).join(" "))
                    }
                  >
                    {ui("↶ Undo word")}
                  </button>
                </div>
              )}
              {mode !== "Aloud" ? (
                field
              ) : (
                <Suspense fallback={<p>{ui("Loading recorder…")}</p>}>
                  <Recorder key={target} />
                </Suspense>
              )}
              <p role="status">{ui(feedback)}</p>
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
        <Suspense fallback={<progress aria-label={ui("Progress")} />}>
          <Deck s={s} pending={pending} audio={audio} save={save}>
            <h2 id="heard">{t("I heard this today")}</h2>
            <small>
              {ui(
                "Personal guesses are unverified. Leave the meaning blank if unsure.",
              )}
            </small>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const form = e.currentTarget,
                  f = new FormData(form);
                if (
                  await save(
                    {
                      cards: [
                        ...s.cards,
                        {
                          id: crypto.randomUUID(),
                          reviews: [],
                          tr: String(f.get("tr")).trim(),
                          en:
                            String(f.get("en")).trim() || "Inbox · unverified",
                          context: String(f.get("context")).trim(),
                          example: String(f.get("example")).trim(),
                          tags: "heard",
                          deck: "Heard today",
                        },
                      ],
                    },
                    "capture",
                  )
                )
                  form.reset();
              }}
            >
              <input
                required
                pattern=".*\S.*"
                name="tr"
                lang="tr"
                maxLength={500}
                placeholder={ui("Turkish phrase")}
                aria-label={ui("Turkish phrase")}
              />
              <input
                name="en"
                aria-label={ui("My guess")}
                placeholder={ui("Situation or guess (optional)")}
                maxLength={500}
              />
              <input
                name="context"
                aria-label={ui("Where I heard it")}
                placeholder={ui("Where I heard it (optional)")}
                maxLength={300}
              />
              <input
                name="example"
                lang="tr"
                aria-label={ui("My model reply")}
                placeholder={ui("My model reply (optional)")}
                maxLength={500}
              />
              <button type="submit">{t("Save card")}</button>
            </form>
            {s.cards.some(
              (c) =>
                !c.deleted &&
                !c.suspended &&
                c.tags?.split(",").includes("heard"),
            ) && (
              <Link className="row" to="/practice#street">
                {ui("Practise my replies")}
                <ArrowUpRight size={16} aria-hidden />
              </Link>
            )}
            <Notes cards={s.cards} save={save} />
          </Deck>
        </Suspense>
      </>
    );
  else if (
    path === "/grammar" ||
    path.startsWith("/grammar/") ||
    path === "/vocabulary" ||
    path === "/listen"
  )
    page = (
      <Suspense fallback={<p role="status">…</p>}>
        <Academy key={path} s={s} save={save} audio={audio} />
      </Suspense>
    );
  else if (path === "/learn")
    page = (
      <>
        <h1>{t("Learn")}</h1>
        {route("/grammar", t("Grammar Academy"))}
        {route("/vocabulary", t("Vocabulary Library"))}
        <Suspense
          fallback={
            <div className="libraryLoading">
              <progress aria-label={ui("Progress")} />
            </div>
          }
        >
          <Library state={s} />
        </Suspense>
        {route("/shop", "Finding items")}
        <h2>{ui("Field notes")}</h2>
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
          <p key={x}>{ui(x)}</p>
        ))}
      </>
    );
  else if (path.startsWith("/unit/"))
    page = (
      <Suspense fallback={<progress aria-label={ui("Progress")} />}>
        <UnitPage
          key={path}
          id={path.slice(6)}
          state={s}
          save={save}
          audio={audio}
        />
      </Suspense>
    );
  else if (path === "/lab")
    page = (
      <>
        <h1>{t("Suffix Lab")}</h1>
        <section className="question">
          <small>{ui("LOCATION / FIRST PERSON")}</small>
          <h2 lang="tr">Neredesin?</h2>
          <span>
            {ui("Tell a friend you’re")}{" "}
            {ui(root === "park" ? "in the park" : "at " + meaning)}.
          </span>
        </section>
        <div className="segment">
          {roots.map((x) => (
            <button
              type="button"
              key={x}
              lang="tr"
              aria-pressed={root === x}
              onClick={() => changeRoot(x)}
            >
              {x}
            </button>
          ))}
        </div>
        <p>
          {ui("Last vowel")} <mark>{lab.v}</mark> {ui("· final letter")}{" "}
          <mark>{lab.last}</mark>
        </p>
        {field}
        {button("Predict", () =>
          check(labLine, async () => {
            if (await save({}, "quick " + labLine, d))
              F("Correct · " + labLine);
          }),
        )}
        <p role="status">{ui(feedback)}</p>
        <button type="button" onClick={() => toggleHint(!hint)}>
          {ui("Unfold")}
        </button>
        {(feedback || hint) && (
          <section>
            <h2>{labLine}</h2>
            {audio(labLine)}
            <div className="morph" dir="ltr" key={root}>
              {lab.parts.map((x, i) => (
                <span key={x} style={{ animationDelay: i * 45 + "ms" }}>
                  <b lang="tr">{x}</b>
                  <small>{ui([meaning, "location", "link", "I"][i])}</small>
                </span>
              ))}
            </div>
            <p>
              {ui(
                ["k", "ş"].includes(lab.last)
                  ? "After {letter} use t here. Compare okulda."
                  : "Keep d after {letter} here. Compare parkta.",
              ).replace("{letter}", lab.last)}{" "}
              {lab.parts[1].endsWith("a")
                ? ui("The last vowel selects a, then ı in the personal ending.")
                : ui(
                    "The last vowel selects e, then i in the personal ending.",
                  )}
            </p>
            <a href="https://www.turkishtextbook.com/at-in-and-on-da-de/">
              {ui("Source · location")}
            </a>
            <button
              type="button"
              className="go"
              onClick={() => changeRoot(roots[(roots.indexOf(root) + 1) % 4])}
            >
              {ui("Try")} {roots[(roots.indexOf(root) + 1) % 4]}
            </button>
          </section>
        )}
      </>
    );
  else if (path === "/practice")
    page = (
      <>
        <h1>{t("Practice")}</h1>
        {route("/listen", t("Listen and write"))}
        {route("/grammar", t("Grammar Academy"))}
        <WeakAreas />
        <Street s={s} save={save} audio={audio} />
        <Suspense fallback={null}>
          <Tutor s={s} />
        </Suspense>
        <Suspense fallback={<progress aria-label={ui("Progress")} />}>
          <Studio
            session={s.studio}
            explanation={s.explanation}
            savePhrase={async (tr, context, translation) => {
              if (s.cards.some((c) => !c.deleted && c.tr === tr))
                return "Already in Cards";
              return (await save(
                {
                  cards: [
                    ...s.cards,
                    {
                      id: crypto.randomUUID(),
                      tr,
                      en: translation?.[0] ?? context,
                      ar: translation?.[1],
                      context,
                      learning: true,
                      deck: "Studio",
                      reviews: [],
                    },
                  ],
                },
                "studio phrase",
                tr,
              ))
                ? "Saved · " + tr
                : "Could not save";
            }}
            audio={audio}
            commit={(studio, answer) =>
              save(
                {
                  studio,
                  ...(studio.stage === 3
                    ? {
                        days: [
                          ...new Set([...s.days, date(new Date(), s.zone)]),
                        ],
                      }
                    : {}),
                },
                "studio " + studio.scene + " " + studio.stage,
                answer,
              )
            }
          />
        </Suspense>{" "}
        {route("/shop", "Shop conversation")}
        {route("/lab", "Predict a suffix")}
        <Suspense fallback={null}>
          <AfterHours s={s} save={save} audio={audio} />
        </Suspense>
        <h2 id="repairs">{ui("Mistake notebook")}</h2>
        {s.errors.length
          ? [...new Set(s.errors)].map((x) => (
              <details key={x}>
                <summary>
                  {ui("Recall ·")} {x.slice(0, 3)}…
                </summary>
                <Suspense fallback={null}>
                  <Repair line={x} audio={audio} save={save} />
                </Suspense>
                {button("Save to cards", () =>
                  save(
                    { cards: add(x, "Repair · " + x.slice(0, 3)) },
                    "repair",
                  ),
                )}
              </details>
            ))
          : ui("No corrections saved yet.")}
      </>
    );
  else if (path === "/privacy")
    page = (
      <>
        <h1>{ui("Privacy & storage")}</h1>
        <h2>{ui("On this device")}</h2>
        <p>
          {ui(
            "Guest progress, cards and drafts live in this browser. Clearing site storage can remove them. Downloaded course files are shared on this device. Export a private JSON copy before clearing data.",
          )}
        </p>
        <h2>{ui("Connected accounts")}</h2>
        <p>
          {ui(
            "When signed in, your cards, study answers, notes and preferences can synchronise with the configured Supabase project. Merge guest history only if you want to upload it. Sign out before sharing this device. Account deletion removes hosted account records. Keep exported copies secure and erase unwanted copies separately.",
          )}
        </p>
        <h2>{ui("Optional services")}</h2>
        <p>
          {ui(
            "Microphone clips stay in the tab. With a configured tutor, sending a message shares that message, level, explanation preference and study goal with the provider. Push reminders use a browser subscription, selected time and time zone. You can disable notifications in your browser settings.",
          )}
        </p>
        {route("/profile", "Back to Profile")}
      </>
    );
  else if (path === "/profile")
    page = (
      <>
        <Progress full title={t("Profile")} state={s} save={save}>
          <div className="panel preferences">
            <h2>
              <Settings2 aria-hidden />
              {ui("Settings")}
            </h2>
            <Setup s={s} save={save} audio={audio} />
            <Reminders s={s} save={save} />
            <button
              className="toggle"
              type="button"
              aria-pressed={s.dark}
              onClick={() => save({ dark: !s.dark })}
            >
              <Moon aria-hidden />
              {ui("Dark theme")}
              <i />
            </button>
            <button
              className="toggle"
              type="button"
              aria-pressed={!s.mute}
              onClick={() => save({ mute: !s.mute })}
            >
              {s.mute ? <VolumeX aria-hidden /> : <Volume2 aria-hidden />}
              {ui("Sound")}
              <i />
            </button>
          </div>
        </Progress>
        <div className="panel">
          <EvidencePanel s={s} />
        </div>
        <div className="panel">
          <h2>
            <ShieldCheck aria-hidden />
            {ui("Account & data")}
          </h2>
          <Suspense fallback={null}>
            <Account state={s} />
          </Suspense>
          {route("/privacy", "Privacy & storage")}
        </div>
        <Suspense fallback={<progress aria-label={ui("Progress")} />}>
          <Recovery initial={initial} state={s} guest={!owner} />
        </Suspense>
        {!s.installHidden &&
          !matchMedia("(display-mode: standalone)").matches && (
            <section>
              <p>
                {ui(
                  "In Safari use Share → Add to Home Screen. Keep a separate backup.",
                )}
              </p>
              <button
                type="button"
                onClick={() => save({ installHidden: true })}
              >
                {ui("Dismiss installation tip")}
              </button>
            </section>
          )}
      </>
    );
  return (
    <Locale.Provider value={s.language}>
      <Learning state={s} clock={clock}>
        <main
          data-route={shop ? "shop" : path.split("/")[1] || "today"}
          lang={s.language}
          dir={s.language === "ar" ? "rtl" : "ltr"}
        >
          {!shop && !path.startsWith("/unit/") && (
            <button
              type="button"
              className="skip"
              onClick={() => {
                document
                  .querySelector<HTMLAnchorElement>("nav a")
                  ?.focus({ preventScroll: true });
              }}
            >
              {t("Skip to tabs")}
            </button>
          )}
          {warn && <p role="alert">{ui(warn)}</p>}
          {!shop && !path.startsWith("/unit/") && (
            <header>
              <strong>
                <img width="32" src="/mark.svg" alt="" /> {productName}
              </strong>
              <LiveStreak />
              <Link aria-label={t("Profile")} to="/profile">
                <Icon name="Profile" />
              </Link>
            </header>
          )}
          <div className="view" key={path}>
            {s.session.started > 0 &&
              !s.session.end &&
              !["/", "/today"].includes(path) && (
                <Link className="sessionReturn" to="/today">
                  {t("Resume session")} · {s.session.index + 1}/
                  {s.session.steps.length}
                </Link>
              )}
            {page}
          </div>
          {!shop && !path.startsWith("/unit/") && (
            <nav id="tabs" tabIndex={-1} aria-label={t("Navigation")}>
              {["Today", "Learn", "Practice", "Cards", "Profile"].map((x) => (
                <Link
                  key={x}
                  aria-current={
                    path === "/" + x.toLowerCase() ||
                    (path === "/" && x === "Today") ||
                    (["lab", "grammar", "vocabulary"].includes(
                      path.split("/")[1],
                    ) &&
                      x === "Learn") ||
                    (path === "/listen" && x === "Practice") ||
                    (path === "/privacy" && x === "Profile")
                      ? "page"
                      : undefined
                  }
                  onClick={() => {
                    F("");
                  }}
                  to={
                    x === "Learn" &&
                    path !== "/lab" &&
                    path !== "/learn" &&
                    sessionStorage.getItem("learnTab") === "/lab"
                      ? "/lab"
                      : "/" + x.toLowerCase()
                  }
                >
                  <Icon name={x} />
                  {t(x)}
                </Link>
              ))}
            </nav>
          )}
        </main>
      </Learning>
    </Locale.Provider>
  );
}
Promise.all([boot(), upgradeDownloads().catch(() => undefined)])
  .then(([start]) =>
    createRoot(document.getElementById("root")!).render(
      <BrowserRouter useTransitions={false}>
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
      (document.body.innerText = translate(
        navigator.language.split("-")[0],
        "Storage unavailable. Enable site storage and reload.",
      )),
  );
