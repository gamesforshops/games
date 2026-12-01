const V = 'kg-39';
const ALL = ["./", "index.html", "data.js", "data2.js", "app.js", "50_drawings.js", "manifest.webmanifest", "icon.svg"];
self.addEventListener('install', function(e){
  e.waitUntil((async function(){
    const c = await caches.open(V);
    await Promise.allSettled(ALL.map(function(u){ return c.add(new Request(u, {cache:'reload'})); }));
    self.skipWaiting();
  })());
});
const acked = {};
self.addEventListener('message', function(e){
  const d = e.data || {};
  if(d.type === 'kg-ack' && e.source) acked[e.source.id] = 1;
  if(d.type === 'kg-skip-waiting') self.skipWaiting();
});
self.addEventListener('activate', function(e){
  e.waitUntil((async function(){
    const keys = await caches.keys();
    await Promise.all(keys.filter(function(k){ return k !== V; }).map(function(k){ return caches.delete(k); }));
    await self.clients.claim();
    // self-heal: pages still running an OLD app version have no ack listener,
    // so hard-reload them once under this worker (they then get the fresh app)
    try{
      const cls = await self.clients.matchAll({type:'window', includeUncontrolled:true});
      cls.forEach(function(c){ try{ c.postMessage({type:'kg-ping', v:39}); }catch(err){} });
      await new Promise(function(r){ setTimeout(r, 4000); });
      const cls2 = await self.clients.matchAll({type:'window', includeUncontrolled:true});
      for(const c of cls2){
        if(!acked[c.id]){ try{ await c.navigate(c.url); }catch(err){} }
      }
    }catch(err){}
  })());
});
self.addEventListener('fetch', function(e){
  const req = e.request;
  if(req.method !== 'GET') return;
  const url = new URL(req.url);
  const isPack = /\/(audio|songart)\d+\.js$/.test(url.pathname);
  const isPage = !isPack && (req.mode === 'navigate' || /\.(html|js|webmanifest)$/.test(url.pathname) || url.pathname.endsWith('/'));
  if(isPage){
    // network-first for the app shell: fresh when online, cache only when offline
    e.respondWith((async function(){
      const c = await caches.open(V);
      try{
        const res = await fetch(req);
        if(res && res.ok){ try{ c.put(req, res.clone()); }catch(err){} }
        return res;
      }catch(err){
        const hit = (await c.match(req, {ignoreSearch:true})) || (await c.match('index.html', {ignoreSearch:true}));
        if(hit) return hit;
        throw err;
      }
    })());
    return;
  }
  // cache-first for static media (images, audio, content-hashed packs)
  e.respondWith((async function(){
    const c = await caches.open(V);
    let hit = await c.match(req);
    if(!hit && !isPack) hit = await c.match(req, {ignoreSearch:true});
    if(hit) return hit;
    const res = await fetch(req);
    if(res && (res.ok || res.type === 'opaque')){ try{ c.put(req, res.clone()); }catch(err){} }
    return res;
  })());
});
