/* Щоб гід відкривався й без інтернету. Завжди беремо свіжу сторінку з мережі; збережену копію показуємо лише тоді,
   коли мережі немає або вона мовчить понад 4 с (свіжа тим часом довантажиться й збережеться на наступний раз).
   Кожна мова — окрема сторінка; зберігаються лише ті, які людина відкривала. */
const CACHE = 'pyvo-2', FILES = ['icon.png'], PAGES = ['./', 'uk.html', 'cs.html', 'en.html', 'ru.html'];
const pageOf = u => { const f = new URL(u).pathname.split('/').pop(); return PAGES.includes(f) ? f : './'; };
const save = f => caches.open(CACHE).then(async c => { if(!await c.match(f)) await c.add(new Request(f, {cache:'reload'})); });
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(Promise.all(FILES.map(save))); });
self.addEventListener('message', e => { if(PAGES.includes(e.data)) e.waitUntil(save(e.data).catch(() => {})); });   // перша поява: сторінка каже, яку мову показує
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k.startsWith('pyvo-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const q = e.request, nav = q.mode === 'navigate';
  if(q.method !== 'GET' || new URL(q.url).origin !== self.location.origin) return;   // мапу й бібліотеки не чіпаємо
  const key = nav ? pageOf(q.url) : q;
  const fresh = fetch(q, {cache:'no-cache'}).then(async r => {
    if(r.ok){ const copy = r.clone(), c = await caches.open(CACHE); await c.put(key, copy); }
    return r;
  });
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith((async () => {
    const c = await caches.open(CACHE), old = await c.match(key, {ignoreSearch:true});
    if(old) return Promise.race([fresh.catch(() => old), new Promise(ok => setTimeout(ok, 4000, old))]);
    if(!nav) return fresh;
    return fresh.catch(async err => {          // цієї мови ще не відкривали, а мережі немає — показуємо ту, що є
      for(const p of PAGES){ const r = await c.match(p); if(r) return r; }
      throw err;
    });
  })());
});
