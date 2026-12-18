import { test, expect } from "@playwright/test";
test("level search, recovery and accessible motion", async ({ page: p }) => {
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.goto("/learn");
  await p.getByRole("button", { name: "B2", exact: true }).click();
  await expect(p.locator(".chapter")).toHaveCount(6);
  await p.getByRole("searchbox").fill("not-a-course");
  await expect(p.getByText("No results")).toBeVisible();
  await p.reload();
  await expect(p.getByRole("searchbox")).toHaveValue("not-a-course");
  await p.getByText("Clear filters").click();
  await expect(p.locator(".chapter")).toHaveCount(24);
  await expect(p.locator(".view")).toHaveCSS("animation-name", "none");
  await p.locator(".labLink").click();
  await p.getByText("park", { exact: true }).click();
  await p.fill("textarea", "parkda");
  await p.getByText("Predict", { exact: true }).click();
  await expect(p.getByRole("status")).toContainText("parkta");
  await expect(p.locator(".morph span").first()).toHaveCSS(
    "animation-name",
    "none",
  );
  await p.goto("/today");
  await p.getByText("Repair · 1 saved").click();
  await p.getByText("Recall · par", { exact: false }).click();
  await expect(p.locator(".repair")).toContainText("parkda");
  await p.getByText("Three-minute drill").click();
  for (const a of ["parkda", "parkda"]) {
    await p.locator(".repair textarea").fill(a);
    await p.getByText("Check recall").click();
    await expect(p.locator(".repair button.go")).toBeEnabled();
  }
  await p.getByText("Hide and retry").click();
  for (const a of ["parktayım", "okuldayım", "Şu an parktayım."]) {
    await p.locator(".repair textarea").fill(a);
    await p.getByText("Check recall").click();
    await expect(p.locator(".repair textarea")).toHaveCount(
      a.startsWith("Ş") ? 0 : 1,
    );
    if (!a.startsWith("Ş"))
      await expect(p.locator(".repair textarea")).toHaveValue("");
  }
  await expect(p.locator(".repair")).toContainText("2 independent matches");
});
test("desktop dashboard and phone layout", async ({ page: p }, info) => {
  await p.setViewportSize({ width: 1440, height: 960 });
  await p.goto("/today");
  await p.locator(".agenda").waitFor();
  await p.evaluate(() => document.fonts.ready);
  await expect(p.locator("nav [aria-current] svg")).toHaveCSS(
    "animation-name",
    "confirmStep",
  );
  const a = await p.locator(".agenda").boundingBox(),
    b = await p.locator(".hero").boundingBox();
  expect(a!.x).toBeGreaterThan(b!.x + b!.width);
  await p.screenshot({
    path: info.outputPath("desktop.png"),
    animations: "disabled",
  });
  await p.setViewportSize({ width: 320, height: 520 });
  await expect(p.locator(".agenda")).toBeVisible();
  expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
});
test("capture a phrase without a guess and rehearse a reply offline", async ({
  page: p,
  context,
}) => {
  await p.goto("/today");
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await p.getByText("Choose another phrase").click();
  await p.getByLabel("Phrase used").selectOption({ index: 1 });
  await p.getByText("I said that today").click();
  await p.getByText(/Save what you heard/).click();
  await p
    .getByPlaceholder("Turkish phrase")
    .fill("Başka bir şey ister misiniz?");
  await p.getByLabel("Where I heard it").fill("At the checkout");
  await p.getByLabel("My model reply").fill("Hayır, teşekkürler.");
  await p.getByText("Save card", { exact: true }).click();
  await p.getByText(/Practise my replies/).click();
  await context.setOffline(true);
  await p.reload();
  await expect(p.locator(".street")).toContainText("At the checkout");
  await p.getByLabel("Reply in Turkish").fill("Hayır, teşekkürler.");
  await p.getByText("Review reply").click();
  await expect(p.locator(".street")).toContainText(
    "Matches your saved response.",
  );
  await p.getByText("Try another reply").click();
  await expect(p.getByLabel("Reply in Turkish")).toHaveValue("");
});
test("unit deck survives offline and schedules sibling formats separately", async ({
  page: p,
  context,
}) => {
  test.setTimeout(65000);
  await p.goto("/unit/A1-1");
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await p.getByText(/Add unit deck/).click();
  await p.getByText("View saved cards").click();
  await context.setOffline(true);
  await p.reload();
  const sheet = p.locator(".paper");
  await expect(sheet).toContainText("13 due");
  async function gradeGood() {
    const reveal = sheet.getByRole("button", { name: "Reveal" });
    await reveal.click();
    await sheet.getByText(/Good ·/).click();
    await expect(reveal).toBeVisible();
  }
  await gradeGood();
  await expect(sheet).toContainText("Hello");
  await gradeGood();
  await expect(sheet).toContainText("name");
  await gradeGood();
  await expect(sheet).toContainText("What does this mean?");
  await p.getByText("Undo", { exact: true }).click();
  await expect(sheet).toContainText("11 due");
  await expect(sheet).toContainText("name");
  await gradeGood();
  await gradeGood();
  await gradeGood();
  await expect(sheet).toContainText("Fill the gap");
  await gradeGood();
  await gradeGood();
  await expect(sheet).toContainText("Listen and recall");
  await p.reload();
  await expect(sheet).toContainText("Listen and recall");
  await sheet.getByRole("button", { name: "Reveal" }).click();
  await expect(sheet.getByText("Return to lesson")).toBeVisible();
});
test("quick answer and feedback resume independently across navigation", async ({
  page: p,
}) => {
  await p.goto("/quick");
  const field = p.getByLabel("Quick answer");
  await field.fill("Şarj aleti var mı?");
  await p.getByText("Save & exit").click();
  await p.getByRole("link", { name: /2 min/ }).click();
  await expect(field).toHaveValue("Şarj aleti var mı?");
  await p.getByText("Check", { exact: true }).click();
  await expect(p.getByRole("status")).toHaveText("match");
  await p.reload();
  await p.getByText("Next", { exact: true }).click();
  await expect(p.getByText("Ask where someone is.")).toBeVisible();
  await field.fill("Nerede");
  await p.getByText("Check", { exact: true }).click();
  await p.getByText("Next", { exact: true }).click();
  await p.goto("/practice");
  await p.getByText("Recall · Ner", { exact: false }).click();
  await expect(p.locator(".repair")).toContainText("Nerede");
  await p.goto("/lab");
  await p.locator("nav").getByText("Cards").click();
  await expect(
    p.getByRole("heading", { name: "Cards", exact: true }),
  ).toBeVisible();
  await p.locator("nav").getByText("Learn").click();
  await expect(p).toHaveURL(/\/lab$/);
  await p.locator("nav").getByText("Learn").click();
  await expect(p).toHaveURL(/\/learn$/);
});
