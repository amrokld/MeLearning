import { courseCache, previousStorageKey } from "./identity";
import catalog from "./catalog.json";
import edits from "./content/lesson-edits.json";
const wordingById = new Map<
  string,
  { en?: string; arabic: string; note?: string }
>(Object.entries(edits));
export const localClips = new Map<string, string>();
export type Pack = {
  audio: Record<string, string>;
  id: string;
  version: number;
  mission: string;
  dialogue: string[];
  checkpoint: string;
  lessons: {
    id: string;
    scene: [string, string, string];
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

export const cacheName = courseCache;
// Copy only known public downloads. Interrupted copies retry on the next launch.
export async function upgradeDownloads() {
  if (!("caches" in window)) return;
  const oldName = previousStorageKey + "-course-v1";
  if (!(await caches.has(oldName))) return;
  const old = await caches.open(oldName),
    current = await caches.open(cacheName);
  const paths = new Set(catalog.flatMap((u) => [u.url, ...u.clips]));
  const keys = (await old.keys()).filter((k) => {
    const u = new URL(k.url);
    return u.origin === location.origin && paths.has(u.pathname) && !u.search;
  });
  for (const k of keys) {
    const r = await old.match(k);
    if (r?.ok && !(await current.match(k.url)))
      await current.put(
        k.url,
        new Response(await r.arrayBuffer(), { headers: r.headers }),
      );
  }
  // Retire only entries confirmed in the renamed cache. Keep unrelated files intact.
  for (const k of keys) if (await current.match(k.url)) await old.delete(k.url);
  if (!(await old.keys()).length) await caches.delete(oldName);
}
export async function available(u: Unit) {
  const c = await caches.open(cacheName);
  if (!(await c.match(u.url))) return false;
  return (await Promise.all(u.clips.map((path) => c.match(path)))).every(
    (r) => r?.status === 200,
  );
}
export async function pack(
  u: Unit,
  keep = false,
  signal?: AbortSignal,
  progress?: (n: number) => void,
): Promise<Pack> {
  const cache = await caches.open(cacheName);
  const response =
    (await cache.match(u.url)) ??
    (await fetch(u.url, { credentials: "omit", signal }));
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
  // Keep installed v1 packs usable when the offline shell adds dialogue.
  const { default: extras } = await import("./lessonExtras.json");
  body.lessons.forEach((lesson: Pack["lessons"][number]) => {
    const { scene } = extras[lesson.id as keyof typeof extras];
    const wording = wordingById.get(lesson.id);
    lesson.arabic = wording?.arabic ?? lesson.arabic;
    lesson.en = wording?.en ?? lesson.en;
    lesson.note = wording?.note ?? lesson.note;
    lesson.scene = scene as [string, string, string];
  });
  if (keep) {
    let count = 0;
    for (const url of u.clips) {
      signal?.throwIfAborted();
      const clip =
        (await cache.match(url)) ??
        (await fetch(url, { credentials: "omit", signal }));
      if (clip.status !== 200) throw Error();
      const digest = Array.from(
        new Uint8Array(
          await crypto.subtle.digest(
            "SHA-256",
            await clip.clone().arrayBuffer(),
          ),
        ),
        (n) => n.toString(16).padStart(2, "0"),
      ).join("");
      if (url !== "/course/" + digest + ".mp3") {
        await cache.delete(url);
        throw Error();
      }
      signal?.throwIfAborted();
      await cache.put(url, clip);
      progress?.(++count);
    }
    signal?.throwIfAborted();
    await cache.put(u.url, response);
  }
  for (const [tr, url] of Object.entries((body as Pack).audio))
    localClips.set(tr, url);
  return body;
}
