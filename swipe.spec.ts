import { test, expect, type Page } from "@playwright/test";
async function drag(p: Page, x: number, y = 0) {
  const box = (await p.locator(".moving").boundingBox())!;
  expect(box.y).toBeGreaterThanOrEqual(0);
  const a = box.x + box.width / 2,
    b = box.y + 50;
  await p.mouse.move(a, b);
  await p.mouse.down();
  await p.mouse.move(a + x, b + y, { steps: 8 });
  await p.mouse.up();
}
const folder = (p: Page) => p.locator(".modes button").last();
async function saved(p: Page) {
  return p.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((res, rej) => {
      const r = indexedDB.open("MeLearning");
      r.onsuccess = () => res(r.result);
      r.onerror = rej;
    });
    const cards = await new Promise<{ reviews: { g: number }[] }[]>(
      (res, rej) => {
        const r = db.transaction("state").objectStore("state").get(1);
        r.onsuccess = () => res(r.result.cards);
        r.onerror = rej;
      },
    );
    db.close();
    return cards;
  });
}
test("physical swipes, vertical cancellation, undo and revision-only replay", async ({
  page: p,
  context,
}) => {
  p.setDefaultTimeout(8000);
  await p.goto("/cards");
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await p.getByText("Reveal", { exact: true }).click();
  await expect(p.locator(".grades")).toBeVisible();
  await drag(p, 20);
  await drag(p, 105, 150);
  await expect(p.locator(".grades")).toBeVisible();
  await drag(p, 122);
  await expect(folder(p)).toContainText("1");
  await expect(p.getByText("All caught up.")).toBeVisible();
  await p.getByText("Undo", { exact: true }).click();
  await expect(folder(p)).toContainText("0");
  await drag(p, -125);
  await expect(p.getByText("Marked as known")).toBeVisible();
  expect((await saved(p))[0].reviews.map((x) => x.g)).toEqual([1, 1, 3]);
  await p.getByText("Undo", { exact: true }).click();
  await p.locator(".votes").getByText("I learn").click();
  await expect(folder(p)).toContainText("1");
  await context.setOffline(true);
  await p.reload();
  await folder(p).click();
  const before = await saved(p);
  await p.getByText("Start revision").click();
  await p.getByText("Reveal", { exact: true }).click();
  await expect(p.locator(".grades")).toHaveCount(0);
  await drag(p, 121);
  await p.getByText(/Retry difficult cards/).click();
  await drag(p, -121);
  await expect(p.getByText("Revision complete")).toBeVisible();
  expect(await saved(p)).toEqual(before);
  await p.getByText("Back to folder").click();
  await p.getByText("Remove", { exact: true }).click();
  await expect(folder(p)).toContainText("0");
  expect((await saved(p))[0].reviews).toEqual(before[0].reviews);
});
test("custom cards, reduced motion, persistent deck and folder", async ({
  page: p,
}, info) => {
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.goto("/cards");
  await p.getByRole("button", { name: /New/ }).click();
  await p.getByLabel("Front · prompt").fill("A window");
  await p.getByLabel("Back · Turkish").fill("Pencere");
  await p.locator(".customNote input[name=deck]").fill("House");
  await p.getByLabel("Also save in I learn").check();
  await p.screenshot({
    path: info.outputPath("new-card.png"),
    animations: "disabled",
  });
  await p.getByText("Create card").click();
  await p.getByText("Start revision").waitFor();
  await p.screenshot({
    path: info.outputPath("learn-folder.png"),
    animations: "disabled",
  });
  await p.getByText("Start revision").click();
  await expect(p.locator(".paper")).toContainText("House");
  await p.getByText("Reveal", { exact: true }).click();
  await expect(p.locator(".unfold")).toContainText("Pencere");
  await p.locator(".votes").getByText("I know").click();
  await p.getByText("Revision complete").waitFor();
  await p.reload();
  await p.locator(".votes").getByText("I know").click();
  await expect(p.locator(".paper")).toContainText("A window");
  await drag(p, 120);
  await expect(p.getByText("All caught up.")).toBeVisible();
  await expect(folder(p)).toContainText("1");
  await folder(p).click();
  await p.getByText("A window", { exact: true }).first().click();
  await expect(p.locator(".paper")).toContainText("House");
});
test("keyboard decisions and touch pointers follow physical direction", async ({
  page: p,
}) => {
  await p.goto("/cards");
  const sheet = p.locator(".moving");
  await sheet.getByText("Reveal", { exact: true }).focus();
  await p.keyboard.press("ArrowLeft");
  await expect(p.getByText("Marked as known")).toBeVisible();
  await p.getByText("Undo", { exact: true }).click();
  await expect(sheet).toBeVisible();
  await sheet.evaluate((el) => {
    const rect = el.getBoundingClientRect();
    const send = (event: string, x: number) =>
      el.dispatchEvent(
        new PointerEvent(event, {
          bubbles: true,
          pointerType: "touch",
          pointerId: 11,
          isPrimary: true,
          clientX: x,
          clientY: rect.top + 50,
        }),
      );
    send("pointerdown", 10);
    send("pointerup", 145);
  });
  await expect(folder(p)).toContainText("0");
});
