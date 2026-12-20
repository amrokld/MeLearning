import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
test("roadmap search, saved notes, independent recall and offline reload", async ({
  page: p,
  context,
}) => {
  test.setTimeout(85000);
  p.setDefaultTimeout(12000);
  await p.goto("/grammar");
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  const search = p.getByRole("searchbox", { name: "Search grammar" });
  const topic = p.locator('aside a[href="/grammar/booklocative"]');
  for (const q of [
    "locative",
    "Bulunma hâli",
    "İsmin -de hâli",
    "-da",
    "-de",
    "حالة المكان",
  ]) {
    await search.fill(q);
    await expect(topic).toBeVisible();
  }
  await topic.click();
  await expect(p.locator(".bookhero")).toContainText("Bulunma hâli");
  const star = p.getByRole("button", { name: /Bookmark/ });
  await star.click();
  await expect(star).toHaveAttribute("aria-pressed", "true");
  await p.getByText("Notes and mistakes", { exact: true }).click();
  await p.locator("article > details textarea").last().fill("At a place");
  await p.getByRole("button", { name: "Save note" }).click();
  await expect(p.getByRole("button", { name: "Save note" })).toBeDisabled();
  const work = p.locator(".bookwork");
  await work.getByRole("button", { name: /Supply the missing part/ }).click();
  await work.locator("textarea").fill("sınıfda");
  await work.getByRole("button", { name: "Check", exact: true }).click();
  await expect(work.getByRole("status")).toContainText("voiceless f");
  await work.getByRole("button", { name: "Translate from memory" }).click();
  await expect(work).toContainText("I am at school.");
  await expect(work).not.toContainText("Okuldayım.");
  const answer = work.locator("textarea");
  await answer.fill("Okul");
  await p.getByRole("button", { name: /Bookmark/ }).click();
  await expect(star).toHaveAttribute("aria-pressed", "false");
  await context.setOffline(true);
  await p.reload();
  await expect(answer).toHaveValue("Okul");
  await answer.fill("Ben okuldayım!");
  await work.getByRole("button", { name: "Check", exact: true }).click();
  await expect(work.getByRole("status")).toContainText("✓");
  await expect(p.locator(".bookhero")).toContainText(
    "Demonstrated independently",
  );
  await p.reload();
  await expect(p.locator(".bookhero")).toContainText(
    "Demonstrated independently",
  );
  await p.getByText("Notes and mistakes", { exact: true }).click();
  await expect(p.locator("article > details textarea").last()).toHaveValue(
    "At a place",
  );
  const card = p.locator(".bookexample").first();
  await card.locator("summary").click();
  await card.getByRole("button", { name: "Add to I Learn" }).click();
  await expect(card).toContainText("Saved");
  await p.locator('article > a[href="/grammar/bookfrom"]').first().click();
  await expect(p.locator(".bookhero")).toContainText("Ayrılma");
});
test("morphology lab and sentence builder on a small phone", async ({
  page: p,
}) => {
  test.setTimeout(60000);
  await p.setViewportSize({ width: 320, height: 700 });
  await p.goto("/grammar");
  const lab = p.locator(".labbook");
  await lab.locator(":scope > summary").click();
  await lab.getByText(/Suffix builder/).click();
  await lab.getByRole("button", { name: "Plural", exact: true }).click();
  await lab.getByRole("button", { name: "Our", exact: true }).click();
  await expect(lab).toContainText("evlerimizden");
  await lab.getByText(/Verb lab/).click();
  await lab.getByLabel(/^Verb/).selectOption("1");
  await lab.getByLabel(/^Tense/).selectOption("3");
  await expect(lab).toContainText("gideceğim");
  await lab.getByRole("button", { name: "Negative", exact: true }).click();
  await lab.getByRole("button", { name: "Question", exact: true }).click();
  await expect(lab).toContainText("gitmeyecek miyim?");
  for (const text of [
    "ben",
    "şimdi",
    "evde",
    "bir mektup",
    "yazmıyor",
    "muyum?",
  ])
    await lab
      .locator(".bookbuttons")
      .getByRole("button", { name: text, exact: true })
      .click();
  await expect(lab.getByRole("status")).toContainText("Neutral order");
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
});
test("grammar navigation, accessibility, mixed direction, and desktop clearance", async ({
  page: p,
}) => {
  test.setTimeout(95000);
  await p.setViewportSize({ width: 1366, height: 850 });
  await p.goto("/grammar");
  const aside = p.locator(".grammarbook aside");
  await aside.getByRole("button", { name: "C2" }).click();
  const [rail, sidebar] = await Promise.all([
    p.locator("nav").boundingBox(),
    aside.boundingBox(),
  ]);
  expect(rail!.x + rail!.width).toBeLessThanOrEqual(sidebar!.x);
  await aside.getByText(/Literary order/).click();
  await expect(p.locator(".bookhero")).toContainText("Edebî");
  await p.getByLabel("Explanation preference").selectOption("ar");
  await expect(p.locator("article > p[lang=ar]").first()).toHaveAttribute(
    "dir",
    "rtl",
  );
  await expect(p.locator(".bookexample h3").first()).toHaveAttribute(
    "dir",
    "ltr",
  );
  for (const width of [375, 430, 768]) {
    await p.setViewportSize({ width, height: 844 });
    expect(
      await p.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
  for (const theme of ["light", "dark"]) {
    const back = p.url();
    await p.goto("/profile");
    const toggle = p.locator(".preferences .toggle").first();
    if (
      (await toggle.getAttribute("aria-pressed")) !== String(theme === "dark")
    )
      await toggle.click();
    await expect(toggle).toHaveAttribute(
      "aria-pressed",
      String(theme === "dark"),
    );
    await p.goto(back);
    await expect(p.locator("html")).toHaveClass(theme === "dark" ? "dark" : "");
    const result = await new AxeBuilder({ page: p })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(result.violations.map((v) => [v.id, v.nodes[0].target])).toEqual([]);
  }
});
