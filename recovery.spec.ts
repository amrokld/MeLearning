import { test, expect } from "@playwright/test";
import catalog from "./catalog.json" with { type: "json" };
import { courseCache } from "./identity";

test("quota failure keeps a valid unit and allows another download to resume", async ({
  page,
}) => {
  await page.goto("/learn");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("Download A1-1").click();
  await button("Remove A1-1").waitFor();
  await page.evaluate((url) => {
    const put = Cache.prototype.put;
    Cache.prototype.put = function (request, response) {
      if (String(request) === url) {
        Cache.prototype.put = put;
        return Promise.reject(
          new DOMException("Out of space", "QuotaExceededError"),
        );
      }
      return put.call(this, request, response);
    };
  }, catalog[1].clips[1]);
  await button("Download A1-2").click();
  await expect(page.getByText(/Download incomplete/)).toBeVisible();
  expect(
    await page.evaluate(
      async ({ name, path }) => !!(await (await caches.open(name)).match(path)),
      { name: courseCache, path: catalog[1].url },
    ),
  ).toBe(false);
  await button("Retry A1-2").click();
  await button("Remove A1-2").waitFor();
  await page.reload();
  await expect(button("Remove A1-1")).toBeVisible();
  await expect(button("Remove A1-2")).toBeVisible();
});

test("a v1 backup can add absent identifiers without replacing existing cards", async ({
  page,
}) => {
  await page.goto("/profile");
  await page.getByRole("button", { name: "Dark theme", exact: true }).click();
  await page.locator("input[type=file]").setInputFiles("legacy-backup.json");
  await expect(page.getByText(/1 conflicting cards/)).toBeVisible();
  await page.getByRole("button", { name: "Import missing cards" }).click();
  await page.waitForURL("**/today");
  await page.goto("/vocabulary");
  await page.getByLabel("Filter vocabulary").selectOption("I Learn");
  await expect(page.getByText("Kırmızı kalem", { exact: true })).toBeVisible();
  await page.getByLabel("Filter vocabulary").selectOption("All");
  await page.getByRole("searchbox").fill("Never replace this card");
  await expect(page.getByRole("status")).toHaveText("0 entries");
});
