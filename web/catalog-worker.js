'use strict';
(function workerMain(){
 'use strict';
 importScripts('./text.js?v=094','./catalog-shared.js?v=094');
 const C=globalThis.RSharedCatalog,T=globalThis.RText,SIZE=180,REV='090',cacheName='repertoriu-shared-catalog-v1';
 let db=null,version='',rows=[],lookup=new Map(),raw=null,opening=null,lastChunk=null;
 const send=(phase,detail='',fraction=null)=>postMessage({type:'progress',phase,detail,fraction});
 const request=r=>new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
 function openDB(){return new Promise((resolve,reject)=>{const r=indexedDB.open('repertoriu-prepared-catalog',1);r.onupgradeneeded=()=>r.result.createObjectStore('data');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Cache indisponibil'))})}
 async function read(key){if(!db)return undefined;return request(db.transaction('data').objectStore('data').get(key))}
 function save(index,songs){if(!db)return Promise.resolve(false);return new Promise((resolve,reject)=>{const tx=db.transaction('data','readwrite'),s=tx.objectStore('data');s.clear();for(let i=0;i<songs.length;i+=SIZE)s.put(songs.slice(i,i+SIZE),version+':'+Math.floor(i/SIZE));s.put({version,index},'index');tx.oncomplete=()=>resolve(true);tx.onabort=()=>reject(tx.error||Error('Cache indisponibil'));tx.onerror=()=>{}})}
 function ready(index){rows=index;lookup=new Map(index.map((r,i)=>[r.id,i]));lastChunk=null}
 async function open(desc,remote){
  version=desc.sha256+':'+REV;send('cache','Se verifică biblioteca salvată…');
  try{db=await openDB();const snap=await read('index');if(snap?.version===version&&Array.isArray(snap.index)&&snap.index.length===desc.count&&snap.index.every(r=>r&&typeof r.title==='string'&&!T.isPlaceholderTitle(r.title))){ready(snap.index);send('ready','Biblioteca locală este pregătită.',1);return {rows,cached:true,prepared:true}}}catch{db=null}
  let cache;try{cache=await caches.open(cacheName)}catch{}
  let saved=cache&&await cache.match(remote),response=saved;
  async function download(){send('download','Se descarcă biblioteca…',0);return fetch(remote,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(60000)})}
  if(!response)response=await download();
  async function bytes(r){if(!r?.ok)throw Error('Colecția GitHub nu este disponibilă.');const reader=r.body?.getReader(),chunks=[];let total=0,last=0;const len=Number(r.headers.get('Content-Length'))||0;if(!reader){const b=new Uint8Array(await r.arrayBuffer());if(b.byteLength>16*1024*1024)throw Error('Arhiva depășește limita.');return b}try{for(;;){const x=await reader.read();if(x.done)break;total+=x.value.length;if(total>16*1024*1024)throw Error('Arhiva depășește limita.');chunks.push(x.value);if(!saved&&Date.now()-last>100){last=Date.now();send('download',(total/1048576).toFixed(1)+' MB descărcați',len?Math.min(1,total/len):null)}}const b=new Uint8Array(total);let at=0;for(const c of chunks){b.set(c,at);at+=c.length}return b}finally{await reader.cancel().catch(()=>{});reader.releaseLock()}}
  let b=await bytes(response);send('verify','Se verifică integritatea colecției…');
  const digest=async x=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',x)),n=>n.toString(16).padStart(2,'0')).join('');
  if(await digest(b)!==desc.sha256){if(!saved)throw Error('Integritatea arhivei nu corespunde.');await cache.delete(remote);saved=null;response=await download();b=await bytes(response);if(await digest(b)!==desc.sha256)throw Error('Integritatea arhivei nu corespunde.')}
  let cached=!!saved;if(!cached&&cache){try{await cache.put(remote,new Response(b,{headers:{'Content-Type':'application/gzip'}}));cached=true}catch{}}
  send('decompress','Se deschide colecția de cântări…');
  const reader=new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip')).getReader(),decoder=new TextDecoder('utf-8',{fatal:true}),parts=[];let n=0;
  try{for(;;){const x=await reader.read();if(x.done)break;n+=x.value.length;if(n>64*1024*1024)throw Error('Colecția decomprimată este prea mare.');parts.push(decoder.decode(x.value,{stream:true}))}parts.push(decoder.decode())}finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
  raw=C.validatePack(JSON.parse(parts.join('')),desc);
  send('index','Pregătim titlurile și căutarea…',0);
  const index=[];
  for(let i=0;i<raw.length;i++){index.push(C.buildPackedRow(raw[i],i));if(i%500===0)send('index',(i+1).toLocaleString('ro-RO')+' / '+raw.length.toLocaleString('ro-RO')+' cântări',i/raw.length)}
  ready(index);send('ready','Biblioteca este pregătită.',1);
  save(index,raw).then(ok=>{if(ok){raw=null;postMessage({type:'saved'})}}).catch(()=>{});
  return {rows,cached,prepared:false}
 }
 async function song(id){const i=lookup.get(id);if(i===undefined)return undefined;let r=raw?.[i];if(!r){const chunk=Math.floor(i/SIZE);let values=lastChunk?.chunk===chunk?lastChunk.values:await read(version+':'+chunk);lastChunk={chunk,values};r=values?.[i%SIZE]}if(!r||r.id!==id)throw Error('Copia locală este incompletă. Reîncarcă biblioteca.');const fixed=T.cleanRecord(r);return {...fixed,sourceExact:true,title:T.isPlaceholderTitle(rows[i].title)?fixed.title:rows[i].title,catalogNumber:i+1}}
 self.onmessage=async e=>{const {id,action,desc,remote,songId}=e.data;try{let result;if(action==='open'){if(!opening)opening=open(desc,remote).finally(()=>{opening=null});result=await opening}else if(action==='get'){if(opening)await opening;result=await song(songId)}else throw Error('Acțiune necunoscută');postMessage({id,result})}catch(e){postMessage({id,error:e.message||String(e)})}};
})();
