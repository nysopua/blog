// Keeps every page the reader has opened readable offline.
// Served as is from public/, with no build step.

// Changing the version deletes every entry of the old cache on activate.
const CACHE = 'nysopua-v1';
// So the installed app opens offline even if the reader landed on an article first.
const PRECACHE = ['/', '/blog/'];

const OFFLINE_PAGE = `<!doctype html>
<html lang="ja">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>オフライン | NYSOPUA.DEV</title>
<style>
  body { margin: 0; padding: 16px; min-height: 100vh; box-sizing: border-box; display: grid; place-content: center; background: #0a0a0f; color: #e0e0e0; font-family: system-ui, sans-serif; line-height: 1.8; }
  a { color: #00fff9; }
</style>
<p>オフラインです。一度開いたページは、オフラインでも読めます。</p>
<p><a href="/">トップへ</a></p>
</html>`;

// Caches only complete same-origin responses, never errors, partial or opaque ones.
function save(event, response) {
  if (response.status === 200 && response.type === 'basic') {
    const copy = response.clone();
    event.waitUntil(caches.open(CACHE).then((cache) => cache.put(event.request, copy)));
  }
  return response;
}

// Pages: the latest version online, the copy from the last visit offline.
// The navigation preload request starts while the worker boots, so pages are not held back by it.
async function networkFirst(event) {
  try {
    return save(event, (await event.preloadResponse) ?? (await fetch(event.request)));
  } catch {
    const cached = await caches.match(event.request);
    return cached ?? new Response(OFFLINE_PAGE, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
  }
}

// Hashed and versioned files never change under one name.
async function cacheFirst(event) {
  return (await caches.match(event.request)) ?? save(event, await fetch(event.request));
}

// Everything else: answer from the cache at once and refresh it for the next visit.
async function staleWhileRevalidate(event) {
  const cached = await caches.match(event.request);
  const fresh = fetch(event.request).then((response) => save(event, response));
  if (!cached) return fresh;
  event.waitUntil(fresh.catch(() => {}));
  return cached;
}

// The first route that matches a same-origin GET picks its strategy.
const routes = [
  { test: (request) => request.mode === 'navigate', strategy: networkFirst },
  { test: (request, url) => /^\/(_astro|sandbox)\//.test(url.pathname), strategy: cacheFirst },
  { test: () => true, strategy: staleWhileRevalidate },
];

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  // Cross-origin and non-GET requests go to the network as if there were no service worker.
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  const { strategy } = routes.find((route) => route.test(event.request, url));
  event.respondWith(strategy(event));
});

self.addEventListener('install', (event) => {
  self.skipWaiting();
  // A failed precache must not block the install: pages are cached as they are visited anyway.
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).catch(() => {}));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((name) => name !== CACHE).map((name) => caches.delete(name))))
      .then(() => self.registration.navigationPreload?.enable())
      .then(() => self.clients.claim()),
  );
});
