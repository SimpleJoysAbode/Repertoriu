'use strict';
globalThis.RModel = (function modelFactory(idGenerator){
  'use strict';
  const collections=['songs','programs','performances','audio'];
  const id=()=>idGenerator?idGenerator():globalThis.crypto.randomUUID();
  const iso=()=>new Date().toISOString();
  const date=()=>{let d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
  const normalize=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  const clone=x=>JSON.parse(JSON.stringify(x));
  const empty=()=>({schema:2,next:1,songs:[],programs:[],performances:[],audio:[]});
  const validDate=s=>{if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;let d=new Date(s+'T00:00:00Z');return !isNaN(d)&&d.toISOString().slice(0,10)===s};
  const isId=s=>typeof s==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
  function check(test,msg){if(!test)throw Error(msg)}
  function str(x,n,required=false){return typeof x==='string'&&x.length<=n&&(!required||!!x.trim())}
  function cats(s){const out=[];for(const c of String(s??'').split(',')){const v=c.trim();if(v&&!out.some(x=>normalize(x)===normalize(v)))out.push(v)}return out}
  function validate(d){
    check(d&&d.schema===2&&Number.isSafeInteger(d.next)&&d.next>0,'Format de bibliotecă necunoscut.');
    for(const k of collections){check(Array.isArray(d[k]),'Colecție invalidă: '+k);let ids=new Set();for(const a of d[k]){check(a&&isId(a.id)&&!ids.has(a.id),'Identificator invalid sau duplicat: '+k);ids.add(a.id)}}
    const songIds=new Set(d.songs.map(s=>s.id)),programs=new Map(d.programs.map(p=>[p.id,p]));
    let numbers=new Set();
    for(const s of d.songs){check(Number.isSafeInteger(s.number)&&s.number>0&&!numbers.has(s.number),'Număr de cântare invalid sau duplicat.');numbers.add(s.number);
      check(str(s.title,400,true)&&str(s.key,100)&&str(s.lyrics,200000,true)&&str(s.notes,20000)&&Array.isArray(s.categories)&&s.categories.every(c=>str(c,100,true))&&typeof s.favorite==='boolean'&&typeof s.archived==='boolean'&&typeof s.learn==='boolean','Cântare invalidă.');
      check(s.number<d.next,'Contorul cântărilor este invalid.')}
    for(const p of d.programs){check(str(p.title,400,true)&&validDate(p.date)&&str(p.location,400,true)&&str(p.notes,20000)&&['planned','completed','cancelled'].includes(p.status)&&Array.isArray(p.items),'Program invalid.');let ids=new Set();for(const i of p.items){check(isId(i.id)&&!ids.has(i.id)&&songIds.has(i.songId)&&str(i.key,100),'Element de program invalid.');ids.add(i.id)}}
    let programMarks=new Set();for(const h of d.performances){check(songIds.has(h.songId)&&validDate(h.date)&&str(h.location,400,true)&&str(h.key,100)&&str(h.notes,20000),'Interpretare invalidă.');
      if(h.programId!=null){const p=programs.get(h.programId);check(p&&isId(h.itemId),'Program de interpretare invalid.');const item=p.items.find(i=>i.id===h.itemId);check(!item||item.songId===h.songId,'Cântare incompatibilă cu programul.');const k=h.programId+'/'+h.itemId;check(!programMarks.has(k),'Interpretare duplicată în program.');programMarks.add(k)}else check(h.itemId==null,'Legătură invalidă.')}
    for(const a of d.audio)check(songIds.has(a.songId)&&['recording','reference','backing'].includes(a.kind)&&str(a.title,400,true)&&str(a.key,100)&&str(a.mime,160,true)&&Number.isSafeInteger(a.size)&&a.size>0&&a.size<=25*1024*1024&&typeof a.archived==='boolean','Fișier audio invalid.');
    return d;
  }
  function newSong(d,values){const s={id:id(),number:d.next++,title:values.title.trim(),key:values.key?.trim()||'',categories:cats(values.categories),lyrics:values.lyrics.trim(),notes:values.notes?.trim()||'',favorite:!!values.favorite,learn:!!values.learn,archived:false,createdAt:iso(),updatedAt:iso()};d.songs.push(s);return s}
  function last(d,songId){return d.performances.filter(x=>x.songId===songId).sort((a,b)=>b.date.localeCompare(a.date)||String(b.createdAt).localeCompare(String(a.createdAt)))[0]||null}
  function findSongs(d,o={}){const q=normalize(o.q),arch=o.archived===true;let a=d.songs.filter(s=>s.archived===arch&&(!o.category||s.categories.some(c=>normalize(c)===normalize(o.category)))&&(!o.key||normalize(s.key)===normalize(o.key))&&(!o.favorite||s.favorite)&&(!o.learn||s.learn)&&(!q||normalize(s.title+' '+s.lyrics+' '+s.number).includes(q)));return a.sort((x,y)=>o.sort==='number'?x.number-y.number:o.sort==='recent'?(last(d,y.id)?.date||'').localeCompare(last(d,x.id)?.date||'')||x.title.localeCompare(y.title,'ro'):o.sort==='rare'?(last(d,x.id)?.date||'').localeCompare(last(d,y.id)?.date||'')||x.title.localeCompare(y.title,'ro'):x.title.localeCompare(y.title,'ro')||x.number-y.number)}
  function lyricBlocks(raw){
  const lines=String(raw).replace(/\r/g,'').split('\n'),marker=/^\[(strofa|refren|pre-refren|punte|bridge|intro|final|secțiune)(?:\s[^\]]*)?\]$/i,explicit=lines.some(l=>marker.test(l.trim()));
  const result=[];let current={type:'verse',label:'',lines:[]};
  function flush(){while(current.lines.length&&!current.lines.at(-1).trim())current.lines.pop();if(current.lines.some(l=>l.trim()))result.push(current);current={type:'verse',label:'',lines:[]}}
  for(const line of lines){const t=line.trim(),m=t.match(marker);if(m){flush();current={type:m[1].toLowerCase()==='refren'?'chorus':'verse',label:t.slice(1,-1),lines:[]};continue}
   if(!t){if(explicit){if(current.lines.length&&current.lines.at(-1).trim())current.lines.push('')}else flush();continue}
   current.lines.push(line)}
  flush();return result
 }
  function mark(d,songId,v){const p=v.programId?d.programs.find(x=>x.id===v.programId):null;if(p){check(p.status!=='cancelled','Programul este anulat.');const i=p.items.find(x=>x.id===v.itemId);check(i&&i.songId===songId,'Elementul nu mai există.');const existing=d.performances.find(h=>h.programId===p.id&&h.itemId===i.id);if(existing)return existing}
    const h={id:id(),songId,date:v.date,location:v.location.trim(),key:v.key?.trim()||'',notes:v.notes?.trim()||'',programId:p?.id||null,itemId:p?v.itemId:null,createdAt:iso()};d.performances.push(h);return h}
  const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
  const same=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
  function merge(base,local,remote,choices={}){
    const out=empty(),conflicts=[],renumbered=[];
    for(const k of collections){const B=new Map(base[k].map(a=>[a.id,a])),L=new Map(local[k].map(a=>[a.id,a])),R=new Map(remote[k].map(a=>[a.id,a]));
      for(const i of new Set([...B.keys(),...L.keys(),...R.keys()])){const b=B.get(i),l=L.get(i),r=R.get(i);let v;
        if(same(l,r))v=l;else if(same(l,b))v=r;else if(same(r,b))v=l;else{let code=k+'/'+i;const choice=choices[code];if(!['local','remote'].includes(choice))conflicts.push({code,collection:k,local:l||null,remote:r||null});v=choice==='local'?l:r}
        if(v!==undefined)out[k].push(clone(v))}}
    const remoteIds=new Set(remote.songs.map(s=>s.id));out.next=Math.max(local.next,remote.next,1,...out.songs.map(s=>s.number+1));const used=new Set();
    for(const s of out.songs.slice().sort((a,b)=>Number(remoteIds.has(b.id))-Number(remoteIds.has(a.id))||a.id.localeCompare(b.id))){if(used.has(s.number)){let previous=s.number;s.number=out.next++;renumbered.push({id:s.id,title:s.title,previous,number:s.number})}used.add(s.number)}
    const marks=new Map();for(const h of out.performances.slice()){if(!h.programId)continue;const k=h.programId+'/'+h.itemId,prior=marks.get(k);if(!prior){marks.set(k,h);continue}const equal=['songId','date','location','key','notes'].every(f=>h[f]===prior[f]);if(equal){out.performances=out.performances.filter(x=>x.id!==h.id);continue}
      const code='duplicate/'+k,choice=choices[code];const lh=local.performances.find(x=>x.programId===h.programId&&x.itemId===h.itemId),rh=remote.performances.find(x=>x.programId===h.programId&&x.itemId===h.itemId);if(!['local','remote'].includes(choice))conflicts.push({code,collection:'performances',local:lh||null,remote:rh||null});
      const keep=choice==='local'?lh:rh;out.performances=out.performances.filter(x=>x.programId!==h.programId||x.itemId!==h.itemId);if(keep)out.performances.push(clone(keep));marks.set(k,keep||h)}
    return {data:out,conflicts,renumbered};
  }
  function migrate(d){
    if(d?.schema===2)return validate(clone(d));if(!d||!Array.isArray(d.songs)||!Array.isArray(d.programs)||!Array.isArray(d.history))throw Error('Fișier incompatibil.');
    const n=empty(),ids=new Set(d.songs.map(s=>s.id));n.songs=d.songs.map(s=>({id:s.id,number:s.number,title:s.title,key:s.key||'',categories:s.categories||[],lyrics:s.lyrics,notes:'',favorite:false,learn:false,archived:false,createdAt:iso(),updatedAt:iso()}));n.next=Math.max(Number(d.next)||1,1,...n.songs.map(s=>s.number+1));
    n.programs=d.programs.map(p=>({id:p.id,title:p.title,date:p.date,location:p.location,notes:'',status:'planned',items:(p.songs||[]).filter(s=>ids.has(s)).map(songId=>({id:id(),songId,key:''}))}));
    n.performances=d.history.filter(h=>ids.has(h.song)).map(h=>({id:h.id,songId:h.song,date:h.date,location:h.location,key:'',notes:'',programId:null,itemId:null,createdAt:iso()}));return validate(n)
  }
  return {collections,id,iso,date,normalize,clone,empty,validDate,isId,validate,cats,newSong,last,findSongs,lyricBlocks,mark,merge,migrate,same}
})();
