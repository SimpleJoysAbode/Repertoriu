'use strict';
globalThis.RLibrary = (function libraryFactory(M){
 'use strict';
 const collator=new Intl.Collator('ro',{sensitivity:'base',numeric:true});
 const norm=x=>globalThis.RText?globalThis.RText.searchText(x):M.normalize(x).replace(/\s+/g,' ');
 const searchNorm=x=>norm(x).replace(/\biisus\b/g,'isus').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const sortTitle=x=>globalThis.RText?globalThis.RText.displayTitle(x):x;
 const compare=(x,y)=>collator.compare(x.sortTitle,y.sortTitle)||collator.compare(x.ref,y.ref);
 const original=r=>String(r.catalogNumber||r.number||'').trim();
 const sourceId=s=>s.source?.catalogId||null;
 const sourceNumber=r=>{const n=original(r);return /^\d+$/.test(n)&&Number.isSafeInteger(Number(n))?Number(n):Infinity};
 const titleFor=(s,source)=>source&&globalThis.RText?globalThis.RText.stripNumber(s,source):s;
 let memo=null;const indexCache=new WeakMap(),EMPTY=[];
 function row(r,title,hay){return {...r,title,sortTitle:sortTitle(title),t:searchNorm(title),a:searchNorm(r.author),hay,cat:r.categories.map(norm),k:norm(r.key),n:searchNorm(r.numberLabel),sn:searchNorm(r.sourceNumber||'')}}
 function catalog(index){
  if(indexCache.has(index))return indexCache.get(index);
  const items=index.map(r=>{const title=titleFor(r.title,r.sourceId);
   return row({ref:'catalog:'+r.id,localId:null,catalogId:r.id,key:r.key,categories:r.categories,author:r.author,number:sourceNumber(r),numberLabel:original(r)||'–',sourceNumber:r.sourceId||r.number,favorite:false,learn:false,latest:null,archived:false},title,r.searchReady===true?r.searchText:searchNorm(r.searchText||''))}).sort(compare);
  const p={items,byId:new Map(index.map(r=>[r.id,r]))};indexCache.set(index,p);return p
 }
 function prepared(d,index){
  if(memo?.d===d&&memo.index===index)return memo;
  const latest=new Map();for(const h of d.performances){const x=latest.get(h.songId);if(!x||h.date>x.date||h.date===x.date&&String(h.createdAt)>String(x.createdAt))latest.set(h.songId,h)}
  const overrides=new Set(d.songs.map(sourceId).filter(Boolean)),c=catalog(index);
  const local=d.songs.map(s=>{const author=s.source?.author||'',sourceRow=c.byId.get(sourceId(s)),catalogNum=s.source?.catalogNumber||sourceRow?.catalogNumber,num=catalogNum||s.number,title=globalThis.RText?globalThis.RText.songTitle(s):titleFor(s.title,s.source?.sourceId);
   return row({ref:s.id,localId:s.id,catalogId:sourceId(s),key:s.key,categories:s.categories,author,alias:sourceRow?searchNorm(sourceRow.title):'',number:num,numberLabel:catalogNum?String(catalogNum):'P'+String(num).padStart(3,'0'),sourceNumber:s.source?.sourceId||'',favorite:s.favorite,learn:s.learn,latest:latest.get(s.id)||null,archived:s.archived},title,searchNorm(s.lyrics.replace(/\{[^}]*\}/g,'').replace(/^\[[^\]\n]*\]$/gm,''))+(sourceRow?' '+searchNorm(sourceRow.searchText||''):''))}).sort(compare);
  const central=c.items.filter(r=>!overrides.has(r.catalogId)),all=[];let i=0,j=0;
  while(i<local.length||j<central.length){if(j===central.length||i<local.length&&compare(local[i],central[j])<=0)all.push(local[i++]);else all.push(central[j++])}
  memo={d,index,all,results:new Map(),facets:null};return memo
 }
 function distance(a,b,limit){if(Math.abs(a.length-b.length)>limit)return limit+1;let prev=Array.from({length:b.length+1},(_,i)=>i),prior=null;
  for(let i=1;i<=a.length;i++){const cur=[i];let min=i;for(let j=1;j<=b.length;j++){cur[j]=Math.min(cur[j-1]+1,prev[j]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1]&&prior)cur[j]=Math.min(cur[j],prior[j-2]+1);min=Math.min(min,cur[j])}if(min>limit)return limit+1;prior=prev;prev=cur}return prev[b.length]}
 function fuzzyTitle(r,words,cache){if(!words.length||words.length>6)return false;const tokens=r.t.split(' ');let misses=0;
  for(const w of words){if(r.t.includes(w))continue;if(w.length<4||++misses>1)return false;const limit=w.length>=8?2:1;
   if(!tokens.some(t=>{if(Math.abs(t.length-w.length)>limit||Math.max(t.length,w.length)>45)return false;const k=w+'\0'+t;if(!cache.has(k))cache.set(k,distance(w,t,limit)<=limit);return cache.get(k)}))return false}
  return misses===1
 }
 function rows(d,index,o={}){
  const p=prepared(d,index||EMPTY),q=searchNorm(o.q||''),words=[...new Set(q.split(' ').filter(Boolean))],cat=norm(o.category||''),key=norm(o.key||''),scope=o.searchScope||'all';
  const ck=JSON.stringify([q,scope,cat,key,o.sort||'az',!!o.favorite,!!o.learn,!!o.archived]);if(p.results.has(ck))return p.results.get(ck);
  const candidates=p.all.filter(r=>r.archived===!!o.archived&&(!o.favorite||r.favorite)&&(!o.learn||r.learn)&&(!cat||r.cat.includes(cat))&&(!key||r.k===key));
  let results=candidates;
  if(words.length){
   const ranked=[],unmatched=[];let titleHits=0;
   for(const r of candidates){let score=Infinity;
    if(scope==='all'||scope==='title'){if(r.t===q)score=0;else if(scope==='all'&&(r.n===q||r.sn===q))score=1;else if(r.t.startsWith(q))score=10;else if(r.t.includes(q))score=20;else if(words.every(w=>r.t.includes(w)))score=30;else if(r.alias&&words.every(w=>r.alias.includes(w)))score=35}
    if(score===Infinity&&(scope==='all'||scope==='author')){if(r.a===q||r.a.startsWith(q))score=50;else if(words.every(w=>(scope==='author'?r.a:r.t+' '+r.a).includes(w)))score=55}
    if(score===Infinity&&q.length>=2&&(scope==='all'||scope==='lyrics')){if(r.hay.includes(q))score=60;else if(words.every(w=>r.hay.includes(w)||scope==='all'&&(r.t.includes(w)||r.a.includes(w))))score=70}
    if(score<=30)titleHits++;if(score>30)unmatched.push([r,score]);else ranked.push([r,score])
   }
   const fc=new Map();
   for(const [r,s] of unmatched){let score=s;if((scope==='all'||scope==='title')&&titleHits<8&&q.length>=4&&fuzzyTitle(r,words,fc))score=40;if(score!==Infinity)ranked.push([r,score])}
   ranked.sort((a,b)=>a[1]-b[1]||compare(a[0],b[0]));results=ranked.map(([r,s])=>({...r,match:s<40?'title':s===40?'similar':s<60?'author':'lyrics'}))
  }else if(o.sort==='number'){results=results.slice().sort((a,b)=>Number(!!b.catalogId)-Number(!!a.catalogId)||(a.number===b.number?compare(a,b):a.number<b.number?-1:1))}
  else if(o.sort==='recent'||o.sort==='rare'){results=results.slice().sort((a,b)=>{const x=a.latest?.date||'',y=b.latest?.date||'';return (o.sort==='recent'?y.localeCompare(x):x.localeCompare(y))||compare(a,b)})}
  if(p.results.size>=5)p.results.delete(p.results.keys().next().value);p.results.set(ck,results);return results
 }
 function facets(d,index,defaults=[]){const p=prepared(d,index||EMPTY);if(p.facets&&p.facets.defaults===defaults)return p.facets.value;const cats=new Map(),keys=new Map();
  function add(map,v){if(v&&!map.has(norm(v)))map.set(norm(v),v)}for(const c of defaults)add(cats,c);for(const r of p.all){for(const c of r.categories)add(cats,c);add(keys,r.key)}
  const value={categories:[...cats.values()].sort(collator.compare),keys:[...keys.values()].sort(collator.compare)};p.facets={defaults,value};return value
 }
 function numberLabel(s){return s.source?.catalogNumber?String(s.source.catalogNumber):'P'+String(s.number).padStart(3,'0')}
 function materialize(d,r,source){
  if(!r||!r.id||!r.lyrics)throw Error('Cântarea nu este disponibilă.');const known=d.songs.find(s=>sourceId(s)===r.id);if(known)return known.id;
  const exact=d.songs.find(s=>!sourceId(s)&&norm(s.title)===norm(r.title)&&s.lyrics.trim().normalize('NFC')===r.lyrics.trim().normalize('NFC'));
  const title=globalThis.RText?.isPlaceholderTitle(r.title)?globalThis.RText.cleanTitle(r):r.title;
  const s=exact||M.newSong(d,{title,key:r.key,lyrics:r.lyrics,categories:r.categories.join(', '),notes:''});if(!exact)s.lyrics=r.lyrics;
  s.source={catalogId:r.id,collection:'Resurse Creștine – OpenSong',url:source,author:r.author||'',copyright:r.copyright||'',presentation:r.presentation||'',originalNumber:r.number||'',catalogNumber:r.catalogNumber||null,textRevision:r.sourceExact===true?4:0,lyricsState:r.sourceExact===true?(s.lyrics===r.lyrics?'original':'local'):'unverified',sourceId:r.sourceId||'',ccli:r.ccli||'',alternateSources:r.alternateSources||[]};return s.id
 }
 function reconcileOriginal(s,r,force=false){
  if(!s?.source?.catalogId||!r||r.id!==s.source.catalogId||r.sourceExact!==true||typeof r.lyrics!=='string'||!r.lyrics.trim()||r.lyrics.length>200000)return false;
  if(!force&&s.source.textRevision>=4&&s.source.lyricsState!=='unverified')return false;
  const identical=s.lyrics===r.lyrics;
  const knownLegacy=!force&&s.createdAt===s.updatedAt&&s.source.lyricsState!=='local'&&globalThis.RText.legacyVariants(r).includes(s.lyrics);
  if(force||identical||knownLegacy){s.lyrics=r.lyrics;s.source.lyricsState='original'}
  else s.source.lyricsState='local';
  s.source.textRevision=4;return s.source.lyricsState
 }
 return {rows,facets,materialize,reconcileOriginal,numberLabel,searchNorm,distance};
})(globalThis.RModel);
