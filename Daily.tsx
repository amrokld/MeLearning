import { useUi } from "./Locale";
import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { db, type EventRow } from "./storage";
import type { State } from "./main";
import { blank, plan, interpret, retained } from "./study";
import { available, catalog } from "./packLoader";
import { pairs, shift } from "./progress";
import { date } from "./logic";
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
  const [rows, set] = useState<EventRow[]>([]);
  useEffect(() => {
    let alive = true;
    db.table("events")
      .toArray()
      .then((x) => {
        if (alive) set(x);
      });
    return () => {
      alive = false;
    };
  }, []);
  return rows;
}
export function Daily({ s, save }: Pick<Props, "s" | "save">) {
  const ui = useUi();

  const events = useEvidence(),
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
  const session = s.session,
    today = date(new Date(), s.zone);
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
  const weak = attempts.find(
    (a, i) =>
      /^(?:[a-z]+-\d+|book[a-z]+)$/.test(a.id) &&
      !a.correct &&
      attempts.findIndex((b) => a.id === b.id) === i,
  );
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
  const steps = plan(s.minutes, {
    due: queue(s.cards, s.mute).length,
    seconds,
    unit,
    resume,
    weak: overdue?.id.split("-")[0] ?? weak?.id.replace("-", "/") ?? "",
    repair: !!s.errors.length,
    delayed: !!pairs(events, today).due.length,
    recovery,
    mute: s.mute || (offline && !units.includes(s.listening.split(".")[0])),
    goal: s.goal,
  });
  const current = session.steps[session.index];
  async function start() {
    if (
      await save({
        session: { ...blank, steps, started: Date.now(), budget: s.minutes },
      })
    )
      nav(steps[0].url);
  }
  if (!current || session.end) {
    const recent = events.filter(
      (e) => e.time >= session.started && e.time <= session.end,
    );
    const forms = recent.map(interpret).filter((a) => a !== null);
    return (
      <section className="daily">
        {offline && <small>{ui("Offline")}</small>}
        {session.end > 0 && (
          <>
            <h2>{ui("Session summary")}</h2>
            <p>
              {forms.filter((a) => a.independent && a.correct).length}{" "}
              {ui("independent study matches ·")}{" "}
              {forms.filter((a) => !a.correct).length} {ui("to revisit ·")}{" "}
              {recent.filter((e) => e.action.startsWith("review ")).length}{" "}
              {ui("review attempts ·")} {session.skips} {ui("skipped")}
            </p>
            <p>
              {[...new Set(forms.map((a) => a.id.split("-")[0]))].join(" · ")}
            </p>
          </>
        )}
        <h2>
          {recovery ? ui("Ease back in") : t("Study plan")} ·{" "}
          <bdi>
            {steps.reduce((a, b) => a + b.minutes, 0)}{" "}
            {s.language === "ar"
              ? "دقيقة"
              : s.language === "tr"
                ? "dk"
                : ui("min")}
          </bdi>
        </h2>
        <p>
          {steps
            .map((x) => t(x.title))
            .join(s.language === "ar" ? " ← " : " → ")}
        </p>
        <button type="button" className="go" onClick={start}>
          {t(session.end ? "Continue learning" : "Start today’s session")}
        </button>
      </section>
    );
  }
  const unavailable =
    (offline &&
      current.url.startsWith("/unit/") &&
      !units.includes(current.url.slice(6))) ||
    ((s.mute || (offline && !units.includes(s.listening.split(".")[0]))) &&
      current.url === "/listen");
  function advance(skip: boolean) {
    const index = session.index + 1;
    return save({
      session: {
        ...session,
        index,
        skips: session.skips + Number(skip),
        end: index === session.steps.length ? Date.now() : 0,
      },
    });
  }
  return (
    <section className="daily">
      <small>
        {session.index + 1} / {session.steps.length} · {current.minutes}{" "}
        {ui("min")}
      </small>
      <h2>{t(current.title)}</h2>
      {unavailable ? (
        <button
          type="button"
          onClick={() =>
            save({
              session: {
                ...session,
                steps: session.steps.map((x, i) =>
                  i === session.index
                    ? { ...x, title: "Grammar practice", url: "/grammar/place" }
                    : x,
                ),
              },
            })
          }
        >
          {ui("Replace unavailable activity")}
        </button>
      ) : (
        <Link className="go" to={current.url}>
          {t("Resume session")}
        </Link>
      )}
      <button type="button" onClick={() => advance(false)}>
        {t("Next activity")}
      </button>
      <button type="button" onClick={() => advance(true)}>
        {t("Skip")}
      </button>
      <button
        type="button"
        onClick={() => save({ session: { ...session, end: Date.now() } })}
      >
        {t("Finish early")}
      </button>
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
