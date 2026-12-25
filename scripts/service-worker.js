const version = "palm-__REV__";
const shell = "__ASSET_LIST__";
self.addEventListener("install", (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(version);
      await cache.addAll(shell);
      await self.skipWaiting();
    })(),
  ),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith("palm-") && key !== version)
          await caches.delete(key);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  const req = event.request,
    u = new URL(req.url);
  if (req.method !== "GET" || u.origin !== location.origin) return;
  const path = u.pathname === "/" ? "/index.html" : u.pathname;
  if (!shell.includes(path)) return;
  event.respondWith(
    caches.open(version).then(async (c) => (await c.match(path)) || fetch(req)),
  );
});
self.addEventListener("push", (event) =>
  event.waitUntil(
    (async () => {
      const message = await (
        await (await caches.open("pq-language")).match("/pref")
      )?.text();
      await self.registration.showNotification("PalmQuest", {
        body: message || "PalmQuest",
        icon: "/icon-192.png",
        tag: "duo",
      });
    })(),
  ),
);
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow("/?play"));
});
