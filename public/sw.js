const CACHE_NAME = "error-auto-v2";
const PRECACHE_ASSETS = [
  "/",
  "/logo.png",
  "/hero-storefront.jpg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon.svg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_ASSETS))
      .then(() => self.skipWaiting())
      .catch(() => {})
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  const isSupabaseStorageImage =
    url.hostname.endsWith(".supabase.co") &&
    url.pathname.includes("/storage/v1/object/public/");
  const isLocalStaticAsset =
    url.origin === self.location.origin &&
    (url.pathname.startsWith("/products/") ||
      url.pathname.startsWith("/icons/") ||
      url.pathname === "/logo.png" ||
      url.pathname === "/hero-storefront.jpg");

  // Cache-first for immutable product images (Supabase Storage & static assets)
  if (isSupabaseStorageImage || isLocalStaticAsset) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request)
          .then((response) => {
            if (response.ok || response.type === "opaque") {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            }
            return response;
          })
          .catch(() => cached || Response.error());
      })
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  // Network-first for pages and dynamic requests
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok && request.mode === "navigate") {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() => caches.match(request))
  );
});
