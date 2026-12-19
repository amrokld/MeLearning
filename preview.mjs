import { chromium } from "playwright";
import { preview } from "vite";
const server = await preview({ preview: { port: 4173, strictPort: true } });
const browser = await chromium.launch();
try {
  for (const [name, width, colorScheme] of [
    ["phone", 390, "light"],
    ["desktop", 1280, "dark"],
    ["rtl", 375, "dark"],
  ]) {
    const p = await browser.newPage({
      baseURL: "http://localhost:4173",
      viewport: { width, height: 844 },
      reducedMotion: "reduce",
      colorScheme,
    });
    p.setDefaultTimeout(12000);
    if (name === "rtl") {
      await p.goto("/profile");
      await p.getByText(/Study preferences/).click();
      await p.getByLabel("Language").selectOption("ar");
      await p.getByLabel("Explanation preference").selectOption("ar");
      await p.locator("main[dir=rtl]").waitFor();
    }
    async function snap(file) {
      await p.evaluate(async () => {
        await document.fonts.ready;
      });
      await p.screenshot({
        path: "previews/study/" + name + "-" + file + ".png",
        animations: "disabled",
      });
    }
    for (const path of [
      "today",
      "learn",
      "grammar",
      "grammar/place",
      "vocabulary",
      "unit/A1-1",
      "practice",
      "listen",
      "cards",
      "profile",
    ]) {
      await p.goto("/" + path);
      await p.locator("h1").first().waitFor();
      if (path === "unit/A1-1")
        await p.locator("h2[lang=tr]").first().waitFor();
      if (path === "cards") await p.evaluate(() => window.scrollTo(0, 0));
      await snap(path.replace("/", "-"));
      if (name === "phone") {
        if (path === "learn") {
          await p
            .locator(".chapter")
            .first()
            .evaluate((x) => x.scrollIntoView());
          await snap("curriculum");
        }
        if (path === "practice") {
          await p.locator(".scene").first().click();
          await p.getByText(/All scenes/).evaluate((x) => x.scrollIntoView());
          await snap("studio");
        }
        if (path === "cards") {
          await p.getByRole("button", { name: /I learn ·/ }).click();
          await snap("folder");
        }
        if (path === "profile") {
          await p
            .getByText("Progress", { exact: true })
            .first()
            .evaluate((x) => x.scrollIntoView());
          await snap("progress");
          await p
            .getByText(/Guest · local only/)
            .evaluate((x) => x.scrollIntoView({ block: "center" }));
          await snap("guest-account");
        }
      }
    }
    await p.close();
  }
} finally {
  await browser.close();
  server.httpServer.close();
}
