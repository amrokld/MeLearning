import { test, expect } from "@playwright/test";
import messages from "./interface.json" with { type: "json" };
import prompts from "./lessonLanguage.json" with { type: "json" };

for (const [index, lang] of ["ar", "tr"].entries()) {
  test(
    "offline A2 transfer and saved completion in " + lang,
    async ({ page, context }) => {
      test.setTimeout(65000);
      page.setDefaultTimeout(12000);
      const ui = (key: keyof typeof messages) => messages[key][index];
      const button = (name: string) =>
        page.getByRole("button", { name, exact: true });
      await page.goto("/profile");
      await page.evaluate(async () => {
        await navigator.serviceWorker.ready;
      });
      await page.getByText(/Study preferences/).click();
      await page.getByLabel(/^Language/).selectOption(lang);
      await expect(page.locator("main")).toHaveAttribute("lang", lang);
      await page.locator('nav a[href="/learn"]').click();
      await button(ui("Download") + " A2-14").click();
      await expect(button(ui("Remove") + " A2-14")).toBeVisible();
      await context.setOffline(true);
      await page.goto("/unit/A2-14");
      await expect(page.locator("main")).toHaveAttribute("lang", lang);
      await button(ui("Start practice")).click();
      await page
        .getByRole("button", { name: /May I call you back later/ })
        .click();
      await button("Sizi").click();
      await expect(
        page.getByRole("heading", { name: ui("Put the chunks in order") }),
      ).toBeVisible();
      for (const chunk of ["Sizi", "daha sonra arayabilir", "miyim?"])
        await button(chunk).click();
      await expect(page.locator('section[lang="tr"]')).toHaveText(
        "Sizi daha sonra arayabilir miyim?",
      );
      const check = button(ui("Check"));
      await check.click();
      const answer = page.getByLabel(ui("Your answer"), { exact: true });
      await expect(answer).toHaveAttribute("dir", "ltr");
      await answer.fill("Sizi");
      await check.click();
      await button(ui("Quiet alternative")).click();
      await answer.fill("Sizi daha sonra arayabilir miyim?");
      await check.click();
      await page
        .getByRole("heading", { name: ui("Recall without the model") })
        .waitFor();
      await answer.fill("Sizi daha sonra arayabilir miyim?");
      await check.click();
      await expect(
        page.getByText(prompts["Ask to call a friend tonight."][index], {
          exact: true,
        }),
      ).toBeVisible();
      await answer.fill("Seni bu akşam arayabilir miyim?");
      await button(ui("Save response")).click();
      await expect(
        page.getByText(ui("Response saved for self-review.")),
      ).toBeVisible();
      await page.reload();
      await expect(button(ui("Lesson") + " 1 ✓")).toBeVisible();
    },
  );
}
