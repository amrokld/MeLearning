const reminders = {
  en: "Your practice is ready.",
  ar: "تدريبك جاهز.",
  tr: "Alıştırman hazır.",
};
const languageURL = "/.study-language";
self.addEventListener("message", (event) => {
  if (
    event.data?.type !== "study-language" ||
    !Object.hasOwn(reminders, event.data.language)
  )
    return;
  event.waitUntil(
    caches
      .open("study-preferences")
      .then((cache) =>
        cache.put(languageURL, new Response(event.data.language)),
      )
      .catch(() => {}),
  );
});
self.addEventListener("push", (event) => {
  event.waitUntil(
    (async () => {
      const language = await caches
        .open("study-preferences")
        .then((cache) => cache.match(languageURL))
        .then((r) => r?.text())
        .catch(() => undefined);
      const lang = Object.hasOwn(reminders, language) ? language : "en";
      await self.registration.showNotification("MeLearning", {
        body: reminders[lang],
        lang,
        dir: lang === "ar" ? "rtl" : "ltr",
        icon: "/192.png",
        tag: "study",
        data: { url: "/today" },
      });
    })(),
  );
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const url = new URL("/today", self.location.origin).href;
      const windows = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      const current = windows.find((w) => w.url === url);
      if (current) return current.focus();
      return self.clients.openWindow(url);
    })(),
  );
});
