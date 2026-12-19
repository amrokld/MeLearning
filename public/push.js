self.addEventListener("push", (event) => {
  event.waitUntil(
    self.registration.showNotification("MeLearning", {
      body: "Your practice is ready.",
      icon: "/192.png",
      tag: "study",
      data: { url: "/today" },
    }),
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
