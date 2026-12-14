const CACHE_NAME = 'learnybee-offline-v2';
const OFFLINE_URL = '/offline.html';
const STATIC_OFFLINE_ASSETS = [OFFLINE_URL, '/assets/learnybee-logo.jpg'];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(STATIC_OFFLINE_ASSETS);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter((name) => name.startsWith('learnybee-offline-') && name !== CACHE_NAME)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const isOfflineBrandAsset = url.pathname === '/assets/learnybee-logo.jpg';
  if (request.mode !== 'navigate' && !isOfflineBrandAsset) return;

  // Network-first for app documents. Only the offline explanation and brand asset are cached;
  // authenticated/API responses and user data are never stored by this service worker.
  if (isOfflineBrandAsset) {
    event.respondWith(fetch(request).catch(async () => {
      const cache = await caches.open(CACHE_NAME);
      return (await cache.match(request)) || Response.error();
    }));
    return;
  }

  event.respondWith(fetch(request).catch(async () => {
    const cache = await caches.open(CACHE_NAME);
    return (await cache.match(OFFLINE_URL)) || new Response('LearnyBee is offline. Reconnect to continue.', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }));
});
