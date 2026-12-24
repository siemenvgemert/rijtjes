// Eerst het netwerk (zodat updates doorkomen), offline uit de cache.
const CACHE = 'spelletjes';
const FILES = ['./', 'index.html', 'style.css', 'logic.js', 'app.js',
  'games/vlucht.js', 'games/schuif.js', 'games/paren.js', 'games/veger.js', 'games/vang.js', 'games/rijtjes.js',
  'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'merk.webp', 'vogel.png', 'vogel-ink.png'];

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))));

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request)
      .then(res => {
        if (res.ok) {
          const copy = res.clone();
          e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy)));
        }
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});
