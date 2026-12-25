'use strict';
const CACHE='repertoriu-shell-static-v0.7.0';
const ASSETS=['./','./index.html','./style.css','./config.js','./text.js','./model.js','./store.js','./cloud.js','./catalog-shared.js','./catalog.js','./library.js','./app.js','./manifest.webmanifest','./icon.svg','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('repertoriu-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==self.location.origin)return;
 if(e.request.mode==='navigate'){e.respondWith(caches.match('./index.html').then(c=>c||fetch(e.request)));return}
 if(!ASSETS.some(p=>new URL(p,self.registration.scope).href===u.href))return;
 e.respondWith(caches.match(e.request).then(c=>c||fetch(e.request)));
});