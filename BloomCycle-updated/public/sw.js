const CACHE='bloomcycle-shell-v7';
const ASSETS=['/','/style.css','/app.js','/finder.js','/motion.js','/bloom.svg','/care-illustration.svg','/hospital.svg','/manifest.webmanifest','/icon-192.png','/icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)));self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('bloomcycle-shell-')&&k!==CACHE).map(k=>caches.delete(k)))));self.clients.claim();});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==self.location.origin||!ASSETS.includes(u.pathname))return;
  e.respondWith(fetch(e.request).catch(()=>caches.match(e.request)));
});
