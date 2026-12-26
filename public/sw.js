const CACHE_NAME = 'bilimora-shell-v2';
const DEPS_CACHE_NAME = 'bilimora-deps-v1';
const APP_SHELL_URLS = ['/', '/manifest.webmanifest', '/icon.svg', '/boot-guard.js'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.allSettled(
          APP_SHELL_URLS.map((url) =>
            fetch(url, { cache: 'no-cache' }).then((res) => {
              if (res && res.ok) {
                return cache.put(url, res);
              }
            })
          )
        )
      )
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== CACHE_NAME && k !== DEPS_CACHE_NAME)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Never cache API routes, auth endpoints, health probes, or SSE streams
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/auth/') ||
    url.pathname === '/healthz' ||
    url.pathname === '/readyz'
  ) {
    return;
  }

  // Immutable versioned Vite pre-bundled dependencies (/node_modules/.vite/deps/*?v=...)
  // Cache-first eliminates ~15+ repeated pre-bundled JS proxy requests across reloads.
  if (url.pathname.startsWith('/node_modules/.vite/deps/') && url.search.includes('v=')) {
    event.respondWith(
      caches.open(DEPS_CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(req);
        if (cached) return cached;
        try {
          const res = await fetch(req);
          if (res.ok && res.type === 'basic') {
            cache.put(req, res.clone()).catch(() => {});
          }
          return res;
        } catch (err) {
          if (cached) return cached;
          throw err;
        }
      })
    );
    return;
  }

  // Navigation requests: network-first with fallback on network failure OR proxy 429/5xx
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then(async (res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('/', copy)).catch(() => {});
            return res;
          }
          if (res.status === 429 || res.status >= 500) {
            const fallback = await caches.match('/');
            if (fallback) return fallback;
          }
          return res;
        })
        .catch(async () => {
          const fallback = await caches.match('/');
          return fallback || Response.error();
        })
    );
    return;
  }

  // Built static assets (/assets/*, fonts, images, public scripts): stale-while-revalidate
  if (
    url.pathname.startsWith('/assets/') ||
    /\.(js|css|svg|png|jpg|jpeg|webp|woff2?)$/i.test(url.pathname)
  ) {
    event.respondWith(
      caches.match(req).then((cached) => {
        const networkFetch = fetch(req)
          .then((res) => {
            if (res.ok && res.type === 'basic') {
              const copy = res.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
            } else if ((res.status === 429 || res.status >= 500) && cached) {
              return cached;
            }
            return res;
          })
          .catch(() => cached);
        return cached || networkFetch;
      })
    );
  }
});
