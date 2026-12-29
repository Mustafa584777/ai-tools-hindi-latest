const CACHE_NAME = 'aitoolhindi-pages-v12';
const META_CACHE_NAME = 'aitoolhindi-meta-v12';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(['/']).catch(() => {});
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME && key !== META_CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

function shouldCacheRequest(request) {
  if (request.method !== 'GET') return false;
  const url = new URL(request.url);

  // Only cache same-origin requests
  if (url.origin !== self.location.origin) return false;

  // Skip Service Worker itself, dev HMR, hashed Next.js chunks (handled by HTTP immutable cache),
  // dynamic API endpoints, mutable data JSONs, and admin routes
  if (
    url.pathname === '/sw.js' ||
    url.pathname.startsWith('/_next/') ||
    url.pathname.startsWith('/__nextjs') ||
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/admin') ||
    url.pathname === '/posts.json' ||
    url.pathname === '/posts-summary.json' ||
    url.pathname === '/tools.json' ||
    url.pathname === '/categories.json'
  ) {
    return false;
  }

  return true;
}

function isNavigationOrHtml(request) {
  const accept = request.headers.get('accept') || '';
  return request.mode === 'navigate' || accept.includes('text/html');
}

async function isCacheFresh(request) {
  try {
    const metaCache = await caches.open(META_CACHE_NAME);
    const metaResp = await metaCache.match(request.url);
    if (!metaResp) return false;
    const timestamp = Number(await metaResp.text());
    if (!timestamp || Number.isNaN(timestamp)) return false;
    return Date.now() - timestamp < SEVEN_DAYS_MS;
  } catch {
    return false;
  }
}

async function storeWithTimestamp(request, response) {
  try {
    const cache = await caches.open(CACHE_NAME);
    const metaCache = await caches.open(META_CACHE_NAME);
    await cache.put(request, response.clone());
    await metaCache.put(request.url, new Response(String(Date.now())));
  } catch {
    // Ignore storage quota errors
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (!shouldCacheRequest(request)) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cachedResponse = await cache.match(request);

      // For HTML pages: ALWAYS Network-First so HTML strictly matches live deploy's
      // hashed /_next/static/css & JS chunks. Fall back to cache only when offline.
      if (isNavigationOrHtml(request)) {
        try {
          const networkResponse = await fetch(request, { cache: 'no-cache' });
          if (networkResponse && networkResponse.ok && networkResponse.type === 'basic') {
            await storeWithTimestamp(request, networkResponse);
          }
          return networkResponse;
        } catch (err) {
          if (cachedResponse) return cachedResponse;
          throw err;
        }
      }

      // For static assets / JSON / images: 7-day Cache-First
      if (cachedResponse) {
        const fresh = await isCacheFresh(request);
        if (fresh) {
          return cachedResponse;
        }
      }

      try {
        const networkResponse = await fetch(request);
        if (networkResponse && networkResponse.ok && networkResponse.type === 'basic') {
          await storeWithTimestamp(request, networkResponse);
        }
        return networkResponse;
      } catch (err) {
        if (cachedResponse) {
          return cachedResponse;
        }
        throw err;
      }
    })()
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'CLEAR_FRONTEND_CACHE') {
    event.waitUntil(
      Promise.all([caches.delete(CACHE_NAME), caches.delete(META_CACHE_NAME)])
    );
  }
});
