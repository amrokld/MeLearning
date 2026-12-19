import { test, expect } from "@playwright/test";
test("Profile controls persist and fit narrow screens in both directions", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/profile");
  const theme = page.getByRole("button", { name: "Dark theme", exact: true });
  const sound = page.getByRole("button", { name: "Sound", exact: true });
  await theme.click();
  await sound.click();
  await expect(sound).toHaveAttribute("aria-pressed", "false");
  await page.reload();
  await expect(theme).toHaveAttribute("aria-pressed", "true");
  await expect(sound).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator(".totals strong")).toHaveCount(3);
  await expect(page.locator(".week [aria-current=date]")).toHaveCount(1);
  await page.getByText("Study preferences", { exact: true }).click();
  for (const lang of ["en", "tr", "ar"]) {
    await page.locator(".preferences select").nth(1).selectOption(lang);
    await expect(page.locator("main")).toHaveAttribute("lang", lang);
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(320);
  }
});
