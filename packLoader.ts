import catalog from "./catalog.json";
export type Pack = {
  id: string;
  version: number;
  mission: string;
  dialogue: string[];
  checkpoint: string;
  lessons: {
    id: string;
    task: string;
    example: string;
    prerequisite: string | null;
    tr: string;
    en: string;
    arabic: string;
    chunks: string[];
    why: string;
    note: string;
    key: string;
    other: string;
  }[];
};
export { catalog };
export type Unit = (typeof catalog)[number];
export const cacheName = "MeLearnig-course-v1";
export async function pack(u: Unit, keep = false): Promise<Pack> {
  const cache = await caches.open(cacheName);
  const response =
    (await cache.match(u.url)) ?? (await fetch(u.url, { credentials: "omit" }));
  if (!response.ok) throw Error();
  const bytes = await response.clone().arrayBuffer();
  const digest = Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    (n) => n.toString(16).padStart(2, "0"),
  ).join("");
  if (digest !== u.hash) {
    await cache.delete(u.url);
    throw Error();
  }
  const body = JSON.parse(new TextDecoder().decode(bytes));
  if (body.id !== u.id || body.version !== 1) throw Error();
  if (keep) await cache.put(u.url, response);
  return body;
}
