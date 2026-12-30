// Offline-Betrieb: erst Netz, bei fehlender Verbindung der Zwischenspeicher.
const CACHE = 'hieper-21';
const FILES = ['./', 'index.html', 'app.css', 'manifest.webmanifest', 'fonts/rubik.woff2', 'icons/icon-192.png', 'icons/icon-180.png',
  'js/app.js', 'js/core.js', 'js/challenges.js', 'js/devices.js', 'js/monster.js', 'js/mascot.js', 'js/smoke.js', 'js/press.js', 'js/native.js', 'js/figure.js', 'js/moves.js', 'js/person.js', 'js/streak.js', 'js/team.js', 'js/ki.js', 'js/diary.js', 'js/quotes.js', 'js/games.js', 'spiele.html', 'spiele.css', 'js/play.js', 'js/puzzle.js', 'js/flight.js',
  ...['angry', 'happy', 'laugh', 'love', 'wow', 'ouch', 'dizzy', 'yawn', 'sleep', 'puff'].map((n) => `img/${n}.webp`)];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys()
  .then((ks) => Promise.all(ks.filter((k) => k.startsWith('hieper-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fetch(e.request, { signal: AbortSignal.timeout(4000) });
      if (res.ok) await cache.put(e.request, res.clone());
      return res;
    } catch {
      return (await cache.match(e.request, { ignoreSearch: true })) ?? Response.error();
    }
  })());
});
