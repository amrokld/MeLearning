import { test, expect } from "@playwright/test";
test("offline", async ({ page: p, context }) => {
  await p.goto("/");
  await p.waitForSelector("textarea");
  await p.screenshot({ path: "shop.png" });
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await p.fill("textarea", "Burada");
  await p.waitForTimeout(400);
  await context.setOffline(true);
  await p.reload();
  await expect(p.locator("textarea")).toHaveValue("Burada");
  await p.fill("textarea", "Benim için kontrol eder misiniz?");
  for (const x of ["Check answer", "Şu modeli", "Başka şubenizde"])
    await p.getByText(x, { exact: false }).first().click();
  await p.fill("textarea", "Kulaklık var mı?");
  await p.getByText("Check answer").click();
  await p.getByText("Phrase saved.").waitFor();
  await p.goto("/cards");
  await p.getByText("Reveal", { exact: true }).click();
  await p.getByText("Good ·").waitFor();
  await p.reload();
  await p.getByText("Good ·").click();
  await p.getByText("Undo", { exact: true }).waitFor();
  await p.reload();
  await expect(p.getByText("Ask for headphones")).toBeVisible();
  await p.goto("/profile");
  const download = p.waitForEvent("download");
  await p.getByText("Export backup").click();
  const file = await (await download).path();
  const fresh = await context.browser()!.newPage();
  await fresh.goto("http://localhost:4173/profile");
  await fresh.locator("input[type=file]").setInputFiles(file);
  await expect(fresh.getByText(/Backup preview/)).toBeVisible();
  await fresh.getByRole("button", { name: "Restore backup" }).click();
  await fresh.waitForURL("**/today");
  await fresh.goto("http://localhost:4173/cards");
  await expect(fresh.getByText("Ask for headphones")).toBeVisible();
  await fresh.close();
});
test("theme, isolated drafts and help persist", async ({ page: p }) => {
  await p.goto("/");
  await p.getByLabel("Switch theme").click();
  await p.locator("html.dark").waitFor();
  await p.getByText("Build", { exact: true }).click();
  await p.getByText("Hint", { exact: true }).click();
  await p.fill("textarea", "Burada");
  await p.waitForTimeout(300);
  await p.goto("/lab");
  await expect(p.locator("textarea")).toHaveValue("");
  await p.getByText("park", { exact: true }).click();
  await p.fill("textarea", "parkda");
  await p.getByText("Predict").click();
  await expect(p.getByRole("status")).toContainText("parkta");
  await p.goto("/");
  await expect(p.locator("textarea")).toHaveValue("Burada");
  await expect(p.locator("html")).toHaveClass("dark");
  await expect(p.getByText("Build", { exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await p.getByText("Meaning & chunks").click();
  await p.screenshot({ path: "shop-dark.png", fullPage: true });
});
test("responsive practice routes", async ({ page: p }) => {
  for (const [width, height] of [
    [320, 568],
    [375, 812],
    [390, 844],
    [430, 932],
    [844, 390],
    [768, 1024],
    [1440, 900],
  ]) {
    await p.setViewportSize({ width, height });
    for (const route of [
      "shop",
      "today",
      "learn",
      "lab",
      "practice",
      "cards",
      "profile",
    ]) {
      await p.goto("/" + route);
      await p.locator("main").waitFor();
      expect(
        await p.evaluate(() => document.documentElement.scrollWidth),
        route + " " + width,
      ).toBeLessThanOrEqual(width);
    }
  }
});
test("studio repair and alternate ending", async ({ page: p }) => {
  await p.goto("/practice");
  await p.getByText("Bus stop", { exact: false }).first().click();
  await p.getByText("Vapura yetişmem lazım.").click();
  await p.getByText("Araba vapuruna mı?").waitFor();
  await p.reload();
  await p.getByText("Hayır, yeni yolcu iskelesine gidiyorum.").click();
  await p.getByText("Minibüs nereden kalkıyor?").click();
  await p.getByText("Switch roles").click();
  await expect(p.getByText("Say your line, then check")).toHaveCount(4);
  await p.getByText("Try another ending").click();
  await p.getByText("Bu otobüs iskeleye gider mi?").click();
  await p.getByText("Hayır, yeni yolcu iskelesine gidiyorum.").click();
  await p.getByText("Yürüyerek kaç dakika sürer?").click();
  await expect(p.locator("h2").filter({ hasText: "On dakika." })).toBeVisible();
});
test("story choices and prospective timezone", async ({ page: p }) => {
  await p.goto("/practice");
  const story = p
    .locator("section")
    .filter({ hasText: "Istanbul after hours" });
  for (const i of [1, 2, 3, 4]) {
    await story.getByText("0" + i, { exact: true }).click();
    await story.locator("button.row").first().click();
    await story.getByText("Try another ending").click();
    await story.locator("button.row").last().click();
    await story.getByText("Try another ending").waitFor();
  }
  await p.reload();
  await story.getByText("Try another ending").waitFor();
  await p.goto("/profile");
  await p.getByLabel("Study time zone").fill("Europe/London");
  await p.getByText("Apply to future activity").click();
  await p.waitForTimeout(400);
  await p.reload();
  await expect(p.getByLabel("Study time zone")).toHaveValue("Europe/London");
});
