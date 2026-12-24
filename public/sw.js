/* Nour Al-Mushaf Service Worker — static-first & GitHub Pages safe */
const SHELL_CACHE = 'nour-mushaf-shell-v1';
const RUNTIME_CACHE = 'nour-mushaf-runtime-v1';
const API_CACHE = 'nour-mushaf-api-v1';
const FONT_CACHE = 'nour-mushaf-fonts-v1';

const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg',
  './pwa-192x192.png',
  './pwa-512x512.png',
  './pwa-maskable-512x512.png',
  './apple-touch-icon.png',
  './share-backdrop.jpg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) =>
        Promise.allSettled(
          PRECACHE_URLS.map((url) =>
            cache.add(new Request(url, { cache: 'reload' })).catch(() => null),
          ),
        ),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  const validCaches = new Set([SHELL_CACHE, RUNTIME_CACHE, API_CACHE, FONT_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => !validCaches.has(key)).map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Skip audio stream caching so large MP3 ranges don't bloat cache storage
  if (
    url.hostname.includes('cdn.islamic.network') ||
    url.pathname.endsWith('.mp3') ||
    request.headers.get('range')
  ) {
    return;
  }

  // Google Fonts: CacheFirst
  if (
    url.hostname === 'fonts.googleapis.com' ||
    url.hostname === 'fonts.gstatic.com'
  ) {
    event.respondWith(
      caches.open(FONT_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        try {
          const response = await fetch(request);
          if (response.ok || response.type === 'opaque') {
            cache.put(request, response.clone());
          }
          return response;
        } catch {
          return cached || Response.error();
        }
      }),
    );
    return;
  }

  // AlQuran Cloud API: CacheFirst with network update on miss
  if (url.hostname === 'api.alquran.cloud') {
    event.respondWith(
      caches.open(API_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        try {
          const response = await fetch(request);
          if (response.ok) {
            cache.put(request, response.clone());
          }
          return response;
        } catch {
          return (
            cached ||
            new Response(
              JSON.stringify({ code: 503, status: 'OFFLINE', data: null }),
              {
                status: 503,
                headers: { 'Content-Type': 'application/json; charset=utf-8' },
              },
            )
          );
        }
      }),
    );
    return;
  }

  // Same-origin requests (app shell, JS/CSS bundles, icons)
  if (url.origin === self.location.origin) {
    if (request.mode === 'navigate') {
      event.respondWith(
        fetch(request)
          .then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(SHELL_CACHE).then((cache) => cache.put('./index.html', copy));
            }
            return response;
          })
          .catch(async () => {
            const cached = await caches.match('./index.html');
            return cached || (await caches.match('./')) || Response.error();
          }),
      );
      return;
    }

    event.respondWith(
      caches.open(RUNTIME_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const fetchPromise = fetch(request)
          .then((response) => {
            if (response.ok) {
              cache.put(request, response.clone());
            }
            return response;
          })
          .catch(() => cached);
        return cached || fetchPromise;
      }),
    );
  }
});
