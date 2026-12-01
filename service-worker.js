// Fast shell cache: serve the installed app shell immediately; fetch only cache misses.
const CACHE='gtn-ai-shell-v70-market-news';
const FILES=['./','./index.html','./app.js?v=ui-clean-v4-news-menu','./menu.js?v=ui-clean-v2-market-news','./manifest.webmanifest','./icon.svg','./icon-192.png','./icon-512.png','./icon-maskable-512.png','./forex-data.js?v=forex200','./share-market-data.js?v=allshares14','./tools-data.js','./chart-academy.js?v=chart25-search-quiz-v52','./inapp-pro-chart.js?v=pro-demo-v1','./daily-hub.js?v=hub-v1'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return;
 const u=new URL(e.request.url);
 if(u.origin!==self.location.origin||u.pathname.startsWith('/api/'))return;
 e.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  const cached=await cache.match(e.request);
  if(cached)return cached;
  try{
   const response=await fetch(e.request);
   if(response.ok)cache.put(e.request,response.clone()).catch(()=>{});
   return response;
  }catch(error){
   if(e.request.mode==='navigate')return (await cache.match('./index.html'))||Response.error();
   return Response.error();
  }
 })());
});
