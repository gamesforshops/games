const V = 'kg-40';
self.addEventListener('install', function(e){
  // no install-time precache: it double-downloads the whole app shell while the page is
  // still loading on slow networks. The fetch handler caches everything at runtime anyway.
  self.skipWaiting();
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
    // tell open pages our version. Pages running an OLDER app reload themselves on kg-ping
    // (version compare). Never force-navigate from here: a page that has not acked yet is
    // usually still loading its scripts, and navigating it would restart a slow load.
    try{
      const cls = await self.clients.matchAll({type:'window', includeUncontrolled:true});
      cls.forEach(function(c){ try{ c.postMessage({type:'kg-ping', v:40}); }catch(err){} });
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
