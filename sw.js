// The page is network first, so updates show up. Everything works offline from saved copies.
const CACHE = 'cavewing-v2';
const FILES = ['./', 'manifest.json', 'three.min.js', 'jersey.woff2', 'rubik.woff2', 'icon-180.png', 'icon-192.png', 'icon-512.png',
  ...['burn', 'cave', 'click', 'crash', 'gem', 'lava', 'lost', 'ring', 'rubble', 'scrape1', 'scrape2', 'skim', 'splash', 'super', 'thud', 'water', 'whoosh', 'win', 'wind'].map(n => 'snd/' + n + '.mp3')];
const FIXED = /\.(js|woff2|mp3)$/;
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
});
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('cavewing-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const saved = await c.match(e.request, { ignoreSearch: e.request.mode === 'navigate' });
    if (saved && FIXED.test(u.pathname)) return saved;
    const live = fetch(u.href, { cache: 'no-cache' }).then(async r => { if (r.ok) await c.put(e.request, r.clone()); return r; });
    e.waitUntil(live.catch(() => {}));
    if (!saved) return live;
    // On a weak signal, open the saved copy after three seconds.
    return Promise.race([live.catch(() => saved), new Promise(r => setTimeout(r, 3000, saved))]);
  })());
});
