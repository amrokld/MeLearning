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
  await p.getByLabel(/^Language/).selectOption("ar");
  await p.locator("nav").getByText("اليوم").click();
  await expect(
    p.getByRole("heading", { name: "اليوم", exact: true }),
  ).toBeVisible();
  await expect(p.locator("main")).toHaveAttribute("dir", "rtl");
  await p.getByRole("button", { name: "2 دقيقة", exact: true }).click();
  await p.getByText("ثلاث محاولات سريعة").click();
  for (const x of ["Şarj aleti var mı?", "Parkta", "Ne zaman gelir?"]) {
    await p.fill("textarea", x);
    await p.getByText("تحقق", { exact: true }).click();
    await p.getByText("التالي", { exact: true }).click();
  }
  await p.getByText("إنهاء", { exact: true }).click();
  await expect(p.locator(".streakLink span").first()).toHaveText("1");
  await expect(
    p.locator(".stats").filter({ hasText: /1 يوم من التعلّم المتواصل/ }),
  ).toBeVisible();
  await p.reload();
  await expect(
    p.getByRole("button", { name: "2 دقيقة", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
});
test("in-app reminder respects quiet hours, persistence and opt out", async ({
  page: p,
}) => {
  await p.goto("/profile");
  await p.getByText("Practice reminders").click();
  await p.getByLabel("Local time").fill("23:00");
  await p.getByText("Save in-app reminder").click();
  await expect(
    p
      .getByRole("alert")
      .or(p.getByText("Choose a reminder outside quiet hours.")),
  ).toBeVisible();
  await p.getByLabel("Local time").fill("12:30");
  await p.getByText("Save in-app reminder").click();
  await p.getByText("Reminder updated.").waitFor();
  await p.reload();
  await p.getByText("Practice reminders").click();
  await expect(p.getByLabel("Local time")).toHaveValue("12:30");
  await p.getByText("Snooze one hour").click();
  await p.getByText("Reminder updated.").waitFor();
  await p.getByText("Unsubscribe").click();
  await expect(p.getByText("Reminders off.")).toBeVisible();
});
