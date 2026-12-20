import {
  Flame,
  Target,
  Check,
  Timer,
  CalendarDays,
  ChartNoAxesColumn,
  History,
} from "lucide-react";
import { useUi } from "./Locale";
import { useState, useEffect } from "react";
import { useLearning } from "./Learning";
import { Suspense, lazy } from "react";
import { pairs } from "./progress";
const Replay = lazy(() =>
  import("./Replay").then((m) => ({ default: m.Replay })),
);
import { performanceFor, zoneValid } from "./progress";
import { useLocation } from "react-router-dom";
import type { State } from "./main";
export function Progress({
  state,
  save,
  full = false,
  children,
  title,
}: {
  state: State;
  save: (
    p: Partial<State>,
    action?: string,
    answer?: string,
  ) => Promise<boolean>;
  full?: boolean;
  children?: React.ReactNode;
  title?: string;
}) {
  const ui = useUi();

  const { events, today, days, s, ready } = useLearning(),
    { hash, key } = useLocation();
  const [zone, Z] = useState(state.zone),
    [bad, E] = useState(false);
  useEffect(() => {
    if (full && ready && key && (hash === "#replay" || hash === "#progress")) {
      const frame = requestAnimationFrame(() =>
        document.getElementById(hash.slice(1))?.scrollIntoView(),
      );
      return () => cancelAnimationFrame(frame);
    }
  }, [full, ready, key, hash]);
  const r = performanceFor(events, today);
  const week = (
    <div className="week">
      {s.week.map((day) => (
        <div key={day} aria-current={today === day ? "date" : undefined}>
          <small>
            {new Date(day + "T12:00Z").toLocaleDateString(state.language, {
              weekday: state.language === "ar" ? "narrow" : "short",
              timeZone: "UTC",
            })}
          </small>
          <b data-done={days.includes(day)}>
            {days.includes(day) ? (
              <Check aria-label={ui("Studied")} role="img" size={17} />
            ) : (
              Number(day.slice(-2))
            )}
          </b>
        </div>
      ))}
    </div>
  );
  return (
    <>
      {full ? (
        <>
          <div className="panorama">
            <h1>{title}</h1>
            <span>
              <Target aria-hidden size={16} /> {ui(state.goal)}
            </span>
          </div>
          <div className="totals">
            <div>
              <Flame aria-hidden />
              <strong>{s.current}</strong>
              {ui("Day streak")}
            </div>
            <div>
              <CalendarDays aria-hidden />
              <strong>{days.length}</strong>
              {ui("Study days")}
            </div>
            <div>
              <Timer aria-hidden />
              <strong>
                {state.minutes} {ui("min")}
              </strong>
              {ui("Daily goal")}
            </div>
          </div>
          {children}
        </>
      ) : (
        <small className="stats">
          {new Date(today + "T12:00Z").toLocaleDateString(
            state.language === "en" ? "en-GB" : state.language,
            {
              weekday: "short",
              day: "numeric",
              month: "short",
              timeZone: "UTC",
            },
          )}{" "}
          · {s.current}{" "}
          {state.language === "ar"
            ? s.current === 1
              ? "يوم من التعلّم المتواصل"
              : s.current >= 3 && s.current <= 10
                ? "أيام متتالية"
                : "يومًا من التعلّم المتواصل"
            : state.language === "tr"
              ? "günlük seri"
              : "day streak"}{" "}
          · <bdi dir="ltr">{s.active}/7</bdi>{" "}
          {state.language === "ar"
            ? "أيام"
            : state.language === "tr"
              ? "gün"
              : ui("days")}
        </small>
      )}
      {!full &&
        new Date(today + "T12:00Z").getUTCDay() === state.replayDay &&
        pairs(events, today).due.length > 0 && (
          <Suspense fallback={null}>
            <Replay
              state={state}
              save={save}
              today={today}
              events={events}
              full={full}
            />
          </Suspense>
        )}
      {full && (
        <>
          <div id="progress" className="panel" tabIndex={-1}>
            <h2>
              <ChartNoAxesColumn aria-hidden />
              <span>{ui("Progress")}</span>
              <small>
                {s.current} {ui("Day streak")} · {s.active}/7 {ui("days")}
              </small>
            </h2>
            {week}
            <p>
              {ui("Longest streak ·")} {s.longest}{" "}
              {ui("days. Next milestone ·")} {s.next}.
            </p>
            <p>
              {ui(
                "Finish a lesson, complete a scene or attempt three different recall prompts in one day. Mistakes count. Reveals alone don’t.",
              )}
            </p>
            <label>
              {ui("Study time zone")}
              <input
                list="zones"
                value={zone}
                onChange={(e) => Z(e.target.value)}
              />
            </label>
            <datalist id="zones">
              {[
                "Europe/Istanbul",
                "Asia/Dubai",
                "Asia/Beirut",
                "Africa/Cairo",
                "Europe/London",
                "America/New_York",
              ].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </datalist>
            <button
              type="button"
              onClick={() => {
                E(!zoneValid(zone));
                if (zoneValid(zone)) save({ zone });
              }}
            >
              {ui("Apply to future activity")}
            </button>
            {bad && <p role="alert">{ui("Enter a valid IANA time zone.")}</p>}
          </div>
          <div className="panel">
            <h2>
              <History aria-hidden />
              {ui("Weekly replay")}
            </h2>
            <div id="replay">
              <Suspense fallback={<progress aria-label={ui("Progress")} />}>
                <Replay
                  state={state}
                  save={save}
                  today={today}
                  events={events}
                  full={full}
                />
              </Suspense>
            </div>
            <p>
              {r.total ? (
                <>
                  {r.correct} / {r.total}{" "}
                  {ui("independent first attempts matched this week.")}
                </>
              ) : (
                ui("Not enough evidence yet. Try a recall task without hints.")
              )}
            </p>
            {r.missed.length > 0 && (
              <p>
                {ui("Review")} {r.missed.join(", ")}.
              </p>
            )}
            <p>
              {ui(
                "Next challenge · Ask for an unfamiliar item and listen for the reply before checking a translation.",
              )}
            </p>
            <details>
              <summary>
                {ui("Study calendar ·")} {days.length} {ui("days")}
              </summary>
              {days
                .slice()
                .reverse()
                .map((x) => (
                  <p key={x}>{x}</p>
                ))}
            </details>
          </div>
        </>
      )}
      <details>
        <summary>
          {state.language === "ar"
            ? "آخر سبعة أيام"
            : state.language === "tr"
              ? "Son yedi gün"
              : "Last seven days"}
        </summary>
        {!full && week}
        {full &&
          s.week.map((x) => (
            <p key={x}>
              {x} · {days.includes(x) ? ui("Studied") : ui("Rest")}
            </p>
          ))}
      </details>
    </>
  );
}
