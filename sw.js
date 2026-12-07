const CACHE = 'five-day-workout-offline-v13';
const home = new URL('./', self.registration.scope).href;
const paths = new Set([new URL(home).pathname, new URL('index.html', home).pathname]);
const assets = ['app.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'].map(file => new URL(file.endsWith('.png') ? file+'?v=6' : file, home).href);
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const response = await fetch(home, {credentials: 'include', cache: 'no-store'});
    if (!response.ok) throw Error('Workout download failed');
    const html = await response.text();
    if (!html.includes('name="workout-build" content="offline-v13"') || !html.endsWith('</html>')) throw Error('Incomplete workout download');
    await cache.put(home, new Response(html, {headers: {'Content-Type':'text/html; charset=utf-8'}}));
    await Promise.allSettled(assets.map(url => cache.add(url)));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await self.clients.claim();
    for (const old of ['five-day-workout-v1','five-day-workout-v2','five-day-workout-offline-v3','five-day-workout-offline-v4','five-day-workout-offline-v5','five-day-workout-offline-v6','five-day-workout-offline-v7','five-day-workout-offline-v8','five-day-workout-offline-v9','five-day-workout-offline-v10','five-day-workout-offline-v11','five-day-workout-offline-v12']) await caches.delete(old);
  })());
});
self.addEventListener('message', event => {
  if (event.data !== 'offline-status') return;
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    event.ports[0]?.postMessage({ready:!!(await cache.match(home)), version:13});
  })());
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  const page = event.request.mode === 'navigate' && paths.has(url.pathname);
  if (!page && !assets.includes(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return (await cache.match(page ? home : url.href)) || fetch(event.request);
  })());
});
