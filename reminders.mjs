export function minutes(text) {
  const [h, m] = text.split(":").map(Number);
  return h * 60 + m;
}
export function allowed(time, start, end) {
  const m = minutes(time),
    s = minutes(start),
    e = minutes(end);
  return s === e || !(s < e ? m >= s && m < e : m >= s || m < e);
}
export function localTime(zone, now = new Date()) {
  const parts = new Intl.DateTimeFormat("sv-SE", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (key) => parts.find((p) => p.type === key)?.value;
  return {
    day: [get("year"), get("month"), get("day")].join("-"),
    time: get("hour") + ":" + get("minute"),
  };
}
export function scheduled(row, now = new Date()) {
  const { day, time } = localTime(row.zone, now);
  if (!row.reminder || !allowed(time, row.quiet_start, row.quiet_end))
    return null;
  if (row.snooze) {
    const diff = +now - Date.parse(row.snooze);
    if (diff < 0) return null;
    if (diff < 900000) return "snooze:" + row.snooze;
  }
  const age = minutes(time) - minutes(row.reminder);
  return age >= 0 && age < 15 ? day : null;
}
