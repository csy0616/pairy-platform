// Pairy 서비스 워커: 알림 받기 + 인터넷이 끊겼을 때 안내 화면
// 화면 · 데이터는 캐시하지 않음. 낙상 알림처럼 지금 값이 중요한 앱이라 옛날 화면을 보여 주면 위험함
const CACHE = "pairy-offline-v1";
const OFFLINE = "/offline.html";

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.add(new Request(OFFLINE, { cache: "reload" }))));
  self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener("fetch", (e) => {
  if (e.request.mode !== "navigate") return;
  e.respondWith(fetch(e.request).catch(() => caches.match(OFFLINE)));
});

self.addEventListener("push", (e) => {
  let d = {};
  try {
    d = e.data ? e.data.json() : {};
  } catch {
    /* 형식이 다르면 기본 문구 */
  }
  const sos = d.kind === "sos";
  e.waitUntil(
    self.registration.showNotification(d.title || "Pairy", {
      body: d.body || "",
      icon: "/icons/icon-192.png",
      badge: "/icons/badge-96.png",
      tag: d.tag || undefined,
      renotify: sos && !!d.tag,
      requireInteraction: sos, // 도움 요청은 누를 때까지 남아 있게
      vibrate: sos ? [400, 150, 400, 150, 400] : undefined,
      data: { url: typeof d.url === "string" && d.url.startsWith("/") ? d.url : "/home" },
    }),
  );
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || "/home", self.location.origin).href;
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (tabs) => {
      const tab = tabs.find((t) => new URL(t.url).origin === self.location.origin);
      if (!tab) return self.clients.openWindow(url);
      await tab.focus();
      return tab.navigate ? tab.navigate(url) : undefined;
    }),
  );
});
