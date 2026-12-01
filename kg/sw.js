const V = 'kg-27';
const ALL = ["./", "index.html", "data.js", "app.js", "50_drawings.js", "manifest.webmanifest", "icon.svg", "logo.webp", "icon-192.png", "icon-512.png"];
self.addEventListener('install', function(e){
  e.waitUntil((async function(){
    const c = await caches.open(V);
    await Promise.allSettled(ALL.map(function(u){ return c.add(new Request(u, {cache:'reload'})); }));
    self.skipWaiting();
  })());
});
self.addEventListener('activate', function(e){
  e.waitUntil((async function(){
    const keys = await caches.keys();
    await Promise.all(keys.filter(function(k){ return k !== V; }).map(function(k){ return caches.delete(k); }));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', function(e){
  const req = e.request;
  if(req.method !== 'GET') return;
  e.respondWith((async function(){
    const c = await caches.open(V);
    const hit = await c.match(req, {ignoreSearch:true});
    if(hit) return hit;
    try{
      const res = await fetch(req);
      if(res && (res.ok || res.type === 'opaque')){ try{ c.put(req, res.clone()); }catch(err){} }
      return res;
    }catch(err){
      if(req.mode === 'navigate'){
        const idx = (await c.match('index.html', {ignoreSearch:true})) || (await c.match('./', {ignoreSearch:true}));
        if(idx) return idx;
      }
      throw err;
    }
  })());
});
