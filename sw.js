'use strict';
const CACHE='repertoriu-shell-static-v0.8.0';
const ASSETS=['./','./index.html','./style.css?v=080','./config.js?v=080','./text.js?v=080','./model.js?v=080','./store.js?v=080','./cloud.js?v=080','./catalog-shared.js?v=080','./catalog-worker.js?v=080','./catalog.js?v=080','./library.js?v=080','./app.js?v=080','./manifest.webmanifest','./icon.svg','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('repertoriu-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==self.location.origin)return;
 if(!u.href.startsWith(self.registration.scope))return;
 if(e.request.mode==='navigate'){e.respondWith(caches.open(CACHE).then(async c=>{const saved=await c.match(new URL('./index.html',self.registration.scope).href);try{const r=await fetch(e.request,{cache:'no-store',signal:AbortSignal.timeout(3500)});if(r.ok)return r;return saved||r}catch(e){if(saved)return saved;throw e}}));return}
 if(!ASSETS.some(p=>new URL(p,self.registration.scope).href===u.href))return;
 e.respondWith(caches.match(e.request).then(c=>c||fetch(e.request)));
});