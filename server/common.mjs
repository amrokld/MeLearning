import { createClient } from "@supabase/supabase-js";
export function admin() {
  const { VITE_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
  if (!VITE_SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) return;
  return createClient(VITE_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
export async function authenticated(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  if (
    req.method !== "POST" ||
    !req.headers.authorization?.startsWith("Bearer ")
  ) {
    res.status(401).end();
    return;
  }
  const db = admin();
  if (!db) {
    res.status(503).end();
    return;
  }
  const { data, error } = await db.auth.getUser(
    req.headers.authorization.slice(7),
  );
  if (error || !data.user) {
    res.status(401).end();
    return;
  }
  return { db, user: data.user };
}
export function validReply(r) {
  return (
    !!r &&
    ["reply", "correction", "explanation", "retry"].every(
      (k) =>
        typeof r[k] === "string" &&
        r[k].trim().length > 0 &&
        r[k].length <= 600,
    ) &&
    Array.isArray(r.alternatives) &&
    r.alternatives.length <= 3 &&
    r.alternatives.every((t) => typeof t === "string" && t.length <= 300) &&
    Object.keys(r).length === 5
  );
}
