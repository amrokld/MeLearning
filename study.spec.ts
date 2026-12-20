import { test, expect } from "@playwright/test";
import catalog from "./catalog.json" with { type: "json" };
import { courseCache } from "./identity";
test("grammar answers, guided contrast, vocabulary saving and offline dictation", async ({
  page: p,
  context,
}) => {
  await p.goto("/learn");
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await p.getByRole("button", { name: "Download A1-1", exact: true }).click();
  await p.getByRole("button", { name: "Remove A1-1", exact: true }).waitFor();
  await p.getByText(/Grammar Academy/).click();
  await p.getByText(/Where things are/).click();
  await p.getByRole("button", { name: "park", exact: true }).click();
  await p.getByLabel("Your answer").fill("parktan");
  await p.getByRole("button", { name: "ev", exact: true }).click();
  await p.getByLabel("Your answer").fill("evde");
  await p.getByRole("button", { name: "park", exact: true }).click();
  await expect(p.getByLabel("Your answer")).toHaveValue("parktan");
  await p.getByRole("button", { name: "Check", exact: true }).click();
  await expect(p.getByText(/Drop final n/)).toBeVisible();
  await p.getByLabel("Your answer").fill("Parkta!");
  await p.getByRole("button", { name: "Check", exact: true }).click();
  await expect(p.getByText("✓ Match")).toBeVisible();
  await p.goto("/vocabulary");
  await p.getByRole("searchbox").fill("في الحديقة");
  await p.locator(".row").filter({ hasText: "parkta" }).first().click();
  await p.getByText("Save to cards").first().click();
  await p.getByLabel("Personal note").first().fill("Outside");
  await p.getByRole("button", { name: "Add to I Learn" }).first().click();
  await p.getByText("Saved · parkta").first().waitFor();
  await p.reload();
  await p.getByLabel("Filter vocabulary").selectOption("I Learn");
  await expect(p.getByText("parkta", { exact: true })).toBeVisible();
  await context.setOffline(true);
  await p.goto("/listen");
  await p.getByLabel("Your answer").fill("Merhaba, ben Ece.");
  await expect(p.getByLabel("Your answer")).toBeFocused();
  await expect(p.getByLabel("Your answer")).toHaveValue("Merhaba, ben Ece.");
  await p.getByRole("button", { name: "Show transcript" }).click();
  await expect(p.getByText(/Further attempts/)).toBeVisible();
  await p.reload();
  await expect(p.getByLabel("Your answer")).toHaveValue("Merhaba, ben Ece.");
  await p.evaluate(
    async ({ name, url }) => {
      await (await caches.open(name)).delete(url);
    },
    { name: courseCache, url: catalog[0].clips[0] },
  );
  await p.goto("/learn");
  await expect(
    p.getByRole("button", { name: "Download A1-1", exact: true }),
  ).toBeVisible();
});
test("daily session survives interruption and skips without study credit", async ({
  page: p,
}) => {
  await p.goto("/today");
  await p.getByRole("button", { name: "15 min", exact: true }).click();
  await p.getByText("Start today’s session").click();
  await p.waitForURL("**/cards");
  await p.reload();
  await p.locator(".sessionReturn").click();
  await p.getByRole("button", { name: "Skip", exact: true }).click();
  await expect(p.locator(".daily small")).toContainText("2 /");
  await p.reload();
  await expect(p.locator(".daily small")).toContainText("2 /");
  await p.getByText("Finish early").click();
  await expect(p.locator(".daily")).toContainText("1 skipped");
  await expect(p.locator(".daily")).toContainText("0 independent");
});
test("malformed guest imports are rejected before any write", async ({
  page: p,
}) => {
  await p.goto("/profile");
  await p.locator("input[type=file]").setInputFiles("invalid-backup.json");
  await expect(p.getByRole("alert")).toContainText("No data changed");
  await expect(p.getByText("Restore backup")).toHaveCount(0);
});

test("small screens, language changes, both themes and five tabs", async ({
  page: p,
}) => {
  test.setTimeout(150000);
  await p.setViewportSize({ width: 320, height: 680 });
  for (const lang of ["en", "ar", "tr"]) {
    await p.goto("/profile");
    await p
      .getByText(/Study preferences|تفضيلات الدراسة|Çalışma tercihleri/)
      .click();
    await p.getByLabel(/Language|^اللغة|^Dil$/).selectOption(lang);
    await expect(p.locator("main")).toHaveAttribute("lang", lang);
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
      await expect(p.locator("html")).toHaveClass(
        theme === "dark" ? "dark" : "",
      );
      await expect(p.locator("html")).toHaveClass(
        theme === "dark" ? "dark" : "",
      );
      for (const path of [
        "today",
        "learn",
        "practice",
        "cards",
        "profile",
        "grammar/place",
        "vocabulary",
      ]) {
        await p.goto("/" + path);
        await p.locator("h1").first().waitFor();
        await expect(p.locator("main")).toHaveAttribute(
          "dir",
          lang === "ar" ? "rtl" : "ltr",
        );
        await expect(p.locator("nav a")).toHaveCount(5);
        await p.evaluate(async () => {
          await document.fonts.ready;
        });
        expect(
          await p.evaluate(() => document.documentElement.scrollWidth),
          path + " " + lang,
        ).toBeLessThanOrEqual(320);
      }
    }
  }
});

test("situational alternative unlocks a changed prompt after seven days", async ({
  page: p,
}) => {
  await p.goto("/grammar/place");
  await p.getByText("Use it in a situation").click();
  const block = p.locator("details").filter({ hasText: "Try a full sentence" });
  await block.getByLabel("Your answer").fill("Ben parktayım.");
  await block.getByRole("button", { name: "Check", exact: true }).click();
  await expect(block.getByText("✓ Match")).toBeVisible();
  await p.clock.setFixedTime(new Date(Date.now() + 8 * 86400000));
  await p.goto("/today");
  await expect(p.locator(".daily")).toContainText("Revisit a difficult form");
  await p.goto("/grammar/place");
  await expect(block).toContainText("One-week challenge");
  await expect(block.getByLabel("Your answer")).toHaveValue("");
  await block.getByLabel("Your answer").fill("Annem işte.");
  await block.getByRole("button", { name: "Check", exact: true }).click();
  await expect(block.getByText("✓ Match")).toBeVisible();
  await p.reload();
  await expect(p.getByText("One-week challenge")).toHaveCount(0);
});
