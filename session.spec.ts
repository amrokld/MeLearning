import { test, expect } from "@playwright/test";
test("distinct attempts update the shared calendar offline without navigation credit", async ({
  page: p,
  context,
}) => {
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.goto("/lab");
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  const count = p.locator(".streakLink span").first();
  await expect(count).toHaveText("0");
  await context.setOffline(true);
  for (const [word, answer] of [
    ["ev", "evdeyim"],
    ["ev", "evdeyim"],
    ["park", "parktayım"],
    ["iş", "işteyim"],
  ]) {
    await p.getByRole("button", { name: word, exact: true }).click();
    await p.getByLabel("Turkish answer").fill(answer);
    await p.getByText("Predict", { exact: true }).click();
    await expect(
      p.getByText("Correct · " + answer, { exact: true }),
    ).toBeVisible();
    await expect(count).toHaveText(word === "iş" ? "1" : "0");
  }
  await expect(count).toHaveCSS("animation-name", "none");
  await p.locator(".streakLink").click();
  await expect(p.locator("#progress")).toBeInViewport();
  await expect(p.getByText("Independent attempts by topic")).toBeVisible();
  await expect(p.locator(".totals strong").first()).toHaveText("1");
  await p.reload();
  await expect(count).toHaveText("1");
  await expect(count).toHaveAttribute("data-pulse", "false");
});
test("failed session commits stay on Today and retry without granting a streak", async ({
  page: p,
}) => {
  await p.goto("/today");
  const start = p.locator(".daily button.go");
  await expect(start).toBeEnabled();
  await p.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...args) {
      if (this.name === "state") {
        IDBObjectStore.prototype.put = put;
        throw new DOMException("Full", "QuotaExceededError");
      }
      return put.apply(this, args);
    };
  });
  await start.click();
  await expect(p.getByRole("alert")).toContainText("Save failed");
  await expect(p).toHaveURL(/today$/);
  await start.click();
  await p.waitForURL("**/cards");
  await p.locator(".sessionReturn").click();
  await p.getByText("Next activity", { exact: true }).click();
  await expect(p.locator(".daily")).toContainText(
    "Moved on without an attempt",
  );
  await p.getByText("Finish early").click();
  await expect(p.locator(".recap")).toContainText("0 skipped");
  await expect(p.locator(".streakLink span").first()).toHaveText("0");
});

test("repeated supported errors open a targeted drill with a delayed fourth cue", async ({
  page: p,
}) => {
  await p.goto("/grammar/place");
  await p.getByRole("button", { name: "park", exact: true }).click();
  const answer = p.getByLabel("Your answer");
  const check = p.getByRole("button", { name: "Check", exact: true });
  for (const text of ["parkda", "parkda"]) {
    await answer.fill(text);
    await check.click();
    await expect(p.getByText(/voiceless consonant such as k/)).toBeVisible();
  }
  await expect(p.getByText(/2 past attempts/)).toBeVisible();
  await p.goto("/today");
  await expect(p.locator(".daily")).toContainText("Revisit a difficult form");
  await p.getByText("Weak areas", { exact: true }).click();
  await p.getByText("Three short challenges").click();
  await p.getByText("Turkish keyboard").click();
  await answer.fill("i");
  await answer.evaluate((e: HTMLTextAreaElement) => e.setSelectionRange(0, 0));
  await p.getByRole("button", { name: "ç", exact: true }).click();
  await expect(answer).toHaveValue("çi");
  for (const text of ["istasyonda", "markette", "otelde"]) {
    await answer.fill(text);
    await check.click();
    if (text !== "otelde") await expect(answer).toHaveValue("");
  }
  await expect(p.getByText(/Try again without hints/)).toBeVisible();
  await p.clock.setFixedTime(new Date(Date.now() + 2 * 86400000));
  await p.reload();
  await answer.fill("plajda");
  await check.click();
  await expect(p.getByText("✓ Match")).toBeVisible();
});

test("hotel listening, independent comparison and reusable phrase", async ({
  page: p,
}) => {
  await p.goto("/practice");
  await p.getByLabel("Listen first").check();
  await p.getByRole("button", { name: /Hotel reception/ }).click();
  await expect(
    p.getByText("Hoş geldiniz. Rezervasyonunuz var mı?"),
  ).toHaveCount(0);
  await p.getByText("Show transcript", { exact: true }).click();
  await expect(
    p.getByText("Hoş geldiniz. Rezervasyonunuz var mı?"),
  ).toBeVisible();
  await expect(
    p.getByText("Welcome. Do you have a reservation?"),
  ).toBeVisible();
  await p.getByText("Shadow this line").click();
  await expect(p.getByText(/record yourself and compare/)).toBeVisible();
  for (const phrase of [
    "Evet, adım Deniz Kaya.",
    "Hayır, tek kişiyim. Sessiz bir oda istiyorum.",
    "Başka bir oda var mı?",
  ]) {
    await p.getByLabel("What would you say?").fill(phrase);
    await p.getByText("Compare replies").click();
    await p.getByRole("button", { name: phrase, exact: true }).click();
    await expect(
      p.getByRole("button", { name: phrase, exact: true }),
    ).toHaveCount(0);
  }
  const save = p
    .getByRole("button", { name: "Save phrase", exact: true })
    .first();
  await save.click();
  await expect(p.getByText(/Saved · Hoş geldiniz/)).toBeVisible();
  await save.click();
  await expect(p.getByText("Already in Cards")).toBeVisible();
});
