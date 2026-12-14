const CACHE_NAME = "dario-slash-live-v52";
const APP_ASSETS = [
  "./",
  "./index.html",
  "./live.html",
  "./admin.html",
  "./admin.js",
  "./style.css",
  "./live.css",
  "./theme.css",
  "./admin-polish.css",
  "./theme.js",
  "./script.js",
  "./notifications.js",
  "./site-navigation.js",
  "./pointer-effects.js",
  "./live.js",
  "./supabase-config.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(
    APP_ASSETS.map((asset) => new Request(asset, { cache: "reload" }))
  )));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
    ))
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;

  event.respondWith(
    fetch(new Request(request, { cache: "no-cache" })).then((response) => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
      }
      return response;
    }).catch(async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      if (request.mode === "navigate") return caches.match("./live.html");
      throw new Error("Este recurso não está salvo para uso offline.");
    })
  );
});
