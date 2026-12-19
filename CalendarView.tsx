import { useUi } from "./Locale";
import { useState, useEffect } from "react";
import { db, type EventRow } from "./storage";
import { Replay } from "./Replay";
import { calendar, performanceFor, streak, zoneValid } from "./progress";
import { date } from "./logic";
import type { State } from "./main";
export function Progress({
  state,
  save,
  full = false,
}: {
  state: State;
  save: (
    p: Partial<State>,
    action?: string,
    answer?: string,
  ) => Promise<boolean>;
  full?: boolean;
}) {
  const ui = useUi();

  const [events, set] = useState<EventRow[]>([]),
    [zone, Z] = useState(state.zone),
    [bad, E] = useState(false);
  // biome-ignore lint/correctness/useExhaustiveDependencies: refresh event evidence on a new persisted state
  useEffect(() => {
    let ready = true;
    db.table("events")
      .toArray()
      .then((rows) => {
        if (ready) set(rows);
      });
    return () => {
      ready = false;
    };
  }, [state]);
  const [now, tick] = useState(() => new Date());
  useEffect(() => {
    const refresh = () => tick(new Date());
    const timer = setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, []);
  useEffect(() => {
    if (full && location.hash === "#replay" && events.length)
      document.getElementById("replay")?.scrollIntoView();
  }, [full, events.length]);
  const today = date(now, state.zone),
    days = calendar(state.days, events),
    s = streak(days, today),
    r = performanceFor(events, today);
  return (
    <>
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
        · {s.active}/7{" "}
        {state.language === "ar"
          ? "أيام"
          : state.language === "tr"
            ? "gün"
            : ui("days")}
      </small>
      {!full && (
        <Replay
          state={state}
          save={save}
          today={today}
          events={events}
          full={full}
        />
      )}
      {full && (
        <>
          <h2>{ui("Progress")}</h2>
          <p>
            {ui("Longest streak ·")} {s.longest} {ui("days. Next milestone ·")}{" "}
            {s.next}.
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
          <h2>{ui("Weekly replay")}</h2>
          <Replay
            state={state}
            save={save}
            today={today}
            events={events}
            full={full}
          />
          <p>
            {ui(
              r.total
                ? r.correct +
                    " / " +
                    r.total +
                    " independent first attempts matched this week."
                : "Not enough evidence yet. Try a recall task without hints.",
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
        <div className="week">
          {s.week.map((day) => (
            <div key={day} aria-current={today === day ? "date" : undefined}>
              <small>
                {new Date(day + "T12:00Z").toLocaleDateString(state.language, {
                  weekday: "short",
                  timeZone: "UTC",
                })}
              </small>
              <b data-done={days.includes(day)}>
                {days.includes(day) ? "✓" : Number(day.slice(-2))}
              </b>
            </div>
          ))}
        </div>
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
