/* Tasquill service worker: permite instalar la app y abrirla sin conexión.
   Estrategia "network first": siempre intenta la versión nueva; usa la copia guardada solo sin internet.
   Nunca guarda llamadas a Supabase ni a otros dominios. */
const CACHE = 'opsboss-shell-v30';
const BASE = new URL('./', self.location).pathname; // '/opsboss/' en github.io, '/' en tasquill.com
const SHELL = ['./', './index.html', './styles.css', './app.js', './config.js', './manifest.webmanifest', './icons/icon-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || !url.pathname.startsWith(BASE)) return;
  e.respondWith(fetch(req).then(res => {
    if (res.ok && res.type === 'basic') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('./index.html'))));
});

self.addEventListener('push',event=>{
  event.waitUntil(self.registration.showNotification('Tasquill',{
    body:'You have a work reminder. Open Tasquill to review it.',
    tag:'tasquill-work',renotify:true,icon:BASE+'icons/icon-192.png'
  }));
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  const target=new URL('./#/reminders',self.registration.scope).href;
  event.waitUntil((async()=>{
    const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const open=windows.find(w=>w.url.split('#')[0]===target.split('#')[0]);
    if(open){
      await open.focus();
      open.postMessage({type:'tasquill-open-reminders'});
      return;
    }
    return self.clients.openWindow(target);
  })());
});
