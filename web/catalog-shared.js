'use strict';
globalThis.RSharedCatalog = (function sharedFactory(){
 'use strict';
 const CACHE='repertoriu-shared-catalog-v1',MAX_INDEX=32*1024*1024,MAX_CHUNK=2*1024*1024,MAX_COUNT=50000;
 const sha=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
 const text=(x,max)=>typeof x==='string'&&x.length<=max;
 const meta=r=>r&&sha(r.id)&&text(r.title,400)&&r.title.trim()&&text(r.author,1000)&&text(r.key,100)&&text(r.number,100)&&Array.isArray(r.categories)&&r.categories.length<=40&&r.categories.every(x=>text(x,100));
 const err=s=>{throw Error(s)};
 let manifest=null,rows=[],lookup=new Map(),packedRecords=null,packedSaved=false,packedClient=null,pending=null,chunkLoads=new Map(),listeners=new Set(),status={state:'unknown',count:0,offline:false,error:''};
 function validateManifest(m){
  if(!m||m.schema!==1||!Number.isInteger(m.count)||m.count<0||m.count>MAX_COUNT||!Array.isArray(m.shards)||m.shards.length>MAX_COUNT)err('Manifest catalog invalid.');
  if(m.state==='awaiting-source'&&m.count===0&&m.index===null&&m.shards.length===0){if(m.packed)validatePackDescriptor(m.packed);return m}
  if(m.state!=='ready'||m.count<1||typeof m.version!=='string'||!/^[a-f0-9]{16}$/.test(m.version)||!m.index||!m.shards.length)err('Catalogul nu are o versiune validă.');
  const prefix='catalog/'+m.version+'/';
  if(m.index.path!==prefix+'index.json'||!sha(m.index.sha256))err('Indexul catalogului este invalid.');
  let count=0;for(let i=0;i<m.shards.length;i++){let s=m.shards[i];if(!s||s.path!==prefix+'part-'+String(i).padStart(4,'0')+'.json'||!sha(s.sha256)||!Number.isInteger(s.count)||s.count<1||s.count>200)err('Segment catalog invalid.');count+=s.count}
  if(count!==m.count)err('Numărul segmentelor nu corespunde.');return m;
 }
 function validatePackDescriptor(d){
  if(!d||d.path!=='repertoriu-cantari.json.gz'||!sha(d.sha256)||!Number.isInteger(d.count)||d.count<1||d.count>MAX_COUNT)err('Descriptor arhivă GitHub invalid.');return d
 }
 function validatePack(p,d){
  validatePackDescriptor(d);
  if(!p||p.schema!==1||!Array.isArray(p.songs)||p.songs.length!==d.count)err('Arhiva nu conține numărul așteptat de cântări.');
  const ids=new Set();
  for(const r of p.songs){
   if(!meta(r)||ids.has(r.id)||!text(r.lyrics,200000)||!r.lyrics.trim()||!text(r.copyright,2000)||!text(r.presentation,1000)||!text(r.ccli,100)||!text(r.filename,500)||!text(r.sourceId,100)||!/^\d+$/.test(r.sourceId))err('Cântare invalidă în arhiva comună.');
   ids.add(r.id)
  }
  return p.songs
 }
 function buildPackedRow(r,i){
  const T=globalThis.RText,normalize=s=>(T?T.searchText(s):String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()).replace(/\biisus\b/g,'isus').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const ro=T&&T.romanian(r.title+'\n'+r.lyrics.slice(0,1800)),title=T?T.cleanTitle(r,ro):r.title,author=T?T.base(r.author,ro):r.author;
  return {id:r.id,title,author,key:r.key,number:r.number,categories:r.categories,sourceId:r.sourceId,catalogNumber:i+1,searchReady:true,searchText:normalize(r.lyrics.replace(/\{[^}]*\}/g,'').replace(/^\[[^\]\n]*\]$/gm,''))}
 }
 function buildPackedIndex(songs){return songs.map(buildPackedRow)}
 function progress(phase,detail='',fraction=null){for(const f of listeners){try{f({phase,detail,fraction})}catch{}}}
 function createWorker(){
  const worker=new Worker(new URL('./catalog-worker.js?v=097',location.href)),requests=new Map();let seq=0,dead=false;
  function close(error){dead=true;worker.terminate();for(const p of requests.values()){clearTimeout(p.timer);p.reject(error)}requests.clear()}
  worker.onmessage=e=>{const m=e.data;if(m.type==='progress'){progress(m.phase,m.detail,m.fraction);return}if(m.type==='saved'){if(packedClient===client){packedSaved=true;status={...status,cached:true}}return}const p=requests.get(m.id);if(!p)return;requests.delete(m.id);clearTimeout(p.timer);if(m.error)p.reject(Error(m.error));else p.resolve(m.result)};
  worker.onerror=e=>close(Error(e.message||'Procesorul colecției nu este disponibil.'));
  const client={close,get dead(){return dead},call(action,args={}){if(dead)return Promise.reject(Error('Procesorul colecției a fost oprit.'));return new Promise((resolve,reject)=>{const id=++seq,timer=setTimeout(()=>close(Error('Încărcarea colecției a durat prea mult.')),90000);requests.set(id,{resolve,reject,timer});worker.postMessage({id,action,...args})})}};return client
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
  manifest=m;rows=index;lookup=new Map(index.map(r=>[r.id,r]));packedRecords=null;packedClient?.close(Error('Catalog actualizat.'));packedClient=null;packedSaved=false;chunkLoads.clear();
  status={state:m.state,count:m.count,offline,error:''};return rows;
 }
 async function loadPack(desc){
  validatePackDescriptor(desc);
  const remote='https://raw.githubusercontent.com/SimpleJoysAbode/Repertoriu/catalog-data/'+desc.path+'?v='+desc.sha256;
  if(manifest?.version===desc.sha256.slice(0,16)&&((packedClient&&!packedClient.dead)||packedRecords)&&rows.length===desc.count)return true;
  if(typeof Worker==='function'&&typeof document!=='undefined'){
   let client;try{client=createWorker();const result=await client.call('open',{desc,remote});if(!Array.isArray(result.rows)||result.rows.length!==desc.count||result.rows.some(r=>globalThis.RText.isPlaceholderTitle(r.title)))throw Error('Index incomplet.');set({state:'ready',count:result.rows.length,version:desc.sha256.slice(0,16)},result.rows,!navigator.onLine);packedClient=client;packedSaved=!!result.cached;status={...status,packed:true,cached:packedSaved,prepared:!!result.prepared};return true}catch(e){client?.close(e);progress('cache','Se încearcă modul compatibil…')}
  }
  const cache=await storage();
  // Cache the verified compressed bytes, not a second uncompressed copy.
  let response=cache&&await cache.match(remote);
  async function decode(r){
   if(!r?.ok)err('Arhiva GitHub nu este disponibilă.');
   const max=16*1024*1024,expanded=64*1024*1024;
   if(Number(r.headers.get('Content-Length')||0)>max)err('Arhiva GitHub este prea mare.');
   const b=await r.arrayBuffer();
   if(b.byteLength>max||await digest(b)!==desc.sha256)err('Integritatea arhivei nu corespunde versiunii așteptate.');
   if(!globalThis.DecompressionStream)err('Browserul nu poate decomprima colecția. Actualizează iOS.');
   const reader=new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
   const decoder=new TextDecoder('utf-8',{fatal:true});let size=0,parts=[];
   try{for(;;){const x=await reader.read();if(x.done)break;size+=x.value.byteLength;if(size>expanded)err('Colecția decomprimată este prea mare.');parts.push(decoder.decode(x.value,{stream:true}))}parts.push(decoder.decode())}finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
   const songs=validatePack(JSON.parse(parts.join('')),desc);
   return {b,songs}
  }
  let decoded,saved=false;
  if(response){try{decoded=await decode(response);saved=true}catch{await cache.delete(remote).catch(()=>{})}}
  if(!decoded){
   progress('download','Se descarcă biblioteca…');response=await fetch(remote,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(60000)});
   if(response.status===404)err('Fișierul colecției nu este disponibil temporar.');
   decoded=await decode(response);
   if(cache){try{await cache.put(remote,new Response(decoded.b,{headers:{'Content-Type':'application/gzip'}}));saved=true}catch{}}
  }
  progress('index','Se pregătește indexul de căutare…');const index=[];for(let i=0;i<decoded.songs.length;i+=250){for(let j=i;j<Math.min(i+250,decoded.songs.length);j++)index.push(buildPackedRow(decoded.songs[j],j));progress('index',index.length.toLocaleString('ro-RO')+' cântări',index.length/decoded.songs.length);await new Promise(r=>setTimeout(r,0))}
  set({state:'ready',count:index.length,version:desc.sha256.slice(0,16)},index,!navigator.onLine);
  packedRecords=new Map(decoded.songs.map((r,i)=>[r.id,{...r,catalogNumber:i+1}]));packedSaved=saved;
  status={...status,packed:true,cached:saved};
  return true
 }
 async function load(){
  if(pending)return pending;
  pending=(async()=>{
   const u=url('catalog/manifest.json'),cache=await storage();
   async function loadVersion(response,offline){
    const copy=response.clone(),m=validateManifest(await read(response,128*1024));
    if(m.packed&&await loadPack(m.packed)){if(!offline&&cache){try{await cache.put(u,copy)}catch{}}return rows}
    const a=m.count?(await asset(m.index,MAX_INDEX,x=>validateIndex(x,m))).data:[];
    if(!offline&&cache){try{await cache.put(u,copy)}catch{}}
    return set(m,a,offline)
   }
   try{
    progress('manifest','Se verifică versiunea colecției…');const r=await fetch(u,{cache:'no-store',credentials:'same-origin',signal:AbortSignal.timeout(3500)});
    if(r.status===404)err('Manifestul colecției lipsește temporar.');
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
 async function get(id){if(packedClient)return packedClient.call('get',{songId:id});if(packedRecords){const r=packedRecords.get(id);return r?{...globalThis.RText.cleanRecord(r),sourceExact:true,title:globalThis.RText.isPlaceholderTitle(lookup.get(id)?.title)?globalThis.RText.cleanTitle(r):lookup.get(id).title}:undefined;}const r=lookup.get(id);if(!r)return undefined;const p=await part(r.shard);const record=p.data.find(x=>x.id===id);return record?{...record,sourceExact:true}:undefined}
 async function prefetch(onProgress=()=>{},cancelled=()=>false){
  if(!manifest?.count)await load();if(!manifest?.count)err('Catalogul central nu este publicat.');
  if(packedRecords||packedClient){onProgress({done:1,saved:packedSaved?1:0,total:1});return {done:1,saved:packedSaved?1:0,total:1}}
  const m=manifest;let done=0,saved=0;for(let i=0;i<m.shards.length;i++){if(cancelled())break;if(manifest!==m)err('Catalogul a fost actualizat. Reîncearcă.');const p=await part(i);done++;if(p.cached)saved++;onProgress({done,saved,total:m.shards.length})}
  return {done,saved,total:m.shards.length};
 }
 return {load,get,prefetch,status:()=>({...status}),subscribe(f){listeners.add(f);return ()=>listeners.delete(f)},validateManifest,validateIndex,validateChunk,validatePackDescriptor,validatePack,buildPackedIndex,buildPackedRow};
})();
