'use strict';
(function updater(){
 const release=new URL(document.currentScript.src).searchParams.get('v');
 const snapshotKey='repertoriu-update-view-v1',attemptKey='repertoriu-update-attempt-v1';
 const valid=v=>typeof v==='string'&&/^\d{1,8}$/.test(v);
 const newer=(a,b)=>valid(a)&&valid(b)&&Number(a)>Number(b);
 const read=k=>{try{return JSON.parse(sessionStorage.getItem(k)||'null')}catch{return null}};
 const remove=k=>{try{sessionStorage.removeItem(k)}catch{}};
 const write=(k,v)=>{try{sessionStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
 function takeSnapshot(){
  const s=read(snapshotKey);if(!s)return null;
  if(!valid(s.target)||!Number.isFinite(s.at)||Date.now()-s.at>10*60*1000){remove(snapshotKey);return null}
  if(newer(s.target,release))return null;
  remove(snapshotKey);remove(attemptKey);return s.view||null
 }
 function start({canReload,capture}){
  if(!('serviceWorker' in navigator)||location.protocol==='file:')return;
  const sw=navigator.serviceWorker;let reg=null,checking=false,lastCheck=-Infinity,inspectId=0,target=null,reloading=false,lastInteraction=Date.now();
  function inspect(){
   const controller=sw.controller;if(!controller)return;
   const id=++inspectId,channel=new MessageChannel();
   const timer=setTimeout(()=>channel.port1.close(),2500);
   channel.port1.onmessage=e=>{
    clearTimeout(timer);channel.port1.close();
    if(id!==inspectId||controller!==sw.controller)return;
    const v=e.data?.release;
    if(newer(v,release)){target=v;applyWhenSafe()}
    else if(v===release){target=null;remove(attemptKey);controller.postMessage({type:'REPERTORIU_READY',release})}
   };
   try{controller.postMessage({type:'REPERTORIU_VERSION'},[channel.port2])}catch{clearTimeout(timer);channel.port1.close()}
  }
  function applyWhenSafe(){
   if(!target||reloading||document.hidden||Date.now()-lastInteraction<1800||!canReload())return;
   const last=read(attemptKey);if(last?.target===target&&Date.now()-last.at<30000)return;
   const view=capture();if(!write(snapshotKey,{target,at:Date.now(),view}))return;
   if(!write(attemptKey,{target,at:Date.now()})){remove(snapshotKey);return}
   reloading=true;location.reload()
  }
  async function check(force=false){
   if(!reg||checking||document.hidden||navigator.onLine===false)return;
   if(!force&&Date.now()-lastCheck<20000)return;
   checking=true;lastCheck=Date.now();
   try{await reg.update()}catch{}finally{checking=false;inspect()}
  }
  function resume(){inspect();applyWhenSafe();check()}
  for(const event of ['pointerdown','keydown','input','touchstart','scroll'])document.addEventListener(event,()=>{lastInteraction=Date.now()},{passive:true,capture:true});
  sw.addEventListener('controllerchange',()=>{target=null;inspect()});
  sw.addEventListener('message',e=>{if(e.data?.type==='REPERTORIU_ACTIVATED')inspect()});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)resume()});
  window.addEventListener('pageshow',resume);window.addEventListener('focus',resume);
  window.addEventListener('online',()=>{inspect();check(true)});
  sw.register('./sw.js',{updateViaCache:'none'}).then(r=>{
   reg=r;
   r.addEventListener('updatefound',()=>{const w=r.installing;w?.addEventListener('statechange',()=>{if(w.state==='activated')inspect()})});
   inspect();check(true)
  }).catch(()=>{});
  setInterval(()=>{if(!document.hidden){inspect();check()}},60000);
  setInterval(applyWhenSafe,1000);
 }
 globalThis.RUpdate={release,newer,takeSnapshot,start};
})();
