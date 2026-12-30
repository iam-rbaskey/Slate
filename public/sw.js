const CACHE_NAME = 'slate-shell-v3';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(['/slate_logo.png', '/manifest.json']))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  const isStatic = url.pathname.startsWith('/_next/static/') || url.pathname === '/slate_logo.png' || url.pathname === '/manifest.json';
  const isAppNavigation = req.mode === 'navigate' || url.pathname === '/' || url.pathname.startsWith('/documents/');

  // Network-first with offline cache fallback for documents, home, and static bundles.
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok && (isStatic || isAppNavigation)) {
          const clone = res.clone();
          void caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
        }
        return res;
      })
      .catch(async () => {
        const cached = await caches.match(req);
        if (cached) return cached;
        if (isAppNavigation) {
          const home = await caches.match('/');
          if (home) return home;
        }
        return Response.error();
      }),
  );
});
