import { test, expect } from "@playwright/test";
import { topics, repairPath } from "./repairTopics";
import { prompts } from "./repairPrompts";
import { readings } from "./reading";
test("all practice sets keep independent progress offline and unlock follow-ups", async ({
  page,
  context,
}) => {
  test.setTimeout(180000);
  await page.clock.setFixedTime(new Date("2026-12-20T09:00:00Z"));
  await page.goto("/practice");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.getByText("Choose a practice topic").click();
  await expect(page.locator("#weak details a")).toHaveCount(topics.length);
  await context.setOffline(true);
  for (const [key, , lesson] of topics) {
    await page.goto(repairPath(key));
    await expect(
      page.locator('a[href="/grammar/' + lesson + '"]').first(),
    ).toBeVisible();
    const field = page.getByLabel("Your answer");
    for (const [i, [, , answer]] of prompts[key].slice(0, 3).entries()) {
      await field.fill(answer);
      await page.getByRole("button", { name: "Check", exact: true }).click();
      if (i < 2) await expect(field).toHaveValue("");
      else await expect(field).toHaveCount(0);
    }
    await expect(page.getByText(/Try again without hints/)).toContainText(
      "2026-12-21",
    );
  }
  await page.clock.setFixedTime(new Date("2026-12-21T09:00:00Z"));
  for (const [key] of topics) {
    await page.goto(repairPath(key));
    await page.getByLabel("Your answer").fill(prompts[key][3][2]);
    await page.getByRole("button", { name: "Check", exact: true }).click();
    await expect(page.getByText("✓ Match")).toBeVisible();
  }
});
test("advanced reading feedback respects Arabic explanations with a Turkish interface", async ({
  page,
}) => {
  test.setTimeout(80000);
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/profile");
  await page.getByText("Study preferences").click();
  await page.getByLabel(/^Explanation preference/).selectOption("ar");
  await page.getByLabel(/^Language/).selectOption("tr");
  await expect(page.locator("main")).toHaveAttribute("lang", "tr");
  for (const [slug, item] of Object.entries(readings)) {
    await page.goto("/grammar/" + slug);
    const block = page.locator(".reading");
    await block.getByText("Bağlam içinde oku").click();
    await expect(block.getByText(item.question[1])).toHaveAttribute(
      "lang",
      "ar",
    );
    await block
      .getByRole("button")
      .nth(1 - item.answer)
      .click();
    await expect(block.getByText("Bağlamı kontrol et")).toBeVisible();
    await block.getByRole("button").nth(item.answer).click();
    await expect(block.getByText(item.reason[1])).toBeVisible();
    await expect(block.getByText("Metin bu seçimi destekliyor")).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(320);
  }
  await expect(page.locator(".streakLink span").first()).toHaveText("0");
});
