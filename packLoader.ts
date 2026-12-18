import source from "./content/scenes.txt?raw";
const scenes = source
  .trim()
  .split(/\r?\n/)
  .map((row) => row.split("|"));
import catalog from "./catalog.json";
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
  // Keep installed v1 packs usable when the offline shell adds dialogue.
  const offset = catalog.findIndex((item) => item.id === u.id) * 3;
  body.lessons.forEach((lesson: Pack["lessons"][number], i: number) => {
    lesson.scene = scenes[offset + i] as [string, string, string];
  });
  if (keep) {
    await Promise.all(
      u.clips.map(async (url) => {
        const clip =
          (await cache.match(url)) ??
          (await fetch(url, { credentials: "omit" }));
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
        await cache.put(url, clip);
      }),
    );
    await cache.put(u.url, response);
  }
  for (const [tr, url] of Object.entries((body as Pack).audio))
    localClips.set(tr, url);
  return body;
}
