import { test, expect } from "@playwright/test";
test("adaptive placement, Arabic navigation, two minute practice", async ({
  page: p,
}) => {
  p.setDefaultTimeout(8000);
  await p.goto("/profile");
  await p.getByText(/Study preferences/).click();
  await p.getByText("Optional placement check").click();
  for (const text of [
    "The model",
    "Not in stock right now",
    "Ne zaman gönderileceğini sordu.",
  ])
    await p.getByText(text, { exact: true }).click();
  await p.getByLabel("Placement answer").fill("Başka şubenizde var mı?");
  await p.getByText("Check placement").click();
  await p.getByText("Use A2-1").click();
  await expect(p.getByLabel("Starting unit")).toHaveValue("A2-1");
  await p.getByLabel("Language").selectOption("ar");
  await p.locator("nav").getByText("اليوم").click();
  await expect(p.locator("main")).toHaveAttribute("dir", "rtl");
  await p.getByText("2 min", { exact: true }).click();
  await p.getByText("Three quick attempts").click();
  for (const x of ["Şarj aleti var mı?", "Parkta", "Ne zaman gelir?"]) {
    await p.fill("textarea", x);
    await p.getByText("Check", { exact: true }).click();
    await p.getByText("Next", { exact: true }).click();
  }
  await p.getByText("Finish", { exact: true }).click();
  await expect(p.getByText(/1 day streak/)).toBeVisible();
  await p.reload();
  await expect(
    p.getByRole("button", { name: "2 min", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
});
