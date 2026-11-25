const CACHE_NAME = 'red-trejo-static-v1';
const CACHE_PREFIX = 'red-trejo-static-';
const STATIC_ASSET = /\.(?:avif|css|gif|ico|jpe?g|js|json|map|png|svg|webmanifest|webp|woff2?)$/i;

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const cacheNames = await caches.keys();
    await Promise.all(cacheNames
      .filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  const esNavegacion = request.mode === 'navigate';
  const esAsset = STATIC_ASSET.test(url.pathname);

  if (request.method !== 'GET'
      || url.origin !== self.location.origin
      || url.pathname.startsWith('/api')
      || url.pathname === '/ws'
      || url.pathname.startsWith('/ws/')
      || (!esNavegacion && !esAsset)) {
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const response = await fetch(request);
      if (response.ok && response.type === 'basic') {
        await cache.put(request, response.clone());
      }
      return response;
    } catch {
      const cachedResponse = await cache.match(request);
      if (cachedResponse) return cachedResponse;
      if (esNavegacion) {
        const fallback = await cache.match('/') || await cache.match('/index.html');
        if (fallback) return fallback;
      }
      return Response.error();
    }
  })());
});
