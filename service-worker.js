const CACHE='simple-ledger-shell-v2-7';
const FILES=['./','./index.html','./manifest.json','./icon.svg','./icon-192.png','./icon-512.png'];
self.addEventListener('install',event=>event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll(FILES);await self.skipWaiting()})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{const keys=await caches.keys();await Promise.all(keys.filter(key=>key.startsWith('simple-ledger-shell-')&&key!==CACHE).map(key=>caches.delete(key)));await self.clients.claim()})()));
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET'||new URL(req.url).origin!==self.location.origin)return;
  if(req.mode==='navigate'){
    event.respondWith((async()=>{
      try{
        const response=await fetch(req);
        if(response&&response.ok){const cache=await caches.open(CACHE);await cache.put('./index.html',response.clone())}
        return response;
      }catch(error){const cached=await caches.match('./index.html');if(cached)return cached;return new Response('目前無法連線，且尚無可用的離線頁面。',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}})}
    })());
    return;
  }
  event.respondWith((async()=>{
    const cached=await caches.match(req);
    if(cached)return cached;
    try{
      const response=await fetch(req);
      if(response&&response.ok){const cache=await caches.open(CACHE);await cache.put(req,response.clone())}
      return response;
    }catch(error){const fallback=await caches.match('./index.html');if(fallback)return fallback;return new Response('',{status:504})}
  })());
});
