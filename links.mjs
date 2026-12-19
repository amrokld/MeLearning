import { readFileSync } from "node:fs";
const links = [
  ...new Set(readFileSync("SOURCES.md", "utf8").match(/https:\/\/[^\s)]+/g)),
];
let failed = 0;
for (const link of links) {
  try {
    const r = await fetch(link, {
      signal: AbortSignal.timeout(10000),
      headers: { "User-Agent": "MeLearning course link check" },
    });
    console.log(r.status, link);
    await r.body?.cancel();
    if (!r.ok) failed++;
  } catch {
    console.warn("Unavailable", link);
    failed++;
  }
}
if (failed) process.exitCode = 1;
