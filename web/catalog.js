'use strict';
globalThis.RCatalog = (function catalogFactory(){
'use strict';
const source='https://www.resursecrestine.ro/programe-crestine/136877/cantarile-de-pe-resurse-crestine-in-format-open-song-24-603-cantari';
const MAX_ARCHIVE=160*1024*1024,MAX_TOTAL=320*1024*1024,MAX_ENTRY=512*1024,MAX_COUNT=50000;
const normalized=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
const fail=s=>{throw Error(s)};
const tick=()=>new Promise(r=>setTimeout(r,0));
const CRC=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);return c>>>0});
function crc32(bytes){let c=0xffffffff;for(const b of bytes)c=(c>>>8)^CRC[(c^b)&255];return (c^0xffffffff)>>>0}
function view(bytes){return new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)}
async function bytes(blob,start,end){return new Uint8Array(await blob.slice(start,end).arrayBuffer())}
async function zipEntries(blob){
 if(blob.size>MAX_ARCHIVE||blob.size<22)fail('Arhiva ZIP este prea mare sau invalidă (maximum 160 MiB).');
 const start=Math.max(0,blob.size-65557),tail=await bytes(blob,start,blob.size),v=view(tail);let e=-1;
 for(let i=tail.length-22;i>=0;i--)if(v.getUint32(i,true)===0x06054b50&&i+22+v.getUint16(i+20,true)===tail.length){e=i;break}
 if(e<0)fail('Nu este o arhivă ZIP validă. Pentru RAR/7z, dezarhivează mai întâi fișierele OpenSong.');
 const count=v.getUint16(e+10,true),len=v.getUint32(e+12,true),offset=v.getUint32(e+16,true);
 if(v.getUint16(e+4,true)||v.getUint16(e+6,true)||v.getUint16(e+8,true)!==count||count===65535||count>MAX_COUNT||len===0xffffffff||offset===0xffffffff||offset+len>start+e||len>40*1024*1024)fail('Arhivă ZIP multipart sau ZIP64 nesuportată.');
 const cd=await bytes(blob,offset,offset+len),d=view(cd),out=[];let p=0,total=0;
 for(let i=0;i<count;i++){
  if(p+46>cd.length||d.getUint32(p,true)!==0x02014b50)fail('Director ZIP deteriorat.');
  const flags=d.getUint16(p+8,true),method=d.getUint16(p+10,true),crc=d.getUint32(p+16,true),compressed=d.getUint32(p+20,true),size=d.getUint32(p+24,true),n=d.getUint16(p+28,true),extra=d.getUint16(p+30,true),comment=d.getUint16(p+32,true),disk=d.getUint16(p+34,true),local=d.getUint32(p+42,true),end=p+46+n+extra+comment;
  if(end>cd.length||disk||local>=offset)fail('Intrare ZIP invalidă.');
  const name=new TextDecoder('utf-8').decode(cd.subarray(p+46,p+46+n));p=end;
  if(name.endsWith('/')||name.endsWith('\\')||/(^|[\\/])(__MACOSX|\.DS_Store)([\\/]|$)/i.test(name)||/\.(png|jpe?g|gif|pdf|mp3|wav|m4a|srt|vtt|exe|dll|zip|rar|7z)$/i.test(name))continue;
  if(flags&1||![0,8].includes(method)||size>MAX_ENTRY||compressed>MAX_ENTRY+65536||!size){out.push({name,skip:true});continue}
  total+=size;if(total>MAX_TOTAL)fail('Arhiva dezarhivată depășește 320 MiB.');
  out.push({name,flags,method,crc,compressed,size,local,offset});
 }
 return out;
}
async function readEntry(blob,e){
 const head=await bytes(blob,e.local,e.local+30);if(head.length!==30)fail('Antet ZIP trunchiat.');const v=view(head);
 if(v.getUint32(0,true)!==0x04034b50||v.getUint16(8,true)!==e.method||(v.getUint16(6,true)&1))fail('Antet ZIP incompatibil.');
 const start=e.local+30+v.getUint16(26,true)+v.getUint16(28,true),end=start+e.compressed;if(end>e.offset)fail('Date ZIP în afara arhivei.');
 let result;
 if(e.method===0){result=await bytes(blob,start,end)}
 else{
  let ds;try{ds=new DecompressionStream('deflate-raw')}catch{fail('Browserul nu poate dezarhiva ZIP. Actualizează iOS sau dezarhivează arhiva în Fișiere și selectează fișierele OpenSong.')}
  const reader=blob.slice(start,end).stream().pipeThrough(ds).getReader();result=new Uint8Array(e.size);let p=0;try{for(;;){const {done,value}=await reader.read();if(done)break;if(p+value.length>result.length)fail('Dimensiune ZIP invalidă.');result.set(value,p);p+=value.length}if(p!==e.size)fail('Fișier ZIP incomplet.')}finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
 }
 if(result.length!==e.size||crc32(result)!==e.crc)fail('Verificarea CRC a fișierului ZIP a eșuat.');return result
}
function decode(b){
 if(b[0]===255&&b[1]===254||b[0]===60&&b[1]===0)return new TextDecoder('utf-16le',{fatal:true}).decode(b);
 if(b[0]===254&&b[1]===255||b[0]===0&&b[1]===60)return new TextDecoder('utf-16be',{fatal:true}).decode(b);
 const head=new TextDecoder('utf-8').decode(b.subarray(0,200)),enc=head.match(/<\?xml[^>]+encoding\s*=\s*['"]([^'"]+)['"]/i)?.[1];
 if(enc&&/^(utf-8|windows-1250|windows-1252|iso-8859-2|iso-8859-1|us-ascii)$/i.test(enc))return new TextDecoder(enc,{fatal:true}).decode(b);
 try{return new TextDecoder('utf-8',{fatal:true}).decode(b)}catch{return new TextDecoder('windows-1250').decode(b)}
}
function label(tag){const s=tag.trim(),m=s.match(/^([VCBPT])\s*(\d*)$/i);if(m){let k={V:'Strofa',C:'Refren',B:'Punte',P:'Punte – Pre-refren',T:'Final'}[m[1].toUpperCase()];return k+(m[2]?' '+m[2]:'')}if(/^\d+$/.test(s))return 'Strofa '+s;if(/^(refren|strofa|punte|intro|final)/i.test(s))return s;return 'Strofa – '+s}
function addChords(line,chords){const positions=[...chords.matchAll(/\S+/g)].map(m=>({i:Math.min(line.length,m.index),chord:m[0].replace(/[{}]/g,'')}));let out=line;for(let i=positions.length-1;i>=0;i--){const a=positions[i];if(a.chord)out=out.slice(0,a.i)+'{'+a.chord+'}'+out.slice(a.i)}return out}
function convertLyrics(raw){
 let blocks=[],current={label:'',lines:[]},chords='';
 const flush=()=>{if(current.lines.some(s=>s.trim()))blocks.push(current);current={label:'',lines:[]};chords=''};
 for(let line of String(raw??'').replace(/\r\n?/g,'\n').split('\n')){
  const tag=line.trim().match(/^\[([^\]]+)\]$/);if(tag){flush();current.label=label(tag[1]);continue}
  if(!line.trim()){continue}if(line.startsWith(';'))continue;if(line.startsWith('.')){chords=line.slice(1);continue}
  line=line.startsWith(' ')?line.slice(1):line;let text=line.replace(/\|\|?/g,'\n');if(chords){text=addChords(text,chords);chords=''}current.lines.push(text.replace(/[ \t]+$/g,''))
 }
 flush();return blocks.map((b,i)=>'['+(b.label||'Strofa '+(i+1))+']\n'+b.lines.join('\n')).join('\n\n').trim()
}
const unique=a=>[...new Set(a.map(x=>x.trim()).filter(Boolean))];
function parseXML(text,name=''){
 if(/<!DOCTYPE|<!ENTITY/i.test(text))return null;
 const doc=new DOMParser().parseFromString(text,'application/xml'),root=doc.documentElement;
 if(!root||root.localName.toLowerCase()!=='song'||doc.getElementsByTagName('parsererror').length)return null;
 const field=n=>[...root.children].find(x=>x.localName.toLowerCase()===n)?.textContent?.trim()||'';
 const title=(field('title')||name.split(/[\\/]/).pop().replace(/\.xml$/i,'')).trim().slice(0,400),raw=field('lyrics'),lyrics=convertLyrics(raw);
 if(!title||!lyrics||lyrics.length>200000)return null;
 const record={title,lyrics,key:field('key').slice(0,100),author:field('author').slice(0,1000),copyright:field('copyright').slice(0,2000),presentation:field('presentation').slice(0,1000),number:field('hymn_number').slice(0,100),ccli:field('ccli').slice(0,100),categories:unique((field('theme')+';'+field('alttheme')).split(/[;\n,|]/).map(s=>s.trim().slice(0,100))).slice(0,40),filename:name.slice(-500)};return {...(globalThis.RText?globalThis.RText.cleanRecord(record):record),sourceExact:true}
}
async function identify(record){const b=new TextEncoder().encode(normalized(record.title)+'\0'+record.lyrics.trim().normalize('NFC'));const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',b));return Array.from(digest,x=>x.toString(16).padStart(2,'0')).join('')}
let conn;
function open(){return conn??=new Promise((resolve,reject)=>{const r=indexedDB.open('repertoriu-catalog',1);r.onupgradeneeded=()=>{for(const n of ['songs','index'])r.result.createObjectStore(n,{keyPath:'id'})};r.onsuccess=()=>{r.result.onversionchange=()=>{r.result.close();conn=null};resolve(r.result)};r.onerror=()=>{conn=null;reject(r.error)};r.onblocked=()=>reject(Error('Închide celelalte ferestre Repertoriu.'))})}
function req(r){return new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
async function list(){const d=await open(),local=await req(d.transaction('index').objectStore('index').getAll()),shared=await globalThis.RSharedCatalog.load();return [...new Map([...local,...shared].map(r=>[r.id,r])).values()]}
async function get(id){const d=await open(),local=await req(d.transaction('songs').objectStore('songs').get(id));return (await globalThis.RSharedCatalog.get(id).catch(()=>undefined))||local}
async function count(){const d=await open();return req(d.transaction('index').objectStore('index').count())}
async function write(records){const d=await open();return new Promise((resolve,reject)=>{const t=d.transaction(['songs','index'],'readwrite'),a=t.objectStore('songs'),b=t.objectStore('index');for(const r of records){a.put(r);b.put({id:r.id,title:r.title,author:r.author,key:r.key,categories:r.categories,number:r.number})}t.oncomplete=resolve;t.onabort=()=>reject(t.error||Error('Spațiu local insuficient.'));t.onerror=()=>{}})}
async function clear(){const d=await open();return new Promise((resolve,reject)=>{const t=d.transaction(['songs','index'],'readwrite');t.objectStore('songs').clear();t.objectStore('index').clear();t.oncomplete=resolve;t.onabort=()=>reject(t.error||Error('Ștergere eșuată.'))})}
async function importFiles(files,onProgress=()=>{},cancelled=()=>false){
 if(!globalThis.crypto?.subtle)fail('Importul necesită HTTPS.');
 const initial=await count(),sources=[],stats={total:0,read:0,valid:0,skipped:0,errors:0,added:0,count:initial,cancelled:false};
 let size=0;for(const f of files){size+=f.size;if(size>MAX_ARCHIVE)fail('Selectează maximum 160 MiB de fișiere per import.');const magic=await bytes(f,0,4);if(magic[0]===80&&magic[1]===75){const entries=await zipEntries(f);for(const e of entries)sources.push({f,e})}else if(/\.(rar|7z)$/i.test(f.name)||magic[0]===82&&magic[1]===97&&magic[2]===114){fail('Format RAR/7z nesuportat. Dezarhivează mai întâi, apoi selectează fișierele OpenSong.')}else sources.push({f,e:null})}
 stats.total=sources.length;if(stats.total>MAX_COUNT)fail('Maximum 50.000 fișiere per import.');if(!stats.total)fail('Arhiva nu conține fișiere OpenSong.');
 let batch=[];
 async function flush(){if(batch.length){const out=await Promise.all(batch.map(async r=>({...r,id:await identify(r)})));await write(out);batch=[]}stats.count=await count();stats.added=stats.count-initial;onProgress({...stats})}
 for(const {f,e} of sources){
  if(cancelled()){stats.cancelled=true;break}
  stats.read++;
  if(e?.skip||(!e&&f.size>MAX_ENTRY)){stats.skipped++}else{
   try{const b=e?await readEntry(f,e):await bytes(f,0,f.size),record=parseXML(decode(b),e?.name||f.name);if(record){batch.push(record);stats.valid++}else stats.skipped++}catch(error){if(String(error.message).includes('Browserul nu poate dezarhiva'))throw error;stats.errors++}
  }
  if(batch.length>=150||stats.read%250===0){await flush();await tick()}
 }
 await flush();return stats
}
function search(index,query,category=''){const words=normalized(query).split(' ').filter(Boolean),cat=normalized(category);return index.filter(r=>(!cat||r.categories.some(x=>normalized(x)===cat))&&words.every(w=>normalized(r.title+' '+r.author+' '+r.number).includes(w)))}
return {source,crc32,zipEntries,readEntry,decode,convertLyrics,parseXML,list,get,count,clear,importFiles,search}
})();
