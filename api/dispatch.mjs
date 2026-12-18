import { admin } from "../server/common.mjs";
import { scheduled } from "../reminders.mjs";
import * as webpush from "web-push";
export function safeEndpoint(text) {
  try {
    const u = new URL(text);
    return (
      u.protocol === "https:" &&
      !u.username &&
      !u.password &&
      !u.port &&
      [
        "web.push.apple.com",
        "fcm.googleapis.com",
        "updates.push.services.mozilla.com",
      ].includes(u.hostname)
    );
  } catch {
    return false;
  }
}
export default function handler(req, res) {
  return dispatch(req, res, webpush.sendNotification);
}
export async function dispatch(req, res, send) {
  res.setHeader("Cache-Control", "no-store");
  const {
    CRON_SECRET,
    VAPID_CONTACT,
    VAPID_PRIVATE_KEY,
    VITE_VAPID_PUBLIC_KEY,
  } = process.env;
  if (
    req.method !== "GET" ||
    !CRON_SECRET ||
    req.headers.authorization !== "Bearer " + CRON_SECRET
  )
    return res.status(401).end();
  const db = admin();
  if (!db || !VAPID_CONTACT || !VAPID_PRIVATE_KEY || !VITE_VAPID_PUBLIC_KEY)
    return res.status(503).end();
  try {
    webpush.setVapidDetails(
      VAPID_CONTACT,
      VITE_VAPID_PUBLIC_KEY,
      VAPID_PRIVATE_KEY,
    );
    const now = new Date();
    await db
      .from("dispatch_log")
      .delete()
      .lt("sent", new Date(+now - 31 * 86400000).toISOString());
    let sent = 0,
      failed = 0;
    for (let start = 0; ; start += 100) {
      const { data, error } = await db
        .from("study_devices")
        .select("*")
        .order("owner")
        .order("device")
        .range(start, start + 99);
      if (error) throw error;
      for (const row of data) {
        const { owner, device, subscription } = row;
        if (!safeEndpoint(subscription?.endpoint)) continue;
        let slot;
        try {
          slot = scheduled(row, now);
        } catch {
          continue;
        }
        if (!slot) continue;
        const key = { owner, device, slot };
        const lock = await db.from("dispatch_log").insert(key);
        if (lock.error?.code === "23505") continue;
        if (lock.error) throw lock.error;
        try {
          await send(
            subscription,
            JSON.stringify({ message: "Your practice is ready." }),
            { TTL: 600, timeout: 5000 },
          );
          sent++;
        } catch (e) {
          failed++;
          if ([404, 410].includes(e.statusCode))
            await db
              .from("study_devices")
              .delete()
              .match({ owner, device })
              .eq("subscription->>endpoint", subscription.endpoint);
          else await db.from("dispatch_log").delete().match(key);
        }
      }
      if (data.length < 100) break;
    }
    return res.status(200).json({ sent, failed });
  } catch {
    return res.status(503).end();
  }
}
