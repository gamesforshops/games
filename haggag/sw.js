/* المقاول حجاج — service worker
   كل مرة الملفات تتغيّر، غيّر رقم النسخة تحت. الكاش القديم يتمسح لوحده. */
var SHELL_VERSION = 'haggag-shell-v13';
var CDN_CACHE = 'haggag-cdn-v1';
var NAV_TIMEOUT = 3500; /* لو النت بطيء: افتح من الكاش على طول وحدّث في الخلفية */

var SHELL = [
  './',
  'index.html',
  'manifest.json',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png',
  'icon-maskable-192.png',
  'icon-180.png'
];

self.addEventListener('install', function(e){
  e.waitUntil(
    caches.open(SHELL_VERSION).then(function(c){
      return Promise.all(SHELL.map(function(u){
        return c.add(new Request(u, {cache:'reload'})).catch(function(){ /* ملف ناقص ميكسرش التثبيت */ });
      }));
    }).then(function(){ return self.skipWaiting(); })
  );
});

/* لو الصفحة طلبت تحديث فوري */
self.addEventListener('message', function(e){
  if(e.data && (e.data === 'skipwaiting' || e.data.type === 'skipwaiting')){ self.skipWaiting(); }
});

self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      var hadOld = keys.some(function(k){ return k !== SHELL_VERSION && k !== CDN_CACHE; });
      return Promise.all(keys.map(function(k){
        if(k !== SHELL_VERSION && k !== CDN_CACHE) return caches.delete(k);
      })).then(function(){ return hadOld; });
    }).then(function(hadOld){
      return self.clients.claim().then(function(){ return hadOld; });
    }).then(function(hadOld){
      if(!hadOld) return null;   /* أول تثبيت: مفيش داعي نعمل ريفريش */
      /* نسخة جديدة نزلت فوق قديمة: ريفريش الصفحات المفتوحة مرة واحدة بس */
      return caches.open(SHELL_VERSION).then(function(cache){
        return cache.match('__reloaded').then(function(hit){
          if(hit) return null;
          return cache.put('__reloaded', new Response('1')).then(function(){
            return self.clients.matchAll({type:'window'});
          }).then(function(list){
            list.forEach(function(cl){ try{ cl.navigate(cl.url); }catch(err){} });
          });
        });
      });
    })
  );
});

function offlinePage(){
  return new Response(
    '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>المقاول حجاج</title><body style="font-family:system-ui;padding:24px;text-align:center">' +
    '<h1>محتاج نت</h1><p>افتح التطبيق أول مرة وانت متصل عشان ينزل على الجهاز.</p></body></html>',
    {status:200, headers:{'Content-Type':'text/html; charset=utf-8'}});
}

function networkFirst(req){
  return caches.open(SHELL_VERSION).then(function(cache){
    /* مهم: من غير no-store المتصفح بيرجّع نسخة قديمة من كاشه هو نفسه */
    var netReq = new Request(req.url, {cache:'no-store', credentials:'same-origin', mode:'same-origin'});
    var netP = fetch(netReq).then(function(res){
      if(res && res.status === 200) cache.put('index.html', res.clone());
      return res;
    });
    var slow = new Promise(function(_, reject){ setTimeout(function(){ reject(new Error('slow')); }, NAV_TIMEOUT); });
    return Promise.race([netP, slow]).catch(function(){
      return cache.match('index.html', {ignoreSearch:true})
        .then(function(hit){ return hit || cache.match('./'); })
        .then(function(hit){ return hit || offlinePage(); });
    });
  });
}

function cacheFirst(req){
  return caches.open(SHELL_VERSION).then(function(cache){
    return cache.match(req).then(function(hit){
      if(hit) return hit;
      return fetch(req).then(function(res){
        if(res && res.status === 200 && res.type === 'basic') cache.put(req, res.clone());
        return res;
      });
    });
  });
}

function staleWhileRevalidate(req){
  return caches.open(CDN_CACHE).then(function(cache){
    return cache.match(req).then(function(hit){
      var net = fetch(req).then(function(res){
        if(res && (res.status === 200 || res.type === 'opaque')) cache.put(req, res.clone());
        return res;
      }).catch(function(){ return hit; });
      return hit || net;
    });
  });
}

self.addEventListener('fetch', function(e){
  var req = e.request;
  if(req.method !== 'GET') return;
  var url;
  try{ url = new URL(req.url); }catch(err){ return; }
  if(url.protocol !== 'http:' && url.protocol !== 'https:') return;

  if(req.mode === 'navigate'){
    e.respondWith(networkFirst(req));
    return;
  }
  if(url.origin === self.location.origin){
    e.respondWith(cacheFirst(req));
    return;
  }
  e.respondWith(staleWhileRevalidate(req));
});
