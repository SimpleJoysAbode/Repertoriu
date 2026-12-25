'use strict';
globalThis.RLibrary = (function libraryFactory(M){
 'use strict';
 const collator=new Intl.Collator('ro',{sensitivity:'base',numeric:true});
 const norm=x=>globalThis.RText?globalThis.RText.searchText(x):M.normalize(x).replace(/\s+/g,' ');
 const compare=(x,y)=>collator.compare(globalThis.RText?globalThis.RText.displayTitle(x.title):x.title,globalThis.RText?globalThis.RText.displayTitle(y.title):y.title)||collator.compare(x.ref,y.ref);
 const original=(r)=>String(r.catalogNumber||r.number||'').trim();
 const sourceId=s=>s.source?.catalogId||null;
 function sourceNumber(r){const n=original(r);return /^\d+$/.test(n)&&Number.isSafeInteger(Number(n))?Number(n):Infinity}
 function rows(d,index,o={}){
  const words=norm(o.q||'').split(' ').filter(Boolean),cat=norm(o.category||''),key=norm(o.key||'');
  const latest=new Map();for(const h of d.performances){const x=latest.get(h.songId);if(!x||h.date>x.date||h.date===x.date&&String(h.createdAt)>String(x.createdAt))latest.set(h.songId,h)}
  const overrides=new Set(d.songs.map(sourceId).filter(Boolean)),sourceRows=new Map((index||[]).map(r=>[r.id,r]));
  const result=[];
  for(const s of d.songs){
   if(s.archived!==!!o.archived||o.favorite&&!s.favorite||o.learn&&!s.learn)continue;
   const author=s.source?.author||'',sourceRow=sourceRows.get(sourceId(s)),catalogNum=s.source?.catalogNumber||sourceRow?.catalogNumber,num=catalogNum||s.number,ref=s.id;
   const hay=words.length?norm([s.title,s.lyrics,num,author,s.source?.originalNumber,s.source?.sourceId].filter(v=>v!=null).join(' ')):'';
   if(words.some(w=>!hay.includes(w))||cat&&!s.categories.some(c=>norm(c)===cat)||key&&norm(s.key)!==key)continue;
   result.push({ref,localId:s.id,catalogId:sourceId(s),title:s.title,key:s.key,categories:s.categories,author,number:num,numberLabel:catalogNum?String(catalogNum):'P'+String(num).padStart(3,'0'),favorite:s.favorite,learn:s.learn,latest:latest.get(s.id)||null,archived:s.archived})
  }
  if(!o.archived&&!o.favorite&&!o.learn){
   for(const r of index||[]){
    if(overrides.has(r.id))continue;
    const hay=words.length?(r.searchText||norm([r.title,r.author,r.number,r.sourceId,r.catalogNumber].join(' '))):'';if(words.some(w=>!hay.includes(w))||cat&&!r.categories.some(c=>norm(c)===cat)||key&&norm(r.key)!==key)continue;
    result.push({ref:'catalog:'+r.id,localId:null,catalogId:r.id,title:r.title,key:r.key,categories:r.categories,author:r.author,number:sourceNumber(r),numberLabel:original(r)||'–',favorite:false,learn:false,latest:null,archived:false})
   }
  }
  return result.sort((a,b)=>{
   if(o.sort==='number'){if(!!a.catalogId!==!!b.catalogId)return a.catalogId?-1:1;if(a.number!==b.number)return a.number<b.number?-1:1}
   if(o.sort==='recent'||o.sort==='rare'){const x=a.latest?.date||'',y=b.latest?.date||'';if(x!==y)return o.sort==='recent'?y.localeCompare(x):x.localeCompare(y)}
   return compare(a,b)
  })
 }
 function facets(d,index,defaults=[]){
  const overrides=new Set(d.songs.map(sourceId).filter(Boolean)),cats=new Map(),keys=new Map();
  function add(map,v){if(v&&!map.has(norm(v)))map.set(norm(v),v)}
  for(const c of defaults)add(cats,c);
  for(const s of [...d.songs,...(index||[]).filter(r=>!overrides.has(r.id))]){for(const c of s.categories)add(cats,c);add(keys,s.key)}
  return {categories:[...cats.values()].sort(collator.compare),keys:[...keys.values()].sort(collator.compare)}
 }
 function numberLabel(s){return s.source?.catalogNumber?String(s.source.catalogNumber):'P'+String(s.number).padStart(3,'0')}
 function materialize(d,r,source){
  if(!r||!r.id||!r.lyrics)throw Error('Cântarea nu este disponibilă.');
  const known=d.songs.find(s=>sourceId(s)===r.id);if(known)return known.id;
  const exact=d.songs.find(s=>!sourceId(s)&&norm(s.title)===norm(r.title)&&s.lyrics.trim().normalize('NFC')===r.lyrics.trim().normalize('NFC'));
  const s=exact||M.newSong(d,{title:r.title,key:r.key,lyrics:r.lyrics,categories:r.categories.join(', '),notes:''});
  s.source={catalogId:r.id,collection:'Resurse Creștine – OpenSong',url:source,author:r.author||'',copyright:r.copyright||'',presentation:r.presentation||'',originalNumber:r.number||'',catalogNumber:r.catalogNumber||null,textRevision:2,sourceId:r.sourceId||'',ccli:r.ccli||'',alternateSources:r.alternateSources||[]};
  return s.id
 }
 return {rows,facets,materialize,numberLabel};
})(globalThis.RModel);
