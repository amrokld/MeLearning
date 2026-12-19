// Local smoke measurements. Requires a production build. Use identical settings when comparing commits.
import { chromium } from "playwright";
import { preview } from "vite";
const server = await preview({ preview: { port: 4192, strictPort: true } });
const browser = await chromium.launch();
try {
  for (const path of ["today", "learn", "grammar/place", "vocabulary"]) {
    const samples = [];
    for (let i = 0; i < 3; i++) {
      const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
      await p.addInitScript(() => {
        window.metrics = { lcp: null, shiftSum: 0 };
        new PerformanceObserver(list => {
          window.metrics.lcp = list.getEntries().at(-1).startTime;
        }).observe({ type: "largest-contentful-paint", buffered: true });
        new PerformanceObserver(list => {
          for (const entry of list.getEntries()) {
            if (!entry.hadRecentInput) window.metrics.shiftSum += entry.value;
          }
        }).observe({ type: "layout-shift", buffered: true });
      });
      await p.goto("http://localhost:4192/" + path);
      await p.locator("h1").first().waitFor();
      await p.evaluate(() => document.fonts.ready);
      await p.waitForTimeout(1000);
      samples.push(await p.evaluate(() => window.metrics));
      await p.close();
    }
    console.log(path, JSON.stringify(samples));
  }
} finally {
  await browser.close();
  server.httpServer.close();
}
