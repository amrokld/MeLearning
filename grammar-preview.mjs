import { chromium } from "playwright";
import { preview } from "vite";
const server = await preview({ preview: { port: 4196, strictPort: true } });
const browser = await chromium.launch();
try {
  for (const [name, width, colorScheme] of [
    ["desktop", 1366, "light"],
    ["phone", 390, "light"],
    ["arabic", 375, "dark"],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height: 870 },
      baseURL: "http://localhost:4196",
      colorScheme,
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(10000);
    if (name === "arabic") {
      await page.goto("/profile");
      await page.getByText(/Study preferences/).click();
      await page.getByLabel(/^Explanation preference/).selectOption("ar");
      await page.getByLabel(/^Language/).selectOption("ar");
      await page.locator("main[lang=ar]").waitFor();
    }
    for (const path of ["grammar", "grammar/booklocative"]) {
      await page.goto("/" + path);
      await page.locator(".bookhero").waitFor();
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({
        path: "previews/grammar/" + name + "-" + path.split("/").pop() + ".png",
      });
    }
    await page.close();
  }
} finally {
  await browser.close();
  server.httpServer.close();
}
