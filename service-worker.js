// Shell offline cache, stale-while-revalidate: पुराना cache तुरंत, पीछे से नया। AI जवाब इंटरनेट पर निर्भर।
const CACHE='gtn-ai-shell-v44-node-api';
const FILES=['./','./index.html','./api-config.js?v=node1','./api-config.js?v=node1','./app.js?v=node1','./menu.js?v=node1','./manifest.webmanifest','./icon.svg','./icon-192.png','./icon-512.png','./icon-maskable-512.png','./forex-data.js?v=node1','./share-market-data.js?v=node1','./tools-data.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return;
 const u=new URL(e.request.url);
 if(u.origin!==self.location.origin)return;
 e.respondWith((async()=>{
  const cached=await caches.match(e.request);
  const net=fetch(e.request).then(r=>{if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy))}return r}).catch(()=>null);
  if(cached){e.waitUntil(net);return cached}
  const r=await net;return r||caches.match('./index.html');
 })());
});
