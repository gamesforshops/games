const V = 'kg-60';
const M = 'kg-media'; // permanent cache for the big voice/art packs (content-hashed URLs, survives app updates)
const inflight = {};
self.addEventListener('install', function(e){
  // no install-time precache: it would double-download the shell while the page is still loading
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
    await Promise.all(keys.filter(function(k){ return k !== V && k !== M; }).map(function(k){ return caches.delete(k); }));
    await self.clients.claim();
    try{
      const cls = await self.clients.matchAll({type:'window', includeUncontrolled:true});
      cls.forEach(function(c){ try{ c.postMessage({type:'kg-ping', v:60}); }catch(err){} });
    }catch(err){}
  })());
});
function timeout(ms){ return new Promise(function(r){ setTimeout(function(){ r(null); }, ms); }); }
self.addEventListener('fetch', function(e){
  const req = e.request;
  if(req.method !== 'GET') return;
  const url = new URL(req.url);
  const isPack = /\/(audio|songart)\d+\.js$/.test(url.pathname);
  const isPage = !isPack && (req.mode === 'navigate' || /\.(html|js|webmanifest)$/.test(url.pathname) || url.pathname.endsWith('/'));
  if(isPack){
    // permanent cache-first; one shared network fetch per pack even if several callers ask at once
    e.respondWith((async function(){
      const m = await caches.open(M);
      let hit = await m.match(url.href);
      if(hit) return hit;
      const old = await caches.open(V);
      hit = await old.match(url.href);
      if(hit) return hit;
      if(!inflight[url.href]){
        inflight[url.href] = (async function(){
          try{
            const res = await fetch(url.href);
            if(res && res.ok && res.status === 200){ try{ await m.put(url.href, res.clone()); }catch(err){} }
            return res;
          } finally { delete inflight[url.href]; }
        })();
      }
      const r = await inflight[url.href];
      return r.clone();
    })());
    return;
  }
  if(isPage){
    // network-first for the shell (fresh when online); a slow network falls back to the saved copy
    // after 3.5s so the app never hangs, and the cache is refreshed in the background.
    e.respondWith((async function(){
      const c = await caches.open(V);
      const findCached = async function(){
        return (await c.match(req, {ignoreSearch:true})) || (await c.match('index.html', {ignoreSearch:true}));
      };
      const net = (async function(){
        /* revalidate with the server: GitHub Pages sends max-age=600, and a plain fetch would reuse a stale copy for up to 10 minutes */
        const res = await fetch(req.mode === 'navigate' ? req.url : req, {cache:'no-cache'});
        if(res && res.ok){ try{ c.put(req, res.clone()); }catch(err){} }
        return res;
      })();
      try{
        const cached = await findCached();
        if(cached){
          const first = await Promise.race([net.catch(function(){ return null; }), timeout(3500)]);
          return first || cached;
        }
        return await net;
      }catch(err){
        const hit = await findCached();
        if(hit) return hit;
        throw err;
      }
    })());
    return;
  }
  // cache-first for static media (images, fonts)
  e.respondWith((async function(){
    const c = await caches.open(V);
    let hit = await c.match(req);
    if(!hit) hit = await c.match(req, {ignoreSearch:true});
    if(hit) return hit;
    const res = await fetch(req);
    if(res && (res.ok || res.type === 'opaque')){ try{ c.put(req, res.clone()); }catch(err){} }
    return res;
  })());
});
