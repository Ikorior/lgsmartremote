// Retire the former LG SmartRemote worker, limited to its own cache names.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith('lgsmartremote-'))await caches.delete(key);await self.registration.unregister();await self.clients.claim();})()));