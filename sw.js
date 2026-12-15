// MOTO PIT LOG - オフライン起動用。index.html と同じ場所に置いてください。
const CACHE = 'moto-pit-log-v1';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys
        .filter(key => key.startsWith('moto-pit-log-') && key !== CACHE)
        .map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

// 通信できるときは常に最新版を使い、できないときだけ保存したページを返す
self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || request.mode !== 'navigate') return;
  const url = new URL(request.url);
  const key = url.origin + url.pathname;
  event.respondWith(
    fetch(request)
      .then(response => {
        if (response.ok && !response.redirected) {
          const copy = response.clone();
          event.waitUntil(caches.open(CACHE).then(cache => cache.put(key, copy)));
          return response;
        }
        if (response.status >= 500) {
          return caches.match(key).then(cached => cached || response);
        }
        return response;
      })
      .catch(() => caches.match(key).then(cached => cached || Response.error()))
  );
});
