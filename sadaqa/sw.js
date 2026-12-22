/* صدقة جارية — قالب صدقة جارية
   بيخزّن هيكل الصفحة بس (HTML/الصورة/الخط/الأيقونات).
   نص القرآن بيتخزّن في IndexedDB جوّه الصفحة نفسها لكل جزء/سورة الزاير فتحها،
   ومش بنخزّن المصحف كله في الكاش. */
const V = 'sadaqa-v12';
const SHELL = [
  './',
  './index.html',
  './manifest.json',
  './photo.webp',
  './photo.jpg',
  './amiri-quran.woff2',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png'
];

/* بنشيل Content-Encoding/Length قبل التخزين: المتصفح بيفكّ الضغط قبل ما يوصلنا،
   ولو سيبناهم الرد المخزّن بيتحاول يتفكّ تاني ويفشل وقت الأوفلاين. */
async function cleanPut(cache, req, res) {
  try {
    const h = new Headers(res.headers);
    h.delete('content-encoding');
    h.delete('content-length');
    const body = await res.blob();
    await cache.put(req, new Response(body, { status: res.status, statusText: res.statusText, headers: h }));
  } catch (e) { /* ignore */ }
}

self.addEventListener('install', function (e) {
  e.waitUntil((async function () {
    const cache = await caches.open(V);
    await Promise.all(SHELL.map(async function (u) {
      try {
        const r = await fetch(u, { cache: 'no-store' });
        if (r && r.ok) await cleanPut(cache, u, r);
      } catch (err) { /* ignore single failure */ }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== V; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin !== self.location.origin) return; /* API القرآن والصوت: نت بس */

  e.respondWith((async function () {
    const cache = await caches.open(V);
    /* صفحات HTML: الشبكة الأول عشان أي تحديث يوصل فورًا، والكاش احتياطي للأوفلاين */
    if (req.mode === 'navigate' || (req.headers.get('accept') || '').indexOf('text/html') >= 0) {
      try {
        const r = await fetch(req, { cache: 'no-store' });
        if (r && r.ok) cleanPut(cache, req, r.clone());
        return r;
      } catch (err) {
        const c = await cache.match(req, { ignoreSearch: true }) || await cache.match('./index.html');
        if (c) return c;
      }
    }
    const hit = await cache.match(req, { ignoreSearch: true });
    const net = fetch(req).then(function (r) {
      if (r && r.ok) cleanPut(cache, req, r.clone());
      return r;
    }).catch(function () { return null; });
    if (hit) return hit;
    const r = await net;
    if (r) return r;
    const shell = await cache.match('./index.html');
    if (shell) return shell;
    return new Response('غير متاح من غير نت', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  })());
});
