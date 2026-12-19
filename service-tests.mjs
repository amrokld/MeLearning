import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import test from "node:test";
import assert from "node:assert/strict";
import { allowed, localTime, scheduled } from "./reminders.mjs";
import { dispatch, safeEndpoint } from "./api/dispatch.mjs";
import tutor from "./api/tutor.mjs";
import remove from "./api/delete-account.mjs";
import { validReply } from "./server/common.mjs";
import * as webpush from "web-push";
test("quiet hours and local dates", () => {
  const now = new Date("2026-04-15T21:05Z");
  assert.deepEqual(localTime("Europe/Istanbul", now), {
    day: "2026-04-16",
    time: "00:05",
  });
  assert.equal(allowed("03:00", "22:00", "08:00"), false);
  const row = {
    zone: "Europe/Istanbul",
    reminder: "00:00",
    quiet_start: "01:00",
    quiet_end: "07:00",
  };
  assert.equal(scheduled(row, now), "2026-04-16");
  assert.equal(scheduled({ ...row, snooze: "2026-04-15T21:30Z" }, now), null);
  assert.equal(scheduled(row, new Date(+now + 3600000)), null);
  assert.equal(safeEndpoint("https://web.push.apple.com/a"), true);
  assert.equal(safeEndpoint("https://example.org/"), false);
});
function response() {
  return {
    setHeader() {},
    status(n) {
      this.code = n;
      return this;
    },
    end() {},
    json(data) {
      this.value = data;
    },
  };
}
test("server handlers fail closed", async () => {
  for (const handler of [tutor, dispatch, remove]) {
    const res = response();
    await handler({ method: "GET", headers: {} }, res);
    assert.equal(res.code, 401);
  }
  assert.equal(validReply({ reply: "x" }), false);
});
test("simulated server functions never contact external services", async () => {
  const old = globalThis.fetch;
  const reply = {
    reply: "Merhaba",
    correction: "Good",
    explanation: "A greeting",
    alternatives: ["Selam"],
    retry: "Nasılsın?",
  };
  const keys = webpush.generateVAPIDKeys();
  Object.assign(process.env, {
    VITE_SUPABASE_URL: "https://mock.invalid",
    SUPABASE_SERVICE_ROLE_KEY: "test",
    TUTOR_KEY: "example",
    TUTOR_MODEL: "test",
    TUTOR_URL: "https://tutor.invalid",
    CRON_SECRET: "only-for-tests",
    VAPID_CONTACT: "mailto:test@example.org",
    VAPID_PRIVATE_KEY: keys.privateKey,
    VITE_VAPID_PUBLIC_KEY: keys.publicKey,
  });
  let sends = 0,
    deleted = false,
    claim = false,
    malformed = false;
  const send = async () => {
    sends++;
  };
  globalThis.fetch = async (input, options) => {
    const url = new URL(String(input));
    if (url.hostname === "tutor.invalid")
      return Response.json({
        choices: [
          { message: { content: JSON.stringify(malformed ? {} : reply) } },
        ],
      });
    assert.equal(url.hostname, "mock.invalid");
    if (
      url.pathname === "/auth/v1/user" ||
      (url.pathname.startsWith("/auth/v1/admin/users/") &&
        options.method === "GET")
    )
      return Response.json({
        id: "12345678-1234-4234-9234-123456789012",
        last_sign_in_at: new Date().toISOString(),
      });
    if (
      url.pathname ===
        "/auth/v1/admin/users/12345678-1234-4234-9234-123456789012" &&
      options.method === "DELETE"
    ) {
      deleted = true;
      return Response.json({ id: "12345678-1234-4234-9234-123456789012" });
    }
    if (url.pathname.endsWith("claim_turn")) return Response.json(true);
    if (url.pathname.endsWith("study_devices"))
      return Response.json([
        {
          zone: "UTC",
          owner: "12345678-1234-4234-9234-123456789012",
          device: "device",
          reminder: localTime("UTC").time,
          quiet_start: "00:00",
          quiet_end: "00:00",
          subscription: { endpoint: "https://web.push.apple.com/demo" },
        },
      ]);
    if (url.pathname.endsWith("dispatch_log")) {
      if (options.method === "POST") {
        if (claim) return Response.json({ code: "23505" }, { status: 409 });
        claim = true;
      }
      return Response.json([]);
    }
    throw Error("Unexpected mock request");
  };
  try {
    const req = {
      method: "POST",
      headers: { authorization: "Bearer mock" },
      body: { level: "A1", goal: "Shopping", text: "Merhaba" },
    };
    const res = response();
    await tutor(req, res);
    assert.deepEqual(res.value, reply);
    malformed = true;
    await tutor(req, res);
    assert.equal(res.code, 502);
    await remove(req, res);
    assert.equal(res.code, 403);
    assert.equal(deleted, false);
    await remove({ ...req, body: { confirm: "DELETE" } }, res);
    assert.equal(res.code, 204);
    assert.equal(deleted, true);
    for (let i = 0; i < 2; i++)
      await dispatch(
        { method: "GET", headers: { authorization: "Bearer only-for-tests" } },
        res,
        send,
      );
    assert.equal(sends, 1);
  } finally {
    globalThis.fetch = old;
  }
});

test("reminders follow the selected interface language with a safe offline fallback", async () => {
  const listeners = {},
    sent = [],
    entries = new Map();
  const cache = {
    put: (key, value) => entries.set(key, value),
    match: (key) => entries.get(key)?.clone(),
  };
  const caches = { open: async () => cache };
  const self = {
    addEventListener: (name, listener) => {
      listeners[name] = listener;
    },
    registration: { showNotification: (_, payload) => sent.push(payload) },
  };
  runInNewContext(readFileSync("public/push.js", "utf8"), {
    caches,
    self,
    Response,
  });
  async function fire(name, language) {
    let done;
    listeners[name]({
      data: { type: "study-language", language },
      waitUntil: (promise) => {
        done = promise;
      },
    });
    await done;
  }
  for (const [lang, dir, body] of [
    ["en", "ltr", "Your practice is ready."],
    ["tr", "ltr", "Alıştırman hazır."],
    ["ar", "rtl", "تدريبك جاهز."],
  ]) {
    await fire("message", lang);
    await fire("push");
    const notice = sent.pop();
    assert.equal(notice.lang, lang);
    assert.equal(notice.dir, dir);
    assert.equal(notice.body, body);
  }
  await fire("message", "not-a-language");
  await fire("push");
  assert.equal(sent.pop().lang, "ar");
  caches.open = async () => {
    throw Error("storage unavailable");
  };
  await fire("push");
  assert.equal(sent.pop().lang, "en");
});
