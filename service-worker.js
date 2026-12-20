const CACHE_NAME = "owlwise-app-v36";
const APP_FILES = [
  "./",
  "./index.html",
  "./theme.js?v=2",
  "./style.css?v=12",
  "./script.js?v=6",
  "./panel.js?v=1",
  "./sync-storage.js",
  "./chatbot.js?v=2",
  "./cloud.js?v=2",
  "./firebase-config.js",
  "./extras.js?v=2",
  "./pwa.js",
  "./manifest.webmanifest?v=3",
  "./icons/icon.svg?v=3",
  "./icons/icon-192.png?v=3",
  "./icons/icon-512.png?v=3",
  "./icons/icon-maskable-512.png?v=3",
  "./icons/apple-touch-icon.png?v=3",
  "./icons/terry-chat-avatar.webp",
  "./icons/cea-pay.png?v=2",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_FILES)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => (key.startsWith("fino-app-") || key.startsWith("owlwise-app-")) && key !== CACHE_NAME)
          .map((key) => caches.delete(key)),
      ),
    ),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put("./index.html", copy));
          return response;
        })
        .catch(() => caches.match("./index.html")),
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    }),
  );
});

