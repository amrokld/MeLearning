import { test, expect } from "@playwright/test";
test("restored study dates roll over in the configured zone without animation", async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date("2026-03-09T03:59:00Z"));
  await page.goto("/profile");
  await page.locator("input[type=file]").setInputFiles("streak-backup.json");
  await page.getByRole("button", { name: "Restore backup" }).click();
  await page.waitForURL("**/today");
  const badge = page.locator(".streakLink span").first();
  await expect(badge).toHaveText("2");
  await expect(badge).toHaveAttribute("data-pulse", "false");
  await page.clock.setFixedTime(new Date("2026-03-09T04:01:00Z"));
  await page.evaluate(() =>
    document.dispatchEvent(new Event("visibilitychange")),
  );
  await expect(badge).toHaveText("0");
  await page.locator(".streakLink").click();
  await expect(page.locator(".totals strong").first()).toHaveText("0");
  await expect(page.locator(".totals strong").nth(1)).toHaveText("2");
});
test("offline replacement preserves the activity index and does not mark it complete", async ({
  page,
  context,
}) => {
  await page.goto("/today");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.locator(".daily button.go").click();
  await page.waitForURL("**/cards");
  await page.locator(".sessionReturn").click();
  await context.setOffline(true);
  await page.getByRole("button", { name: "Next activity" }).click();
  await page
    .getByRole("button", { name: "Replace unavailable activity" })
    .click();
  await expect(page.locator(".daily h2")).toHaveText("Grammar practice");
  await page.reload();
  await expect(page.locator(".daily small")).toContainText("2 / 2");
  await page.locator(".daily a.go").click();
  await expect(page.getByLabel("Your answer")).toBeVisible();
  await expect(page.locator(".streakLink span").first()).toHaveText("0");
});
