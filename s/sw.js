/* Service worker مشترك لكل صفحات /games/s/<الاسم>/
   بيخزّن هيكل كل صفحة اتفتحت مرة (HTML + manifest + أيقونات) عشان تفتح من غير نت.
   نطاقه /games/s/ بس، ومش بيلمس أي حاجة برّاه.

   السياسة:
   - صفحات HTML: الشبكة الأول (عشان أي تحديث بعد النشر يوصل فورًا)، والكاش احتياطي للأوفلاين.
   - الملفات الثابتة (manifest/أيقونات): الكاش الأول مع تحديث في الخلفية.
   - أي حاجة برّه /games/s/ أو من أصل تاني (المصحف والصوت): نت بس، مش بنلمسها. */

var V = 'sadaqa-pages-v1';
var PREFIX = '/games/s/';

function inScope(u){
  return u.origin === self.location.origin && u.pathname.indexOf(PREFIX) === 0;
}

/* بنشيل Content-Encoding/Length قبل التخزين: المتصفح بيفكّ الضغط قبل ما يوصلنا،
   ولو سيبناهم الرد المخزّن بيتحاول يتفكّ تاني ويفشل وقت الأوفلاين. */
async function cleanPut(cache, req, res){
  try{
    var h = new Headers(res.headers);
    h.delete('content-encoding');
    h.delete('content-length');
    var body = await res.blob();
    await cache.put(req, new Response(body, {status: res.status, statusText: res.statusText, headers: h}));
  }catch(e){ /* ignore */ }
}

function offlinePage(){
  return new Response(
    '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>غير متاح من غير نت</title><style>body{margin:0;min-height:100vh;display:flex;' +
    'align-items:center;justify-content:center;background:#F6F2E9;color:#1D2B26;' +
    'font-family:Tahoma,system-ui,sans-serif;text-align:center;padding:24px;line-height:1.7}' +
    'h1{font-size:19px;margin:0 0 8px}p{color:#6E7C74;font-size:14px;margin:0}</style></head><body>' +
    '<div><h1>الصفحة مش متخزّنة على الجهاز</h1>' +
    '<p>افتحها مرة واحدة والنت شغال، وبعدها هتفتح عادي من غير نت.</p></div></body></html>',
    {status: 200, headers: {'Content-Type': 'text/html; charset=utf-8'}}
  );
}

self.addEventListener('install', function(){
  self.skipWaiting();
});

self.addEventListener('activate', function(e){
  e.waitUntil((async function(){
    var keys = await caches.keys();
    await Promise.all(keys.filter(function(k){
      return k.indexOf('sadaqa-pages-') === 0 && k !== V;
    }).map(function(k){ return caches.delete(k); }));
    await self.clients.claim();
    try{
      var cs = await self.clients.matchAll({type: 'window'});
      await Promise.all(cs.map(function(c){ return cachePage(c.url); }));
    }catch(e2){ /* ignore */ }
  })());
});

/* أول زيارة: الصفحة بتطلب منّا نخزّن هيكلها، عشان تفتح من غير نت من المرة الجاية
   (أول تحميل بيحصل قبل ما الـSW ياخد التحكم، فمش بيتخزّن لوحده). */
var SHELL_FILES = ['manifest.json','icon-192.png','icon-512.png','icon-maskable-512.png','apple-touch-icon.png','amiri-quran.woff2'];

async function cachePage(urlStr){
  var u;
  try{ u = new URL(urlStr, self.location.origin); }catch(err){ return; }
  if(!inScope(u)) return;
  var cache = await caches.open(V);
  var dir = u.pathname.replace(/[^\/]*$/, '');
  var list = [u.href];
  for(var i = 0; i < SHELL_FILES.length; i++) list.push(u.origin + dir + SHELL_FILES[i]);
  for(var k = 0; k < list.length; k++){
    try{
      var req = new Request(list[k], {cache: 'no-store', credentials: 'same-origin'});
      var res = await fetch(req);
      if(res && res.ok) await cleanPut(cache, req, res.clone());
    }catch(err2){ /* الملف مش موجود: عادي */ }
  }
}

self.addEventListener('message', function(e){
  var d = e.data || {};
  if(d.type === 'cache-page' && d.url && e.waitUntil){
    e.waitUntil(cachePage(d.url));
  }
});

self.addEventListener('fetch', function(e){
  var req = e.request;
  if(req.method !== 'GET') return;
  var u;
  try{ u = new URL(req.url); }catch(err){ return; }
  if(!inScope(u)) return; /* برّه نطاق الصفحات: سيبها للشبكة زي ما هي */

  e.respondWith((async function(){
    var cache = await caches.open(V);
    var isHTML = req.mode === 'navigate' ||
      (req.headers.get('accept') || '').indexOf('text/html') >= 0;

    if(isHTML){
      try{
        var r = await fetch(req, {cache: 'no-store'});
        if(r && r.ok) await cleanPut(cache, req, r.clone());
        return r;
      }catch(err){
        var c = await cache.match(req, {ignoreSearch: true});
        if(c) return c;
        var dir = u.pathname.replace(/[^\/]*$/, '');
        var c2 = await cache.match(dir + 'index.html', {ignoreSearch: true});
        if(c2) return c2;
        return offlinePage();
      }
    }

    var hit = await cache.match(req, {ignoreSearch: true});
    if(hit){
      /* تحديث في الخلفية */
      fetch(req).then(function(r){ if(r && r.ok) return cleanPut(cache, req, r.clone()); }).catch(function(){});
      return hit;
    }
    try{
      var res = await fetch(req);
      if(res && res.ok) await cleanPut(cache, req, res.clone());
      return res;
    }catch(err2){
      return new Response('', {status: 504, statusText: 'offline'});
    }
  })());
});
