const CACHE='opsboss-shell-v42';
const BASE=new URL('./',self.location).pathname;
const SDK='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js';
const assets=['styles.css?v=20270102-workspace','app.js?v=20270102-operations','config.js?v=20261223-leads','proposal-view.js?v=20270102-workspace','cwo-view.js?v=20261223-leads','manifest.webmanifest','icons/icon-192.png'];
const keys=new Set(assets.map(x=>new URL(x,self.location).href));
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(CACHE);
 await c.addAll(['./index.html',...assets.slice(0,5)].map(x=>new Request(new URL(x,self.location),{cache:'reload'})));
 try{const r=await fetch(SDK,{mode:'cors',credentials:'omit',signal:AbortSignal.timeout(5000)});if(r.ok)await c.put(SDK,r)}catch{}
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 await self.clients.claim();
 const keys=await caches.keys();
 await Promise.all(keys.filter(k=>k.startsWith('opsboss-shell-')&&k!==CACHE).map(k=>caches.delete(k)));
})()));
self.addEventListener('fetch',e=>{
 const req=e.request,u=new URL(req.url);
 if(req.method!=='GET')return;
 const page=req.mode==='navigate'&&u.origin===self.location.origin&&[BASE,BASE+'index.html'].includes(u.pathname);
 if(!page&&!keys.has(u.href)&&!(u.href===SDK&&req.mode==='cors'))return;
 e.respondWith((async()=>{
  const cached=await caches.match(page?'./index.html':req,{cacheName:CACHE}).catch(()=>null);
  if(cached&&u.href===SDK)return cached;
  const network=fetch(req,{cache:'no-cache'}).then(r=>!r.ok&&cached?cached:r).catch(()=>cached||Response.error());
  if(!cached)return network;
  return Promise.race([network,new Promise(resolve=>setTimeout(()=>resolve(cached),3500))]);
 })());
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
