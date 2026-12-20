import { test, expect } from "@playwright/test";
import catalog from "./catalog.json" with { type: "json" };
import { previousStorageKey, courseCache } from "./identity";
test("MeLearning appears in install metadata, page titles and exports", async ({
  page: p,
}) => {
  await p.goto("/cards");
  await expect(p.locator("header strong")).toHaveText("MeLearning");
  await expect(p).toHaveTitle("Cards · MeLearning");
  const manifest = await p.evaluate(async () =>
    (
      await fetch(
        document.querySelector<HTMLLinkElement>('link[rel="manifest"]')!.href,
      )
    ).json(),
  );
  expect(manifest).toMatchObject({
    name: "MeLearning",
    short_name: "MeLearning",
    id: "/",
  });
  await p.getByText("Import & export CSV").click();
  const csv = p.waitForEvent("download");
  await p.getByText("Export CSV", { exact: true }).click();
  expect((await csv).suggestedFilename()).toBe("MeLearning.csv");
  await p.goto("/profile");
  const json = p.waitForEvent("download");
  await p.getByText("Export backup").click();
  expect((await json).suggestedFilename()).toBe("MeLearning.json");
  await p.goto("/unit/A1-1");
  await expect(p).toHaveTitle(/^A1-1.*MeLearning$/);
});
test("existing guest profile and offline downloads survive renaming", async ({
  page: p,
  context,
}) => {
  await p.goto("/mark.svg");
  await p.evaluate(
    async ({ old }) => {
      await new Promise<void>((resolve, reject) => {
        const request = indexedDB.open(old, 10);
        request.onupgradeneeded = () => {
          const db = request.result;
          db.createObjectStore("state", { keyPath: "id" }).put({
            id: 1,
            labRoot: "park",
            labDraft: "Test draft",
          });
          db.createObjectStore("events", {
            keyPath: "seq",
            autoIncrement: true,
          }).createIndex("uuid", "uuid", { unique: true });
        };
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          request.result.close();
          resolve();
        };
      });
    },
    { old: previousStorageKey, unit: catalog[0] },
  );
  await p.goto("/lab");
  await p.getByLabel("Turkish answer").waitFor();
  await p.evaluate(
    async ({ old, unit }) => {
      await navigator.serviceWorker.ready;
      const cache = await caches.open(old + "-course-v1");
      for (const path of [unit.url, ...unit.clips])
        await cache.put(path, await fetch(path, { credentials: "omit" }));
      if ((await cache.keys()).length !== 5) throw Error("Fixture incomplete");
    },
    { old: previousStorageKey, unit: catalog[0] },
  );
  await p.goto("/lab");
  await expect(p.getByLabel("Turkish answer")).toHaveValue("Test draft");
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  expect(
    await p.evaluate(
      async (name) => (await (await caches.open(name)).keys()).length,
      courseCache,
    ),
  ).toBe(5);
  await context.setOffline(true);
  await p.getByLabel("Turkish answer").fill("Updated draft");
  await p.goto("/profile");
  await p.getByRole("button", { name: "Dark theme", exact: true }).click();
  await expect(p.locator("html")).toHaveClass("dark");
  await p.goto("/unit/A1-1");
  await expect(p.getByText("Discover the phrase")).toBeVisible();
  await p.goto("/lab");
  await expect(p.getByLabel("Turkish answer")).toHaveValue("Updated draft");
  await p.goto("/learn");
  await p.getByRole("button", { name: "Remove A1-1", exact: true }).click();
  await p.getByRole("button", { name: "Download A1-1", exact: true }).waitFor();
  await p.reload();
  await expect(
    p.getByRole("button", { name: "Download A1-1", exact: true }),
  ).toBeVisible();
});
