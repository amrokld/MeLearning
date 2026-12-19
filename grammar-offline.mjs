import { chromium } from "playwright";
import { preview } from "vite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const topics = JSON.parse(readFileSync("grammarBook.json", "utf8"));
const server = await preview({ preview: { port: 4189, strictPort: true } });
const b = await chromium.launch();
try {
  const p = await b.newPage({
    baseURL: "http://localhost:4189",
    viewport: { width: 375, height: 812 },
    reducedMotion: "reduce",
    colorScheme: "dark",
  });
  p.setDefaultTimeout(7000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("/profile");
  await p.getByText(/Study preferences/).click();
  await p.getByLabel(/^Explanation preference/).selectOption("ar");
  await p.getByLabel(/^Language/).selectOption("ar");
  await p.locator("main[lang=ar]").waitFor();
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await p.goto("/grammar");
  await p.locator(".bookhero").waitFor();
  await p.context().setOffline(true);
  const slugs = new Set(topics.map((x) => x.slug));
  for (const x of topics) {
    await p.goto("/grammar/" + x.slug);
    await p.locator("article .bookwork").waitFor();
    const data = await p.evaluate(async () => {
      await document.fonts.ready;
      return {
        title: document.querySelector(".bookhero h2").textContent,
        rtl: document.querySelector("main").dir,
        width: document.documentElement.scrollWidth,
        ex: document.querySelectorAll(".bookexample h3").length,
        buttons: document.querySelectorAll(
          ".bookwork > .bookbuttons button[aria-pressed]",
        ).length,
        refs: [
          ...document.querySelectorAll("article a[href^='/grammar/']"),
        ].map((a) => a.pathname.split("/").pop()),
      };
    });
    assert.equal(data.title, x.tr);
    assert.equal(data.rtl, "rtl");
    assert.equal(data.width, 375, x.id);
    assert.equal(data.ex, 2);
    assert.equal(data.buttons, 6);
    assert.ok(data.refs.length && data.refs.every((t) => slugs.has(t)), x.id);
    if (x.order % 20 === 0) console.log(x.order, x.id);
  }
  assert.deepEqual(errors, []);
  console.log("OK", topics.length);
} finally {
  await b.close();
  server.httpServer.close();
}
