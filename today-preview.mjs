import { chromium } from "playwright";
import { preview } from "vite";
const server = await preview({ preview: { port: 4186, strictPort: true } }),
  browser = await chromium.launch();
try {
  for (const mode of ["light", "dark", "ar"]) {
    const p = await browser.newPage({
      baseURL: "http://localhost:4186",
      viewport: { width: 390, height: 844 },
      colorScheme: mode === "light" ? "light" : "dark",
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(9000);
    if (mode === "ar") {
      await p.goto("/profile");
      await p.getByText("Study preferences", { exact: true }).click();
      await p.getByLabel(/^Language/).selectOption("ar");
      await p.locator("main[dir=rtl]").waitFor();
    }
    async function shot(name) {
      await p.locator("h1").first().waitFor();
      await p.evaluate(() => document.fonts.ready);
      await p.evaluate(() => scrollTo(0, 0));
      await p.screenshot({
        path:
          "previews/session/" +
          (process.argv[2] || "after") +
          "/" +
          mode +
          "-" +
          name +
          ".png",
      });
    }
    await p.goto("/today");
    await p.locator(".daily .go").waitFor();
    await shot("today");
    await p.locator(".daily .go").click();
    await p.waitForURL("**/cards");
    await p.locator(".sessionReturn").click();
    await p.locator(".daily small").first().waitFor();
    await shot("active");
    await p
      .getByRole("button", {
        name: mode === "ar" ? "إنهاء مبكر" : "Finish early",
      })
      .click();
    await p.locator(".daily button.go").waitFor();
    await shot("summary");
    await p.goto("/shop");
    await shot("shop");
    await p.close();
  }
} finally {
  await browser.close();
  server.httpServer.close();
}
