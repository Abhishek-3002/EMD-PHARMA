const CACHE="emd-pharma-v11";
const FILES=[
  "./","./index.html","./order-desk.html","./style.css","./script.js",
  "./store.html","./store.css","./store.js","./account.html","./account.css","./account.js",
  "./help-center.html","./support.css","./support.js","./supabase-client.js",
  "./assets/emd-pharma-logo.svg","./privacy.html","./terms.html","./shipping-policy.html",
  "./refund-policy.html","./grievance-policy.html","./disclaimer.html","./manifest.json"
];
self.addEventListener("install",event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES)).then(()=>self.skipWaiting()));
});
self.addEventListener("activate",event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener("fetch",event=>{
  const request=event.request;
  if(request.method!=="GET")return;
  const url=new URL(request.url);
  if(url.origin!==self.location.origin)return;
  const freshAsset=request.mode==="navigate"||/\\.(?:html|js|css)$/.test(url.pathname);
  if(freshAsset){
    event.respondWith(fetch(request).then(response=>{
      if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(request,copy));}
      return response;
    }).catch(()=>caches.match(request).then(cached=>cached||caches.match("./index.html"))));
    return;
  }
  event.respondWith(caches.match(request).then(cached=>cached||fetch(request).then(response=>{
    if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(request,copy));}
    return response;
  })));
});
