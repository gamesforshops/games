const V = 'kg-23';
const ALL = ["./", "index.html", "data.js", "app.js", "50_drawings.js", "manifest.webmanifest", "icon.svg", "songart1.js", "songart2.js", "songart3.js", "songart4.js", "audio1.js", "audio2.js", "audio3.js", "audio4.js", "audio5.js", "audio6.js", "audio7.js", "audio8.js", "audio9.js", "audio10.js", "audio11.js", "audio12.js", "audio13.js", "audio14.js", "audio15.js", "audio16.js", "audio17.js", "audio18.js", "audio19.js", "audio20.js", "audio21.js", "audio22.js", "audio23.js", "audio24.js", "audio25.js", "audio26.js", "audio27.js", "audio28.js", "audio29.js", "audio30.js", "audio31.js", "audio32.js", "audio33.js", "audio34.js", "audio35.js", "audio36.js", "audio37.js", "audio38.js", "audio39.js", "audio40.js", "audio41.js", "audio42.js", "audio43.js", "audio44.js", "audio45.js", "audio46.js", "audio47.js", "audio48.js", "audio49.js", "audio50.js", "audio51.js", "audio52.js", "audio53.js", "audio54.js", "audio55.js", "audio56.js", "audio57.js", "audio58.js", "audio59.js", "audio60.js", "audio61.js"];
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
