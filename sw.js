'use strict';
const VERSION='3.2',CACHE='lgsmartremote-v'+VERSION;
const root=new URL(self.registration.scope);
const assets=['index.html','style.css?v='+VERSION,'app.js?v='+VERSION,'connection.js?v='+VERSION,'update.js?v='+VERSION,'manifest.json','icon-192.png','icon-512.png'];
const offlinePage=new URL('index.html',root).href;
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 const responses=await Promise.all(assets.map(async path=>{
  const url=new URL(path,root).href;
  const response=await fetch(url,{cache:'reload'});
  if(!response.ok)throw Error('Precache failed: '+path);
  if(path==='index.html'&&!(await response.clone().text()).includes('name="app-version" content="'+VERSION+'"'))throw Error('Release not yet consistent');
  return [url,response];
 }));
 await Promise.all(responses.map(([url,response])=>cache.put(url,response)));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('lgsmartremote-')&&key!==CACHE)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url);
 if(req.method!=='GET'||u.origin!==root.origin||!u.pathname.startsWith(root.pathname))return;
 const path=u.pathname.slice(root.pathname.length);
 if(path==='version.json'||path==='refresh.html'||path==='sw.js'){
  event.respondWith(fetch(req,{cache:'no-store'}));return
 }
 if(req.mode==='navigate'){
  event.respondWith((async()=>{
   try{const response=await fetch(req,{cache:'no-store'});if(response.ok)return response;throw Error('navigation unavailable')}
   catch{return (await caches.open(CACHE)).match(offlinePage).then(r=>r||Response.error())}
  })());return
 }
 event.respondWith((async()=>{
  try{const response=await fetch(req,{cache:'no-store'});if(response.ok)return response;throw Error('asset unavailable')}
  catch{return (await caches.open(CACHE)).match(req).then(r=>r||Response.error())}
 })());
});