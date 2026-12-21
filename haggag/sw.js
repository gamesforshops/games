/* المقاول حجاج — service worker
   النسخة تتغيّر لما الملفات تتغيّر، والكاش القديم يتمسح لوحده. */
var SHELL_VERSION = 'haggag-shell-v1';
var CDN_CACHE = 'haggag-cdn-v1';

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

self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.map(function(k){
        if(k !== SHELL_VERSION && k !== CDN_CACHE) return caches.delete(k);
        if(k.indexOf('haggag-shell-') === 0 && k !== SHELL_VERSION) return caches.delete(k);
      }));
    }).then(function(){ return self.clients.claim(); })
  );
});

function networkFirst(req){
  var cache;
  return caches.open(SHELL_VERSION).then(function(c){
    cache = c;
    return fetch(req).then(function(res){
      if(res && res.status === 200) cache.put('index.html', res.clone());
      return res;
    }).catch(function(){
      return cache.match('index.html', {ignoreSearch:true})
        .then(function(hit){ return hit || cache.match('./'); })
        .then(function(hit){
          if(hit) return hit;
          return new Response(
            '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8">' +
            '<meta name="viewport" content="width=device-width,initial-scale=1">' +
            '<title>المقاول حجاج</title><body style="font-family:system-ui;padding:24px;text-align:center">' +
            '<h1>محتاج نت</h1><p>افتح التطبيق أول مرة وانت متصل عشان ينزل على الجهاز.</p></body></html>',
            {status:200, headers:{'Content-Type':'text/html; charset=utf-8'}});
        });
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
