/* Щоб гід відкривався й без інтернету. Завжди беремо свіжу сторінку з мережі; збережену копію показуємо лише тоді,
   коли мережі немає або вона мовчить понад 4 с (свіжа тим часом довантажиться й збережеться на наступний раз). */
const CACHE = 'pyvo-1', FILES = ['./', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache:'reload'})))));
});
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k.startsWith('pyvo-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const q = e.request;
  if(q.method !== 'GET' || new URL(q.url).origin !== self.location.origin) return;   // мапу й бібліотеки не чіпаємо
  const key = q.mode === 'navigate' ? './' : q;
  const fresh = fetch(q, {cache:'no-cache'}).then(async r => {
    if(r.ok){ const copy = r.clone(), c = await caches.open(CACHE); await c.put(key, copy); }
    return r;
  });
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith(caches.match(key, {ignoreSearch:true}).then(old => !old ? fresh
    : Promise.race([fresh.catch(() => old), new Promise(ok => setTimeout(ok, 4000, old))])));
});
