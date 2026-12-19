import { Bell } from "lucide-react";
import { useUi } from "./Locale";
import { useEffect, useState } from "react";
import type { State } from "./main";
import { cloud, owner } from "./storage";
import { allowed, localTime } from "./reminders.mjs";
type Props = { s: State; save: (p: Partial<State>) => Promise<boolean> };
const key = import.meta.env.VITE_VAPID_PUBLIC_KEY;
const eligible = () =>
  Boolean(
    owner &&
    key &&
    matchMedia("(display-mode: standalone)").matches &&
    navigator.serviceWorker &&
    window.PushManager &&
    window.Notification,
  );
async function link(s: State, permission: boolean, remove = false) {
  if (!cloud || !owner || !navigator.serviceWorker) return false;
  const device = localStorage.getItem("device");
  if (!device) return false;
  if (
    permission &&
    Notification.permission !== "granted" &&
    (await Notification.requestPermission()) !== "granted"
  )
    throw Error();
  const registration = await navigator.serviceWorker.ready;
  registration.active?.postMessage({
    type: "study-language",
    language: s.language,
  });
  const push = registration.pushManager;
  let sub = await push.getSubscription();
  if (remove) {
    await sub?.unsubscribe();
    const { error } = await cloud
      .from("study_devices")
      .delete()
      .match({ owner, device });
    if (error) throw error;
    return true;
  }
  if (sub && permission) {
    const current = sub.options.applicationServerKey;
    const encoded = current
      ? btoa(String.fromCharCode(...new Uint8Array(current)))
          .replaceAll("+", "-")
          .replaceAll("/", "_")
          .replace(/=+$/, "")
      : "";
    if (encoded !== key) {
      await sub.unsubscribe();
      sub = null;
    }
  }
  if (!sub && permission)
    sub = await push.subscribe({
      userVisibleOnly: true,
      applicationServerKey: key,
    });
  if (!sub) return false;
  const { error } = await cloud.from("study_devices").upsert({
    owner,
    device,
    subscription: sub.toJSON(),
    zone: s.zone,
    reminder: s.reminder,
    quiet_start: s.quietStart,
    quiet_end: s.quietEnd,
    snooze: s.snooze ? new Date(s.snooze).toISOString() : null,
  });
  if (error) throw error;
  return true;
}
export function Reminders({ s, save }: Props) {
  const ui = useUi();

  const [msg, M] = useState(""),
    [time, T] = useState(s.reminder || "18:00"),
    [from, F] = useState(s.quietStart),
    [to, Z] = useState(s.quietEnd);
  const available = eligible();
  useEffect(() => {
    if (!available || !localStorage.getItem("push-" + owner)) return;
    const refresh = () => {
      link(s, false, !s.reminder)
        .then((ok) => {
          if (!ok) M("Re-enable notifications on this device.");
        })
        .catch(() => M("Could not refresh push. Reconnect to retry."));
    };
    refresh();
    window.addEventListener("online", refresh);
    return () => window.removeEventListener("online", refresh);
  }, [available, s]);
  async function store(p: Partial<State>) {
    if (!(await save(p))) return;
    if (localStorage.getItem("push-" + owner) && available) {
      try {
        await link({ ...s, ...p }, false);
      } catch {
        M(
          "Saved here. Reconnect and enable notifications again to update this device.",
        );
        return;
      }
    }
    M("Reminder updated.");
  }
  return (
    <details>
      <summary>
        <Bell aria-hidden size={20} />
        {ui("Practice reminders")}
      </summary>
      <label>
        {ui("Local time")}
        <input type="time" value={time} onChange={(e) => T(e.target.value)} />
      </label>
      <label>
        {ui("Quiet from")}
        <input type="time" value={from} onChange={(e) => F(e.target.value)} />
      </label>
      <label>
        {ui("Quiet until")}
        <input type="time" value={to} onChange={(e) => Z(e.target.value)} />
      </label>
      <button
        type="button"
        onClick={() => {
          if (!time || !from || !to || !allowed(time, from, to)) {
            M("Choose a reminder outside quiet hours.");
            return;
          }
          store({ reminder: time, quietStart: from, quietEnd: to, snooze: 0 });
        }}
      >
        {ui("Save in-app reminder")}
      </button>
      {!available && (
        <p>
          {ui(
            "In-app reminders appear when you visit Today. Push needs a configured account and a supported Home Screen installation.",
          )}
        </p>
      )}
      {available && s.reminder && (
        <button
          type="button"
          onClick={async () => {
            try {
              if (await link(s, true)) {
                localStorage.setItem("push-" + owner, "yes");
                M("Notifications enabled.");
              }
            } catch {
              M(
                "Notifications unavailable. Your in-app reminder is still active.",
              );
            }
          }}
        >
          {ui("Enable device notifications")}
        </button>
      )}
      {s.reminder && (
        <>
          <button
            type="button"
            onClick={() => store({ snooze: Date.now() + 3600000 })}
          >
            {ui("Snooze one hour")}
          </button>
          <button
            type="button"
            onClick={async () => {
              await save({ reminder: "", snooze: 0 });
              try {
                if (available) await link(s, false, true);
                localStorage.removeItem("push-" + owner);
                M("Reminders off.");
              } catch {
                M("Local reminder off. Reconnect to finish removing push.");
              }
            }}
          >
            {ui("Unsubscribe")}
          </button>
        </>
      )}
      <p role="status">{ui(msg)}</p>
    </details>
  );
}
export function ReminderNotice({ s, save }: Props) {
  const ui = useUi();

  const { time } = localTime(s.zone);
  if (
    !s.reminder ||
    time < s.reminder ||
    !allowed(time, s.quietStart, s.quietEnd) ||
    Date.now() < s.snooze
  )
    return null;
  return (
    <section>
      {ui("Ready for a short practice?")}
      <button
        type="button"
        onClick={async () => {
          const snooze = Date.now() + 3600000;
          await save({ snooze });
          if (eligible() && localStorage.getItem("push-" + owner))
            await link({ ...s, snooze }, false).catch(() => false);
        }}
      >
        {ui("Snooze one hour")}
      </button>
    </section>
  );
}
