const scope=new URL(self.registration.scope);
const prefix='playpop-'+scope.pathname+'-';
const cacheName=prefix+'20261213-6';
const assets=['./','index.html','style.css','app.js','games.js','campaigns.js','merge.js','strategy.js','music.js','manifest.webmanifest','icons/icon.svg','icons/icon-192.png','icons/icon-512.png'];
const scopeURL=f=>new URL(f,scope).href;
const cacheable=new Set(assets.map(scopeURL));
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(c=>c.addAll(assets.map(scopeURL)))));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(names=>Promise.all(names.filter(n=>n.startsWith(prefix)&&n!==cacheName).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;
 if(req.mode==='navigate'){
  event.respondWith(fetch(req).catch(()=>caches.match(scopeURL('./'))));
 }else if(cacheable.has(url.href)){
  event.respondWith(fetch(req).catch(()=>caches.match(req)));
 }
});
