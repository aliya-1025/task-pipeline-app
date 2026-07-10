// Service Worker — runs in the background, even when the app tab is closed,
// so it can receive push notifications and display them like a normal
// phone/desktop notification (e.g. WhatsApp-style).

self.addEventListener("push", (event) => {
  let data = { title: "Task Pipeline", body: "You have a new update.", link: "/dashboard" };
  try {
    data = event.data.json();
  } catch (e) {
    // fall back to defaults above
  }

  event.waitUntil(
    self.registration.showNotification(data.title || "Task Pipeline", {
      body: data.body,
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      data: { link: data.link || "/dashboard" },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const link = event.notification.data?.link || "/dashboard";

  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if (client.url.includes(self.location.origin) && "focus" in client) {
          client.navigate(link);
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(link);
      }
    })
  );
});
