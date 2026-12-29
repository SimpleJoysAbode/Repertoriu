'use strict';
const CACHE='repertoriu-shell-static-v0.9.12';
const ASSETS=['./','./index.html','./style.css?v=102','./config.js?v=102','./text.js?v=102','./model.js?v=102','./store.js?v=102','./cloud.js?v=102','./catalog-shared.js?v=102','./catalog-worker.js?v=102','./catalog.js?v=102','./library.js?v=102','./update.js?v=102','./activity.js?v=102','./churches.js?v=102','./churches-seed.json?v=102','./follow.js?v=102','./voice.js?v=102','./voice-worker.js?v=102','./voice-capture.js?v=102','./app.js?v=102','./manifest.webmanifest','./manifest.webmanifest?v=102','./icon.svg','./icon-192.png','./icon-512.png','./icon-32.png?v=102','./icon-180.png?v=102','./icon-192.png?v=102','./icon-512.png?v=102','./icon-maskable.png?v=102','./lauda-home-180.png','./lauda-home-192.png','./lauda-home-512.png','./lauda-home-maskable.png','./apple-touch-icon.png','./apple-touch-icon-precomposed.png'];
const RELEASE=new URL(ASSETS.find(x=>x.startsWith('./app.js?')),self.registration.scope).searchParams.get('v');
const shellPrefix='repertoriu-shell-',root=new URL('./',self.registration.scope).href;
const acknowledged=new Map();
const inScope=c=>typeof c?.url==='string'&&c.url.startsWith(root);
async function windows(){return (await self.clients.matchAll({type:'window',includeUncontrolled:true})).filter(inScope)}
async function trimOldShells(){
 const clients=await windows();
 if(clients.some(c=>acknowledged.get(c.id)!==RELEASE))return;
 const keys=await caches.keys(),pos=keys.indexOf(CACHE);if(pos<0)return;
 const before=keys.slice(0,pos).filter(k=>k.startsWith(shellPrefix));
 await Promise.all(before.slice(0,Math.max(0,before.length-2)).map(k=>caches.delete(k)));
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
 try{
  const cache=await caches.open(CACHE);
  await cache.addAll(ASSETS.map(p=>new Request(new URL(p,root),{cache:'reload'})));
  const html=await cache.match(new URL('./index.html',root).href),entry=await html?.text();
  if(!entry||!entry.includes('app.js?v='+RELEASE+'"')||!entry.includes('update.js?v='+RELEASE+'"'))throw Error('Incomplete or mismatched release');
  await self.skipWaiting();
 }catch(error){await caches.delete(CACHE);throw error}
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 await self.clients.claim();
 for(const client of await windows())client.postMessage({type:'REPERTORIU_ACTIVATED',release:RELEASE});
 await trimOldShells().catch(()=>{});
})()));
self.addEventListener('message',e=>{
 if(!inScope(e.source))return;
 if(e.data?.type==='REPERTORIU_VERSION'){e.ports[0]?.postMessage({release:RELEASE});return}
 if(e.data?.type==='REPERTORIU_READY'&&e.data.release===RELEASE){acknowledged.set(e.source.id,RELEASE);e.waitUntil(trimOldShells().catch(()=>{}))}
});
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==self.location.origin||!u.href.startsWith(root))return;
 const rootPath=new URL(root).pathname;
 if(e.request.mode==='navigate'&&(u.pathname===rootPath||u.pathname===rootPath+'index.html')){
  // The active worker owns a verified shell, including offline.
  e.respondWith(caches.open(CACHE).then(async c=>(await c.match(new URL('./index.html',root).href))||fetch(e.request,{cache:'no-store'})));return
 }
 if(ASSETS.some(p=>new URL(p,root).href===u.href)){
  e.respondWith(caches.open(CACHE).then(async c=>(await c.match(e.request))||fetch(e.request)));return
 }
 // Older readers may still need their exact versioned scripts.
 if(u.pathname.startsWith(rootPath)&&/^[^/]+\.(?:js|css)$/.test(u.pathname.slice(rootPath.length))&&/^\d+$/.test(u.searchParams.get('v')||'')){
  e.respondWith((async()=>{for(const k of (await caches.keys()).filter(k=>k.startsWith(shellPrefix)).reverse()){const hit=await (await caches.open(k)).match(e.request);if(hit)return hit}return fetch(e.request)})())
 }
});
