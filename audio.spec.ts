import { test, expect } from "@playwright/test";
test("offline play, slow replay, quiet controls and denied microphone", async ({
  page: p,
  context,
}) => {
  p.setDefaultTimeout(9000);
  await p.addInitScript(() => {
    const old = window.Audio;
    Object.defineProperty(window, "speechSynthesis", { value: undefined });
    Object.defineProperty(navigator, "mediaDevices", {
      value: {
        getUserMedia: async () => {
          document.body.dataset.mic = "requested";
          throw new DOMException("Denied", "NotAllowedError");
        },
      },
    });
    window.Audio = class extends old {
      constructor(src?: string) {
        super(src);
        this.onplaying = () => {
          document.body.dataset.rate = String(this.playbackRate);
        };
      }
    } as typeof Audio;
  });
  await p.goto("/");
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await context.setOffline(true);
  await p.reload();
  await p.getByRole("button", { name: "Listen", exact: true }).click();
  await expect(p.locator("body")).toHaveAttribute("data-rate", "1");
  await p.getByText("Slow", { exact: true }).click();
  await expect(p.locator("body")).toHaveAttribute("data-rate", "0.7");
  await p.getByText("Aloud").click();
  await expect(p.locator("body")).not.toHaveAttribute("data-mic", "requested");
  await p.getByText("Record my voice").click();
  await expect(p.getByText(/unavailable.*/).last()).toBeVisible();
  await p.goto("/profile");
  await p.getByRole("button", { name: "Sound", exact: true }).click();
  await expect(
    p.getByRole("button", { name: "Sound", exact: true }),
  ).toHaveAttribute("aria-pressed", "false");
  await p.waitForTimeout(300);
  await p.goto("/");
  await expect(p.getByText("Aloud")).toBeVisible();
  await expect(
    p.getByRole("button", { name: "Listen", exact: true }),
  ).toHaveCount(0);
});
import voices from "./voices.json" with { type: "json" };
import catalog from "./catalog.json" with { type: "json" };
test("all 288 clips load, verify waveform when Web Audio is available", async ({
  page,
}) => {
  test.setTimeout(120000);
  await page.goto("/");
  const count = await page.evaluate(
    async ({ catalog, voices }) => {
      const ctx =
        typeof OfflineAudioContext === "function"
          ? new OfflineAudioContext(1, 22050, 22050)
          : null;
      let n = 0;
      const clip = new Audio();
      async function check(url: string) {
        const b = await (await fetch(url)).arrayBuffer();
        if (!ctx) {
          const src = url;
          try {
            await new Promise<void>((resolve, reject) => {
              clip.onloadedmetadata = () =>
                clip.duration > 0.2
                  ? resolve()
                  : reject(Error("short clip " + n));
              clip.onerror = () => reject(Error("bad clip " + n));
              clip.preload = "auto";
              clip.src = src;
            });
          } finally {
            clip.removeAttribute("src");
            clip.onloadedmetadata = null;
            clip.onerror = null;
          }
          n++;
          return;
        }
        const data = await ctx.decodeAudioData(b);
        if (
          data.duration < 0.2 ||
          !data.getChannelData(0).some((x) => Math.abs(x) > 0.01)
        )
          throw Error("Empty audio " + n);
        n++;
      }
      for (const h of Object.values(voices.starter))
        await check("/voice/" + h + ".mp3");
      for (const u of catalog) {
        const pack = await (await fetch(u.url)).json();
        for (const t of [
          ...pack.lessons.map((l: { tr: string }) => l.tr),
          pack.dialogue[0],
        ])
          await check(pack.audio[t]);
      }
      return n;
    },
    { catalog, voices },
  );
  expect(count).toBe(288);
});
test("synthetic tone round trip or unsupported recorder fallback", async ({
  page: p,
}) => {
  await p.addInitScript(() => {
    Object.defineProperty(navigator, "mediaDevices", {
      value: {
        getUserMedia: async () => {
          const c = new AudioContext(),
            osc = c.createOscillator(),
            out = c.createMediaStreamDestination();
          osc.connect(out);
          osc.start();
          await c.resume();
          const t = out.stream.getAudioTracks()[0],
            stop = t.stop.bind(t);
          t.stop = () => {
            stop();
            document.body.dataset.track = t.readyState;
            void c.close();
          };
          return out.stream;
        },
      },
    });
  });
  await p.goto("/");
  await p.getByText("Aloud").click();
  await p.getByText("Record my voice").click();
  if (
    !(await p.evaluate(
      () =>
        typeof MediaRecorder === "function" &&
        typeof AudioContext === "function",
    ))
  ) {
    await expect(p.getByText(/unavailable/).last()).toBeVisible();
    await p.getByText("Type", { exact: true }).click();
    await expect(p.locator("textarea")).toBeVisible();
    return;
  }
  await p.getByText("Stop recording").waitFor();
  await p.waitForTimeout(1000);
  await p.getByText("Stop recording").click();
  await expect(p.locator("body")).toHaveAttribute("data-track", "ended");
  await p.locator("audio").evaluate(async (a) => {
    await (a as HTMLAudioElement).play();
  });
  await p.getByText("Delete recording").click();
  await expect(p.locator("audio")).toHaveCount(0);
});
test("unit MP3s remain playable after an offline restart", async ({
  page,
  context,
}) => {
  await page.addInitScript(() => {
    const Original = window.Audio;
    Object.defineProperty(window, "speechSynthesis", { value: undefined });
    window.Audio = class extends Original {
      constructor(src?: string) {
        super(src);
        this.onplaying = () => (document.body.dataset.played = this.src);
      }
    } as typeof Audio;
  });
  await page.goto("/unit/A1-1");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.getByText("Start practice").waitFor();
  await context.setOffline(true);
  await page.reload();
  await page
    .getByRole("button", { name: "Listen", exact: true })
    .first()
    .click();
  await expect(page.locator("body")).toHaveAttribute(
    "data-played",
    /course.*mp3/,
  );
});
