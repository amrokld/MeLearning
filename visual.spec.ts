import { test, expect } from "@playwright/test";
test("phone layouts in both themes", async ({ page: p }, info) => {
  test.setTimeout(90000);
  for (const theme of ["light", "dark"] as const) {
    await p.emulateMedia({ colorScheme: theme });
    await p.goto("/shop");
    if ((await p.locator("html.dark").count()) !== Number(theme === "dark"))
      await p.getByLabel("Switch theme").click();
    await p.waitForTimeout(350);
    for (const route of [
      "shop",
      "today",
      "learn",
      "unit/A1-1",
      "cards",
      "practice",
      "profile",
      "lab",
    ]) {
      await p.goto("/" + route);
      await p.locator("h1").first().waitFor();
      await p.waitForTimeout(250);
      await expect(p.locator("html")).toHaveClass(
        theme === "dark" ? "dark" : "",
      );
      await p.screenshot({
        path: info.outputPath(theme + "-" + route.replace("/", "-") + ".png"),
        animations: "disabled",
      });
      if (route === "cards") {
        if (await p.getByText("Reveal", { exact: true }).count())
          await p.getByText("Reveal", { exact: true }).click();
        await p.getByText("Good ·").waitFor();
        await p.screenshot({
          path: info.outputPath(theme + "-answer.png"),
          animations: "disabled",
        });
      }
    }
  }
});
