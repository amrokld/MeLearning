import { useUi } from "./Locale";
import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useLearning } from "./Learning";
import {
  Layers,
  BookOpen,
  MessagesSquare,
  Headphones,
  GraduationCap,
  PenLine,
  Check,
  Timer,
  SkipForward,
} from "lucide-react";
import type { State } from "./main";
import {
  blank,
  plan,
  interpret,
  retained,
  result,
  belongs,
  revisit,
  weakAreas,
  type Step,
} from "./study";
import { available, catalog } from "./packLoader";
import { pairs, shift } from "./progress";

import { queue, history } from "./reviews";
import { label } from "./Setup";
export type Props = {
  s: State;
  save: (
    p: Partial<State>,
    action?: string,
    answer?: string,
  ) => Promise<boolean>;
  audio: (text: string) => ReactNode;
};
export function useEvidence() {
  return useLearning().events;
}
export function Daily({ s, save }: Pick<Props, "s" | "save">) {
  const ui = useUi();

  const { events, today, ready } = useLearning(),
    t = (text: string) => label(s.language, text),
    nav = useNavigate();
  const [offline, O] = useState(!navigator.onLine),
    [units, U] = useState<string[]>([]);
  useEffect(() => {
    const change = () => O(!navigator.onLine);
    window.addEventListener("online", change);
    window.addEventListener("offline", change);
    return () => {
      window.removeEventListener("online", change);
      window.removeEventListener("offline", change);
    };
  }, []);
  useEffect(() => {
    if (offline)
      void Promise.all(
        catalog.map(async (u) => ((await available(u)) ? u.id : "")),
      )
        .then(U)
        .catch(() => U([]));
  }, [offline]);
  const session = s.session;
  const options = catalog.filter((u) => !offline || units.includes(u.id));
  const resume =
    !!s.course.step &&
    s.course.step <= 7 &&
    options.some((u) => u.id === s.course.unit);
  const placement = options.findIndex((u) => u.id === s.placement);
  const remaining = options
    .slice(Math.max(0, placement))
    .filter((u) =>
      u.topics.some((_, i) => !s.completed.includes(u.id + "." + (i + 1))),
    );
  const unit = resume
    ? s.course.unit
    : ((remaining.find((u) => u.id === s.placement) ?? remaining[0])?.id ?? "");
  const attempts = events
    .map(interpret)
    .filter((x) => x !== null)
    .sort((a, b) => b.time - a.time);
  const weak = weakAreas(events, today)
    .map((x) => revisit(x.last.id))
    .find(Boolean);
  const overdue = attempts.find(
    (a) =>
      a.id.endsWith("-apply") &&
      a.independent &&
      a.day <= shift(today, -7) &&
      !attempts.some(
        (b) =>
          b.id === a.id.replace("-apply", "-later") && b.day >= shift(a.day, 7),
      ),
  );
  const last = events
    .filter(
      (e) => e.answer && !/^(bookmark|note) /.test(e.action) && e.day <= today,
    )
    .map((e) => e.day)
    .sort()
    .at(-1);
  const recovery = !!last && last < shift(today, -3);
  const times = s.cards
    .flatMap((c) => history(c.reviews))
    .filter((x) => x.elapsed && x.elapsed < 120000)
    .sort((a, b) => b.time - a.time)
    .slice(0, 20);
  const seconds = times.length
    ? Math.max(
        8,
        times.reduce((v, x) => v + (x.elapsed ?? 0), 0) / 1000 / times.length,
      )
    : 20;
  const due = queue(s.cards, s.mute).length;
  const steps = plan(s.minutes, {
    due,
    seconds,
    unit,
    resume,
    weak: overdue?.id.split("-")[0] ?? weak ?? "",
    repair: !!s.errors.length,
    delayed: !!pairs(events, today).due.length,
    recovery,
    mute: s.mute || (offline && !units.includes(s.listening.split(".")[0])),
    goal: s.goal,
  });
  const current = session.steps[session.index];

  const [busy, setBusy] = useState(false);
  const active = !!current && !session.end;
  const items = active ? session.steps : steps;
  const unavailable = (step: Step) =>
    (offline &&
      step.url.startsWith("/unit/") &&
      !units.includes(step.url.slice(6))) ||
    (step.url === "/listen" &&
      (s.mute || (offline && !units.includes(s.listening.split(".")[0]))));
  const remainingMinutes = items
    .slice(active ? session.index : 0)
    .reduce((n, x) => n + x.minutes, 0);
  const recent = events.filter(
    (e) => e.time >= session.started && e.time <= (session.end || Date.now()),
  );
  const outcomes = recent.map(result).filter((x) => x !== null);
  const attempted =
    active &&
    recent.some(
      (e) =>
        e.time >= (current.since ?? session.started) && belongs(current.url, e),
    );
  async function commit(next: typeof session, url?: string) {
    if (busy) return;
    setBusy(true);
    try {
      if ((await save({ session: next })) && url) nav(url);
    } finally {
      setBusy(false);
    }
  }
  function start() {
    if (!ready || !steps.length || unavailable(steps[0])) return;
    void commit(
      { ...blank, steps, started: Date.now(), budget: s.minutes },
      steps[0].url,
    );
  }
  function advance(mode: "skip" | "next" | "end" | "replace") {
    const index = session.index + Number(mode === "skip" || mode === "next"),
      now = Date.now();
    const updated = session.steps.map((x, i): Step => {
      if (i === session.index) {
        if (mode === "replace")
          return {
            ...x,
            title: "Grammar practice",
            url: "/grammar/place",
            since: now,
          };
        return {
          ...x,
          outcome:
            mode === "skip" ? "Skipped" : attempted ? "Practised" : "Advanced",
        };
      }
      return i === index ? { ...x, since: now } : x;
    });
    void commit({
      ...session,
      steps: updated,
      index,
      skips: session.skips + Number(mode === "skip"),
      end: index >= updated.length || mode === "end" ? now : 0,
    });
  }
  return (
    <section className="daily" aria-busy={busy}>
      {session.end > 0 && (
        <div className="recap">
          <h2>{ui("Session summary")}</h2>
          <p>
            {outcomes.filter((x) => x.independent && x.correct).length}{" "}
            {ui("independent study matches ·")}{" "}
            {outcomes.filter((x) => !x.independent).length}{" "}
            {ui("guided attempts")} ·{" "}
            {outcomes.filter((x) => !x.correct).length} {ui("to revisit ·")}{" "}
            {recent.filter((e) => e.action.startsWith("review ")).length}{" "}
            {ui("review attempts ·")} {session.skips} {ui("skipped")}
          </p>
          {session.steps.map(
            (item) =>
              item.outcome && (
                <div key={item.url + item.since}>
                  {t(item.title)} ·{" "}
                  {ui(
                    item.outcome === "Advanced"
                      ? "Moved on without an attempt"
                      : item.outcome,
                  )}
                </div>
              ),
          )}
        </div>
      )}
      <div className="sessionHead">
        <h2>
          {active
            ? t(current.title)
            : session.end
              ? ui("Up next")
              : recovery
                ? ui("Ease back in")
                : t("Study plan")}
        </h2>
        <span>
          <Timer size={16} aria-hidden />≈{remainingMinutes} {ui("min")}
        </span>
      </div>
      <small>
        {active ? (
          <>
            <bdi dir="ltr">
              {session.index + 1} / {items.length}
            </bdi>{" "}
            · {ui("Time remaining")}
          </>
        ) : (
          items.length + " " + ui("activities")
        )}
        {!active && !due && " · " + ui("No reviews due")}
        {offline && " · " + ui("Offline")}
      </small>
      {active && (
        <progress
          max={items.length}
          value={session.index}
          aria-label={ui("Progress")}
        />
      )}
      <ol>
        {items.map((x, i) => {
          const currentRow = i === (active ? session.index : 0);
          const Glyph =
            x.outcome === "Skipped"
              ? SkipForward
              : x.outcome === "Practised"
                ? Check
                : x.url === "/cards"
                  ? Layers
                  : x.url === "/listen"
                    ? Headphones
                    : x.url.startsWith("/grammar")
                      ? GraduationCap
                      : x.url.startsWith("/unit")
                        ? BookOpen
                        : x.url === "/practice" || x.url === "/shop"
                          ? MessagesSquare
                          : PenLine;
          return (
            <li
              key={x.url + x.since}
              aria-current={currentRow ? "step" : undefined}
            >
              <span className="well">
                <Glyph size={19} aria-hidden />
              </span>
              <div>
                {t(x.title)}
                {(x.outcome ||
                  (active && i < session.index) ||
                  (currentRow && attempted)) && (
                  <div className="result">
                    {ui(
                      x.outcome === "Advanced"
                        ? "Moved on without an attempt"
                        : (x.outcome ??
                            (currentRow
                              ? "Practised"
                              : "Moved on without an attempt")),
                    )}
                  </div>
                )}
              </div>
              <span>
                {x.minutes} {ui("min")}
              </span>
            </li>
          );
        })}
      </ol>
      {!items.length ? (
        <Link to="/quick">{ui("2 min")}</Link>
      ) : active ? (
        <>
          {unavailable(current) ? (
            <button
              type="button"
              disabled={busy}
              className="go"
              onClick={() => advance("replace")}
            >
              {ui("Replace unavailable activity")}
            </button>
          ) : (
            <Link className="go" to={current.url}>
              {t("Resume session")}
            </Link>
          )}
          <div className="controls">
            {(["next", "skip", "end"] as const).map((mode, i) => (
              <button
                key={mode}
                type="button"
                disabled={busy}
                onClick={() => advance(mode)}
              >
                {t(["Next activity", "Skip", "Finish early"][i])}
              </button>
            ))}
          </div>
        </>
      ) : (
        <button
          className="go"
          type="button"
          disabled={busy || !ready}
          onClick={start}
        >
          {t(session.end ? "Continue learning" : "Start today’s session")}
        </button>
      )}
      <details>
        <summary>{ui("Why this activity?")}</summary>
        {ui(
          (active ? current : items[0])?.url === "/cards"
            ? "These cards are due for review."
            : (active ? current : items[0])?.url.startsWith("/grammar/") &&
                (active ? current : items[0]).title !== "Grammar practice"
              ? "A previous attempt needs another look."
              : (active ? current : items[0])?.title === "Resume lesson"
                ? "Continue from your saved step."
                : "This fits your study time and available lessons.",
        )}
      </details>
    </section>
  );
}
export function EvidencePanel({ s }: Pick<Props, "s">) {
  const ui = useUi();

  const events = useEvidence(),
    forms = events.map(interpret).filter((a) => a !== null);
  const cards = s.cards.filter((c) => !c.deleted);
  const independent = forms.filter((x) => x.independent);
  return (
    <section>
      <h2>{ui("Learning evidence")}</h2>
      <p>
        {s.completed.length} {ui("lessons practised ·")}{" "}
        {cards.filter((c) => retained(c.reviews, s.zone)).length}{" "}
        {ui("cards recalled on multiple dates")}
      </p>
      <p>
        {independent.filter((x) => x.correct).length} / {independent.length}{" "}
        {ui("independent matches in grammar, vocabulary and listening.")}
      </p>
      <p>
        {queue(cards, s.mute).length} {ui("prompts due ·")}{" "}
        {queue(cards, s.mute, Date.now() + 86400000).length -
          queue(cards, s.mute).length}{" "}
        {ui("more within 24 hours")}
      </p>
      <details>
        <summary>{ui("How this is counted")}</summary>
        {ui(
          "Retention requires Good or Easy production ratings on two different study dates and a successful latest rating. Guided attempts and voluntary folder reviews do not count. These are study records, not CEFR certification.",
        )}
      </details>
    </section>
  );
}
