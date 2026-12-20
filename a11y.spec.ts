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
      "grammar",
      "grammar/place",
      "vocabulary",
      "listen",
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
test("navigation, theme and reveal keep text opaque during motion", async ({
  page,
}) => {
  await page.goto("/today");
  await page.locator(".stats").waitFor();
  await page.addStyleTag({
    content:
      "*,*::before,*::after {animation-play-state:paused !important;animation-delay:-40ms !important;}",
  });
  for (const theme of ["light", "dark"]) {
    if (theme === "dark") {
      await page.locator("header a[href='/profile']").click();
      await page
        .getByRole("button", { name: "Dark theme", exact: true })
        .click();
      await page.locator("nav a[href='/today']").click();
    }
    await expect(page.locator("html")).toHaveClass(
      theme === "dark" ? "dark" : "",
    );
    await expect(page.locator(".view")).toHaveCSS("opacity", "1");
    const scan = await new AxeBuilder({ page })
      .include(".view")
      .withRules(["color-contrast"])
      .analyze();
    expect(scan.violations.map((v) => v.nodes.map((n) => n.target))).toEqual(
      [],
    );
  }
  await page.locator(".skip").focus();
  await page.keyboard.press("Enter");

  await expect(page.locator("nav a").first()).toBeFocused();
  await page.locator("nav").getByText("Cards").click();
  await page.getByRole("button", { name: "Reveal" }).click();
  await expect(page.locator(".paper .unfold")).toHaveCSS("opacity", "1");
  await expect(page.locator(".grades")).toHaveCSS("opacity", "1");
  await page.setViewportSize({ width: 390, height: 375 });
  const phrase = page.getByPlaceholder("Turkish phrase");
  await phrase.focus();
  await expect(page.locator("nav")).toHaveCSS("position", "static");
  await expect(phrase).toBeInViewport();
});
