// ScholarOS Lightweight PWA Service Worker
// Enables standalone installability while keeping API routes network-first and dev/preview friction-free.
const CACHE_NAME = 'scholaros-shell-v1';
const SHELL_CACHE_PREFIX = 'scholaros-shell-';
const PROTECTED_MEDIA_SYNC_CACHES = new Set(['scholaros-media-sync-wal-v1']);
const SHELL_ASSETS = ['/', '/manifest.json', '/icon.svg', '/pwa-192x192.png', '/pwa-512x512.png', '/apple-touch-icon.png', '/em-avatar.jpg'];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_ASSETS).catch(() => undefined))
      .catch(() => undefined)
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (k) =>
                k.startsWith(SHELL_CACHE_PREFIX) &&
                k !== CACHE_NAME &&
                !PROTECTED_MEDIA_SYNC_CACHES.has(k)
            )
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
      .catch(() => undefined)
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Never intercept cross-origin, API, or internal media-sync WAL requests
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;
  if (url.pathname.startsWith('/__scholaros_media_sync__/')) return;

  // Network-first for HTML & app bundles with graceful cache fallback when offline
  event.respondWith(
    fetch(req)
      .then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const clone = response.clone();
          caches
            .open(CACHE_NAME)
            .then((cache) => cache.put(req, clone))
            .catch(() => undefined);
        }
        return response;
      })
      .catch(() =>
        caches
          .open(CACHE_NAME)
          .then((cache) => cache.match(req).then((cached) => cached || cache.match('/')))
      )
  );
});
