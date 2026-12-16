const version = 'nautilus-__VERSION__'
const assets = __ASSETS__
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(version).then(cache=>cache.addAll(assets)))
})
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(names=>Promise.all(names.filter(n=>n.startsWith('nautilus-') && n!==version)
    .map(n=>caches.delete(n)))).then(()=>self.clients.claim()))
})
// A new build activates after explicit consent or after all clients close.
self.addEventListener('message',e=>{
  if(e.data==='activate-update') e.waitUntil(self.skipWaiting())
})
self.addEventListener('notificationclick',event=>{
  event.notification.close()
  event.waitUntil(self.clients.openWindow('/?page=goals'))
})
self.addEventListener('fetch',e=>{
  const url = new URL(e.request.url)
  if (url.origin!==location.origin || e.request.method!=='GET' || !assets.includes(url.pathname)) return
  e.respondWith(caches.open(version).then(async cache=>await cache.match(url.pathname) || fetch(e.request)))
})
