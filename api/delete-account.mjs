import { authenticated } from "../server/common.mjs";
export default async function remove(req, res) {
  try {
    const auth = await authenticated(req, res);
    if (!auth) return;
    if (
      req.body?.confirm !== "DELETE" ||
      Date.now() - Date.parse(auth.user.last_sign_in_at) > 300000 ||
      !Number.isFinite(Date.parse(auth.user.last_sign_in_at))
    )
      return res.status(403).end();
    const { error } = await auth.db.auth.admin.deleteUser(auth.user.id);
    return res.status(error ? 503 : 204).end();
  } catch {
    return res.status(503).end();
  }
}
