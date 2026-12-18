import { test, expect } from "@playwright/test";
test("CSV preview and deck controls preserve multilingual notes", async ({
  page: p,
}) => {
  p.setDefaultTimeout(8000);
  await p.goto("/cards");
  await p.getByText("Import & export CSV").click();
  await p.locator("input[type=file]").setInputFiles("fixture.csv");
  await expect(p.getByText("1 new cards · 1 skipped")).toBeVisible();
  await p.getByText("Import cards").click();
  await p.getByText("Manage cards · 2").click();
  await p.locator("summary").filter({ hasText: "Merhaba" }).click();
  await expect(p.locator("input[name=ar]:visible")).toHaveValue("مرحباً");
  await p.locator("input[name=deck]:visible").fill("Office");
  await p.getByRole("button", { name: "Save changes" }).click();
  await p.getByText("Select · Office").waitFor();
  await p.getByRole("button", { name: "Delete", exact: true }).click();
  await p.getByText("Undo deletion").click();
  await p.getByRole("button", { name: "Favourite", exact: true }).click();
  await expect(p.getByText("★ Merhaba")).toBeVisible();
  await p.reload();
  await p.getByText("Manage cards · 2").click();
  await expect(p.getByText("★ Merhaba")).toBeVisible();
});
