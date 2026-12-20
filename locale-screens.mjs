import { chromium } from "playwright";
import { preview } from "vite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const server = await preview({ preview: { port: 4180, strictPort: true } });
const browser = await chromium.launch();
const dict = JSON.parse(readFileSync("interface.json", "utf8"));
const paths = [
  "today",
  "practice",
  "learn",
  "shop",
  "lab",
  "cards",
  "grammar",
  "grammar/place",
  "vocabulary",
  "listen",
  "quick",
  "profile",
  "privacy",
  "grammar/coach",
  "grammar/coach/listening",
  "grammar/coach/order",
  "grammar/bookregister",
  "grammar/bookacademic",
];
const issues = [];
try {
  for (const [index, lang] of ["ar", "tr"].entries()) {
    const page = await browser.newPage({
      baseURL: "http://localhost:4180",
      viewport: { width: 320, height: 768 },
      colorScheme: lang === "ar" ? "dark" : "light",
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(12000);
    page.on("pageerror", (e) => issues.push([lang, "exception", e.message]));
    await page.goto("/profile");
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.getByText("Study preferences").click();
    await page
      .getByLabel(/^Explanation preference/)
      .selectOption(lang === "ar" ? "ar" : "en");
    await page.getByLabel(/^Language/).selectOption(lang);
    await page.locator("main[lang=" + lang + "]").waitFor();
    await page.context().setOffline(true);
    for (const path of paths) {
      await page.goto("/" + path);
      await page.locator("h1").first().waitFor();
      if (path === "learn") await page.locator(".chapter").first().waitFor();
      if (path === "profile")
        await page.locator("input[type=file]").waitFor({ state: "attached" });
      if (path === "practice") await page.locator(".scene").first().waitFor();
      if (path.startsWith("grammar/book"))
        await page.locator(".reading summary").click();
      if (path === "lab") await page.locator(".segment button").last().click();
      await page.evaluate(() => document.fonts.ready);
      const { texts, dir, width, language } = await page.evaluate(() => {
        const labels = [];
        for (const e of document.querySelectorAll("main, main *")) {
          if (!e.getClientRects().length || e.closest("main [lang]")) continue;
          for (const node of e.childNodes)
            if (node.nodeType === 3) labels.push(node.textContent.trim());
          for (const k of ["placeholder", "title", "aria-label", "alt"])
            if (e.hasAttribute(k)) labels.push(e.getAttribute(k).trim());
        }
        return {
          texts: [...new Set(labels)],
          dir: document.querySelector("main").dir,
          language: document.querySelector("main").lang,
          width: document.documentElement.scrollWidth,
        };
      });
      assert.ok(
        texts.some((t) => t.length > 2),
        path,
      );
      assert.equal(dir, lang === "ar" ? "rtl" : "ltr", path);
      assert.equal(language, lang, path);
      if (width > 320) issues.push([lang, path, "width", width]);
      for (const t of texts)
        if (
          /[A-Za-z]{3}/.test(t) &&
          Object.hasOwn(dict, t) &&
          dict[t][index] !== t
        )
          issues.push([lang, path, t]);
    }
    await page.close();
  }
  console.log(paths.length * 2, "offline route checks", issues);
  assert.deepEqual(issues, []);
} finally {
  await browser.close();
  server.httpServer.close();
}
