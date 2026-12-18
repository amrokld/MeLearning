import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
test("WCAG A and AA mobile checks", async ({ page }) => {
  test.setTimeout(150000);
  const failures: string[] = [];
  for (const theme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: theme });
    for (const path of [
      "shop",
      "today",
      "learn",
      "cards",
      "lab",
      "practice",
      "unit/A1-1",
      "profile",
    ]) {
      await page.goto("/" + path);
      await page.locator("h1").first().waitFor();
      await page.evaluate(async () => {
        await document.fonts.ready;
      });
      await page.waitForTimeout(250);
      const result = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      for (const v of result.violations)
        failures.push(
          theme +
            " " +
            path +
            " " +
            v.id +
            " " +
            v.nodes
              .map((n) => n.target.join(" "))
              .slice(0, 2)
              .join(" | "),
        );
    }
  }
  expect(failures).toEqual([]);
});
