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
  await p.getByText("Good ·").click();
  await p.reload();
  await expect(p.getByText("Ask for headphones")).toBeVisible();
  await p.goto("/profile");
  const download = p.waitForEvent("download");
  await p.getByText("Export backup").click();
  const file = await (await download).path();
  const fresh = await context.browser()!.newPage();
  await fresh.goto("http://localhost:4173/profile");
  await fresh.locator("input").setInputFiles(file);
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
