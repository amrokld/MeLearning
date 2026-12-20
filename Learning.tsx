import { liveQuery } from "dexie";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Link } from "react-router-dom";
import { Flame } from "lucide-react";
import { db, type EventRow } from "./storage";
import { calendar, streak, validDay } from "./progress";
import { date } from "./logic";
import { useUi } from "./Locale";
import type { State } from "./main";

function useHistory(state: State, clock: number) {
  const [rows, set] = useState<EventRow[] | null>(null),
    [failed, fail] = useState(false),
    [retry, reload] = useState(0);
  const now = new Date(clock);
  useEffect(() => {
    if (retry) fail(false);
    const sub = liveQuery(() =>
      db.table<EventRow>("events").toArray(),
    ).subscribe({ next: set, error: () => fail(true) });
    return () => sub.unsubscribe();
  }, [retry]);
  const today = date(now, state.zone);
  return useMemo(() => {
    const events = rows ?? [],
      days = calendar(state.days, events).filter(
        (d) => validDay(d) && d <= today,
      );
    return {
      events,
      today,
      days,
      s: streak(days, today),
      ready: rows !== null,
      failed,
      retry: () => reload((n) => n + 1),
    };
  }, [today, state.days, rows, failed]);
}
const Context = createContext<ReturnType<typeof useHistory> | null>(null);
export const useLearning = () => useContext(Context)!;
export function Learning({
  state,
  clock,
  children,
}: {
  state: State;
  clock: number;
  children: ReactNode;
}) {
  const value = useHistory(state, clock),
    ui = useUi();
  return (
    <Context.Provider value={value}>
      {value.failed && (
        <button type="button" onClick={value.retry}>
          {ui("Retry loading history")}
        </button>
      )}
      {children}
    </Context.Provider>
  );
}
export function LiveStreak() {
  const { today, days, s, ready, events } = useLearning(),
    ui = useUi();
  const prior = useRef<{ today: string; count: number; length: number } | null>(
    null,
  );
  const [pulse, set] = useState(false);
  useEffect(() => {
    if (!ready) return;
    const old = prior.current;
    prior.current = { today, count: s.current, length: events.length };
    if (
      old &&
      old.today === today &&
      s.current > old.count &&
      days.includes(today) &&
      events.length >= old.length
    ) {
      set(true);
      const timer = setTimeout(() => set(false), 280);
      return () => {
        clearTimeout(timer);
        set(false);
      };
    }
  }, [ready, today, s.current, events.length, days]);
  return (
    <Link
      className="streakLink"
      to="/profile#progress"
      aria-label={ui("Day streak") + " · " + (ready ? s.current : "…")}
    >
      <span data-hot={ready && s.current > 0} data-pulse={pulse}>
        <Flame aria-hidden size={18} />
        {ready ? s.current : "…"}
      </span>
      <span className="announce" aria-live="polite">
        {pulse ? ui("Day streak") + " " + s.current : ""}
      </span>
    </Link>
  );
}
