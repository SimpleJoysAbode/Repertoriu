'use strict';
globalThis.RSharedCatalog = (function sharedFactory(){
 'use strict';
 const CACHE='repertoriu-shared-catalog-v1',MAX_INDEX=32*1024*1024,MAX_CHUNK=2*1024*1024,MAX_COUNT=50000;
 const sha=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
 const text=(x,max)=>typeof x==='string'&&x.length<=max;
 const meta=r=>r&&sha(r.id)&&text(r.title,400)&&r.title.trim()&&text(r.author,1000)&&text(r.key,100)&&text(r.number,100)&&Array.isArray(r.categories)&&r.categories.length<=40&&r.categories.every(x=>text(x,100));
 const err=s=>{throw Error(s)};
 let manifest=null,rows=[],lookup=new Map(),pending=null,chunkLoads=new Map(),status={state:'unknown',count:0,offline:false,error:''};
 function validateManifest(m){
  if(!m||m.schema!==1||!Number.isInteger(m.count)||m.count<0||m.count>MAX_COUNT||!Array.isArray(m.shards)||m.shards.length>MAX_COUNT)err('Manifest catalog invalid.');
  if(m.state==='awaiting-source'&&m.count===0&&m.index===null&&m.shards.length===0)return m;
  if(m.state!=='ready'||m.count<1||typeof m.version!=='string'||!/^[a-f0-9]{16}$/.test(m.version)||!m.index||!m.shards.length)err('Catalogul nu are o versiune validă.');
  const prefix='catalog/'+m.version+'/';
  if(m.index.path!==prefix+'index.json'||!sha(m.index.sha256))err('Indexul catalogului este invalid.');
  let count=0;for(let i=0;i<m.shards.length;i++){let s=m.shards[i];if(!s||s.path!==prefix+'part-'+String(i).padStart(4,'0')+'.json'||!sha(s.sha256)||!Number.isInteger(s.count)||s.count<1||s.count>200)err('Segment catalog invalid.');count+=s.count}
  if(count!==m.count)err('Numărul segmentelor nu corespunde.');return m;
 }
 function validateIndex(a,m){
  if(!Array.isArray(a)||a.length!==m.count)err('Index catalog incomplet.');
  let ids=new Set(),counts=m.shards.map(()=>0);
  for(const r of a){if(!meta(r)||ids.has(r.id)||!Number.isInteger(r.shard)||r.shard<0||r.shard>=m.shards.length)err('Înregistrare index invalidă.');ids.add(r.id);counts[r.shard]++}
  if(counts.some((n,i)=>n!==m.shards[i].count))err('Indexul nu corespunde segmentelor.');return a;
 }
 function validateChunk(a,expected){
  if(!Array.isArray(a)||a.length!==expected.length)err('Segment catalog incomplet.');
  const wanted=new Map(expected.map(r=>[r.id,r]));
  for(const r of a){let x=wanted.get(r?.id);if(!x||!meta(r)||r.title!==x.title||r.author!==x.author||r.key!==x.key||r.number!==x.number||JSON.stringify(r.categories)!==JSON.stringify(x.categories)||!text(r.lyrics,200000)||!r.lyrics.trim()||!text(r.copyright,2000)||!text(r.presentation,1000)||!text(r.ccli,100)||!text(r.filename,500))err('Conținut catalog invalid.');wanted.delete(r.id)}
  return a;
 }
 function url(path){return new URL('./'+path,location.href).href}
 async function storage(){try{return await caches.open(CACHE)}catch{return null}}
 async function digest(bytes){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('')}
 async function read(response,max,hash){
  if(!response?.ok)err('Fișier catalog indisponibil.');
  const advertised=Number(response.headers.get('Content-Length')||0);if(advertised>max)err('Fișier catalog prea mare.');
  const b=await response.arrayBuffer();if(b.byteLength>max)err('Fișier catalog prea mare.');
  if(hash&&await digest(b)!==hash)err('Verificarea integrității catalogului a eșuat.');
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(b));
 }
 async function asset(desc,max,validate){
  const u=url(desc.path),cache=await storage();let saved=cache&&await cache.match(u);
  if(saved){try{return {data:validate(await read(saved,max,desc.sha256)),cached:true}}catch{await cache.delete(u).catch(()=>{})}}
  let response=await fetch(u,{cache:'no-store',credentials:'same-origin'}),copy=response.clone(),data=validate(await read(response,max,desc.sha256)),cached=false;
  if(cache){try{await cache.put(u,copy);cached=true}catch{}}
  return {data,cached};
 }
 function set(m,index,offline){
  manifest=m;rows=index;lookup=new Map(index.map(r=>[r.id,r]));chunkLoads.clear();
  status={state:m.state,count:m.count,offline,error:''};return rows;
 }
 async function load(){
  if(pending)return pending;
  pending=(async()=>{
   const u=url('catalog/manifest.json'),cache=await storage();
   async function loadVersion(response,offline){
    const copy=response.clone(),m=validateManifest(await read(response,128*1024));
    const a=m.count?(await asset(m.index,MAX_INDEX,x=>validateIndex(x,m))).data:[];
    if(!offline&&cache){try{await cache.put(u,copy)}catch{}}
    return set(m,a,offline)
   }
   try{
    const r=await fetch(u,{cache:'no-store',credentials:'same-origin'});
    if(r.status===404){manifest=null;rows=[];lookup.clear();status={state:'awaiting-source',count:0,offline:false,error:''};if(cache)await cache.delete(u).catch(()=>{});return rows}
    return await loadVersion(r,false)
   }catch(e){
    try{const saved=cache&&await cache.match(u);if(saved)return await loadVersion(saved,true)}catch{}
    status={state:'unavailable',count:rows.length,offline:true,error:e.message};return rows
   }
  })().finally(()=>{pending=null});return pending;
 }
 async function part(i){
  const m=manifest;if(!m?.count)err('Catalogul central nu este disponibil.');
  const key=m.version+'/'+i;if(chunkLoads.has(key))return chunkLoads.get(key);
  const expected=rows.filter(r=>r.shard===i);
  const promise=asset(m.shards[i],MAX_CHUNK,a=>validateChunk(a,expected)).finally(()=>chunkLoads.delete(key));chunkLoads.set(key,promise);return promise;
 }
 async function get(id){const r=lookup.get(id);if(!r)return undefined;const p=await part(r.shard);return p.data.find(x=>x.id===id)}
 async function prefetch(onProgress=()=>{},cancelled=()=>false){
  if(!manifest?.count)await load();if(!manifest?.count)err('Catalogul central nu este publicat.');
  const m=manifest;let done=0,saved=0;for(let i=0;i<m.shards.length;i++){if(cancelled())break;if(manifest!==m)err('Catalogul a fost actualizat. Reîncearcă.');const p=await part(i);done++;if(p.cached)saved++;onProgress({done,saved,total:m.shards.length})}
  return {done,saved,total:m.shards.length};
 }
 return {load,get,prefetch,status:()=>({...status}),validateManifest,validateIndex,validateChunk};
})();
