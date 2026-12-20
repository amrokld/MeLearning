import { test, expect, type Page } from "@playwright/test";
test("email, interrupted guest import, retry, fresh restore and isolation", async ({
  browser,
}) => {
  test.skip(
    !(globalThis as { process?: { env: { MOCK_AUTH?: string } } }).process?.env
      .MOCK_AUTH,
    "Build with the test endpoint before running",
  );
  test.setTimeout(60000);
  const rows = new Map<string, Record<string, unknown>>();
  let reject = true;
  const batches: string[][] = [];
  async function open() {
    const page = await browser.newPage({
      serviceWorkers: "block",
      baseURL: "http://localhost:4173",
    });
    page.setDefaultTimeout(8000);
    await page.route("https://**/*", (route) => route.abort());
    await page.route("**/api/test/**", async (route) => {
      const r = route.request(),
        path = new URL(r.url()),
        body = r.postDataJSON() ?? {};

      const id = body.email === "two@example.org" ? "two" : "one";
      const user = {
        id,
        email: body.email,
        role: "authenticated",
        aud: "authenticated",
        app_metadata: {},
        user_metadata: {},
        created_at: new Date().toISOString(),
      };
      const token = (r.headers().authorization ?? "").split(" ").at(-1);
      const respond = (json: unknown, status = 200) =>
        route.fulfill({
          json,
          status,
          headers: {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Expose-Headers": "*",
          },
        });
      if (path.pathname.endsWith("/otp")) return respond({});
      if (path.pathname.endsWith("/verify"))
        return respond({
          access_token: id,
          refresh_token: "mock",
          expires_in: 3600,
          token_type: "bearer",
          user,
        });
      if (path.pathname.endsWith("/append_owned")) {
        if (token !== body.expected) return respond({}, 403);
        const ids = body.batch.map((e: Record<string, unknown>) => {
          const k = token + "-" + e.id;
          if (!rows.has(k))
            rows.set(k, {
              ...e,
              owner: token,
              position: rows.size + 1,
              received: new Date().toISOString(),
            });
          return e.id;
        });
        batches.push(ids);
        if (reject) return respond({ message: "ack lost" }, 400);
        return respond(ids);
      }
      if (path.pathname.endsWith("/study_events"))
        return respond(
          [...rows.values()].filter(
            (x) =>
              x.owner === token &&
              Number(x.position) >
                Number(path.searchParams.get("position")?.slice(3)),
          ),
        );
      return respond({}, 400);
    });
    return page;
  }
  async function login(p: Page, email = "one@example.org") {
    await p.goto("/profile");
    await p.getByLabel("Email", { exact: true }).fill(email);
    await p.getByText("Send sign-in code").click();
    await p.getByLabel("Email code").fill("123456");
    await p.getByText("Verify code").click();
    await p.getByText(/Synced ·/).waitFor();
  }
  const first = await open();
  await first.goto("/lab");
  for (const [word, answer] of [
    ["ev", "evdeyim"],
    ["park", "parktayım"],
    ["iş", "işteyim"],
  ]) {
    await first.getByRole("button", { name: word, exact: true }).click();
    await first.getByLabel("Turkish answer").fill(answer);
    await first.getByText("Predict", { exact: true }).click();
    await expect(
      first.getByText("Correct · " + answer, { exact: true }),
    ).toBeVisible();
  }
  await expect(first.locator(".streakLink span").first()).toHaveText("1");
  await first.goto("/cards");
  await first.getByPlaceholder("Turkish phrase").fill("Bugün müsait misiniz?");
  await first.getByPlaceholder("Situation or guess").fill("Guest phrase");
  await first.getByText("Save card").click();
  await expect(first.getByPlaceholder("Turkish phrase")).toHaveValue("");
  await login(first);
  await expect(first.locator(".streakLink span").first()).toHaveText("0");
  await first.getByText("Review guest progress").click();
  await first.getByText("Merge this guest history").click();
  await first.getByText(/Sync failed/).waitFor();
  const count = rows.size;
  expect(count).toBe(6);
  reject = false;
  await first.reload();
  await first.getByText(/Synced ·/).waitFor();
  expect(batches.at(-2)).toEqual(batches[0]);
  expect(batches.at(-1)).toHaveLength(1);
  expect(rows.size).toBe(count + 1);
  await first.goto("/grammar/booklocative");
  const star = (page: Page) => page.getByRole("button", { name: /Bookmark/ });
  await star(first).click();
  await expect(star(first)).toHaveAttribute("aria-pressed", "true");
  await first.getByText("Notes and mistakes", { exact: true }).click();
  const memo = (page: Page) =>
    page.locator("article > details textarea").last();
  await memo(first).fill("Private grammar note");
  await first.getByRole("button", { name: "Save note" }).click();
  await expect.poll(() => rows.size).toBeGreaterThanOrEqual(count + 2);
  const fresh = await open();
  await login(fresh);
  await expect(fresh.locator(".streakLink span").first()).toHaveText("1");
  await fresh.goto("/grammar/booklocative");
  await expect(star(fresh)).toHaveAttribute("aria-pressed", "true");
  await fresh.getByText("Notes and mistakes", { exact: true }).click();
  await expect(memo(fresh)).toHaveValue("Private grammar note");
  await fresh.goto("/cards");
  await fresh.getByText("Reveal", { exact: true }).click();
  await fresh.getByText("Good ·").click();
  await expect(fresh.getByText("Guest phrase")).toBeVisible();
  const other = await open();
  await login(other, "two@example.org");
  await expect(other.locator(".streakLink span").first()).toHaveText("0");
  await other.goto("/grammar/booklocative");
  await expect(star(other)).toHaveAttribute("aria-pressed", "false");
  await other.getByText("Notes and mistakes", { exact: true }).click();
  await expect(memo(other)).toHaveValue("");
  await other.goto("/cards");
  await other.getByText("Reveal", { exact: true }).click();
  await other.getByText("Good ·").click();
  await expect(other.getByText("All caught up.")).toBeVisible();
  for (const page of [first, fresh, other]) await page.close();
});
