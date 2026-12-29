var C='mawlod-mawlod-demo2-v1';
var F=["./","./index.html","./manifest.json","./icon-192.png","./icon-512.png","photo-1.jpg","photo-2.jpg","photo-3.jpg","photo-4.jpg","./voice.mp3"];
self.addEventListener('install',function(e){e.waitUntil(caches.open(C).then(function(c){return c.addAll(F);}).catch(function(){}).then(function(){return self.skipWaiting();}));});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(x){return x!==C;}).map(function(x){return caches.delete(x);}));}).then(function(){return self.clients.claim();}));});
self.addEventListener('fetch',function(e){
  if(e.request.method!=='GET')return;
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(function(r){
    return r || fetch(e.request).then(function(res){return res;}).catch(function(){return caches.match('./index.html');});
  }));
});
