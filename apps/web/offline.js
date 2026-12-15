const version = 'nautilus-__VERSION__'
const assets = __ASSETS__
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(version).then(cache=>cache.addAll(assets)))
})
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(names=>Promise.all(names.filter(n=>n.startsWith('nautilus-') && n!==version)
    .map(n=>caches.delete(n)))).then(()=>self.clients.claim()))
})
self.addEventListener('fetch',e=>{
  const url = new URL(e.request.url)
  if (url.origin!==location.origin || e.request.method!=='GET' || !assets.includes(url.pathname)) return
  e.respondWith(caches.open(version).then(async cache=>await cache.match(url.pathname) || fetch(e.request)))
})
