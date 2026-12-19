import { test, expect } from "@playwright/test";
import catalog from "./catalog.json" with { type: "json" };
test("download, offline reconstruction, saved draft and completion", async ({
  page: p,
  context,
}) => {
  p.setDefaultTimeout(7000);
  await p.goto("/learn");
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  const click = (name: string) =>
    p.getByRole("button", { name, exact: true }).click();
  await click("Download A1-1");
  await p.getByRole("button", { name: "Remove A1-1", exact: true }).waitFor();
  await context.setOffline(true);
  await p.goto("/unit/A1-1");
  await click("Start practice");
  await p.getByRole("button", { name: /Hello, I’m Ece/ }).click();
  await click("komşunuzum");
  for (const c of ["Merhaba, ben Ece.", "Yeni", "komşunuzum.", "Check"])
    await click(c);
  await p.fill("textarea", "komşu");
  await p.waitForTimeout(350);
  await p.reload();
  await expect(p.locator("textarea")).toHaveValue("komşu");
  await p.fill("textarea", "komşunuzum");
  await click("Check");
  await click("Quiet alternative");
  const tr = "Merhaba, ben Ece. Yeni komşunuzum.";
  await p.fill("textarea", tr);
  await click("Check");
  await p.getByText("Recall without the model").waitFor();
  const recall = p.getByLabel("Your answer");
  await recall.fill("Merhaba, adım Ece. Yeni komşunuzum.");
  await expect(recall).toHaveValue("Merhaba, adım Ece. Yeni komşunuzum.");
  await click("Check");
  await expect(p.getByText("Try a new situation")).toBeVisible();
  await p.fill("textarea", "Ben Mert.");
  await p.getByText("Self-check").click();
  await expect(
    p.getByText("Merhaba, ben Mert. Yeni iş arkadaşınızım."),
  ).toBeVisible();
  await click("Save response");
  await p.getByText("Response saved for self-review.").waitFor();
  await p.getByText("Listen & respond").click();
  await click("Evet, ikinci kattayım.");
  await p.getByText("O zaman alt komşumuz sizsiniz!").waitFor();
  await click("Hayır, kardeşimi ziyarete geldim.");
  await p.getByText("Anladım, ona selam söyleyin.").waitFor();
  p.setDefaultTimeout(7000);
  await p.clock.setFixedTime(new Date(Date.now() + 8 * 86400000));
  await p.goto("/profile");
  await p.getByLabel("Replay day").selectOption("1");
  await p
    .getByLabel(/Greet the class/)
    .fill("Merhaba, ben Ada. Yeni öğretmeninizim.");
  await p.getByRole("button", { name: "Compare answers" }).click();
  await expect(p.getByText(/1 . 1 delayed attempts/)).toBeVisible();
  await p.reload();
  await expect(p.getByLabel("Replay day")).toHaveValue("1");
  await expect(p.getByText("Compare my answers")).toBeVisible();
  await expect(p.getByRole("button", { name: "Compare answers" })).toHaveCount(
    0,
  );
  await p.goto("/learn");
  await click("Remove A1-1");
  await p.getByRole("button", { name: "Download A1-1", exact: true }).waitFor();
  await p.goto("/unit/A1-1");
  await expect(p.getByRole("alert")).toBeVisible();
});
test("every unit opens and every target loads", async ({ page: p }) => {
  // All 46 units and 138 lesson screens in one browser context.
  test.setTimeout(190000);
  p.setDefaultTimeout(7000);
  for (const u of catalog) {
    await p.goto("/unit/" + u.id);
    await p.getByText("Discover the phrase").waitFor();
    for (const [i, t] of u.topics.entries()) {
      await p.getByText("Lesson " + (i + 1), { exact: true }).click();
      await expect(p.locator("h2[lang=tr]").first()).toContainText(t);
      await expect(p.locator("p[lang=ar]").first()).toBeVisible();
      await p.getByText(/In context/).click();
      await expect(p.locator("details[open] div[lang=tr] p")).toHaveCount(2);
      await p.getByText(/In context/).click();
    }
  }
});

test("offline controls request persistence only on demand and handle refusal", async ({
  page,
}) => {
  await page.addInitScript(() => {
    let requests = 0;
    // Hold one mock for the page lifetime, even if WebKit releases its native wrapper.
    Object.defineProperty(navigator, "storage", {
      value: {
        estimate: async () => ({ quota: 8 * 1048576, usage: 3 * 1048576 }),
        persisted: async () => false,
        persist: async () => ++requests > 1,
      },
    });
  });
  await page.goto("/learn");
  await page.getByText("Draft course · offline access").click();
  await expect(
    page.getByText("Estimated browser space remaining · 5 MiB"),
  ).toBeVisible();
  const request = page.getByRole("button", {
    name: "Request persistent storage",
  });
  await request.click();
  await expect(page.getByText(/did not grant persistent/)).toBeVisible();
  await request.press("Enter");
  await expect(page.getByText(/Persistent storage enabled/)).toBeVisible();
  await expect(request).toHaveCount(0);
});

test("translated course search reaches the same unit", async ({ page }) => {
  for (const [lang, term] of [
    ["ar", "التعارف"],
    ["tr", "Tanışma"],
  ]) {
    await page.goto("/profile");
    await page.getByText(/Study preferences|تفضيلات الدراسة/).click();
    await page.getByLabel(/^Language|^اللغة/).selectOption(lang);
    await expect(page.locator("main")).toHaveAttribute("lang", lang);
    await page.goto("/learn");
    await expect(page.locator("main")).toHaveAttribute("lang", lang);
    await page.getByRole("searchbox").fill(term);
    const unit = page.locator('.chapter a[href="/unit/A1-1"]');
    await expect(unit).toContainText(term);
    await unit.click();
    await expect(page.getByText("A1-1 · " + term)).toBeVisible();
    await expect(page.locator("h2[lang=tr]").first()).toContainText("Merhaba");
  }
});
