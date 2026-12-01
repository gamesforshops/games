// one-time cleanup worker: frees clients stuck on any old cached version
self.addEventListener('install', function(){ self.skipWaiting(); });
self.addEventListener('activate', function(e){
  e.waitUntil((async function(){
    try{
      const keys = await caches.keys();
      await Promise.all(keys.map(function(k){ return caches.delete(k); }));
    }catch(err){}
    try{ await self.registration.unregister(); }catch(err){}
    try{
      const cls = await self.clients.matchAll({type:'window', includeUncontrolled:true});
      for(const c of cls){ try{ await c.navigate(c.url); }catch(err){} }
    }catch(err){}
  })());
});
// no fetch handler: while this worker lives, all requests go straight to the network
