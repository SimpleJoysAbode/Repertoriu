'use strict';
(function(){
 const norm=v=>String(v??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const collator=new Intl.Collator('ro',{sensitivity:'base',numeric:true}),counties=['Alba','Arad','Argeș','Bacău','Bihor','Bistrița-Năsăud','Botoșani','Brașov','Brăila','București','Buzău','Călărași','Caraș-Severin','Cluj','Constanța','Covasna','Dâmbovița','Dolj','Galați','Giurgiu','Gorj','Harghita','Hunedoara','Ialomița','Iași','Ilfov','Maramureș','Mehedinți','Mureș','Neamț','Olt','Prahova','Satu Mare','Sălaj','Sibiu','Suceava','Teleorman','Timiș','Tulcea','Vaslui','Vâlcea','Vrancea'];
 const canonicalCounty=v=>counties.find(c=>norm(c)===norm(v))||'';
 const label=r=>[r.name,r.locality,r.county].filter(Boolean).join(' — ').slice(0,400);
 function validate(p){
  if(p?.schema!==1||!Array.isArray(p.records)||p.records.length>15000||!p.sources||typeof p.sources!=='object')throw Error('Director de biserici invalid.');
  const records=[];
  for(const r of p.records){if(!r||typeof r.name!=='string'||r.name.trim().length<3||r.name.length>300||typeof r.locality!=='string'||r.locality.length>150||typeof r.county!=='string'||r.county.length>50||typeof r.source!=='string'||!Object.hasOwn(p.sources,r.source))continue;
   const county=canonicalCounty(r.county);if(!county)continue;
   records.push({name:r.name.trim(),locality:r.locality.trim(),county,source:r.source})
  }
  return {schema:1,complete:false,records,sources:p.sources}
 }
 function merge(...packs){const records=[],sources={},seen=new Set();
  for(const pack of packs.filter(Boolean)){Object.assign(sources,pack.sources);for(const r of pack.records){const k=norm(label(r));if(seen.has(k))continue;seen.add(k);records.push(r)}}
  records.sort((a,b)=>collator.compare(a.county,b.county)||collator.compare(a.locality,b.locality)||collator.compare(a.name,b.name));return {schema:1,complete:false,records,sources}
 }
 function localities(pack,county){const c=norm(county),byName=new Map();if(!c)return [];for(const r of pack?.records||[]){if(norm(r.county)!==c||!r.locality)continue;const k=norm(r.locality);if(!byName.has(k))byName.set(k,r.locality)}return [...byName.values()].sort(collator.compare)}
 function search(pack,q,county='',limit=30,locality=''){const query=norm(q),words=query.split(' ').filter(Boolean),c=norm(county),l=norm(locality),out=[];
  for(const r of pack?.records||[]){if(c&&norm(r.county)!==c||l&&norm(r.locality)!==l)continue;const hay=norm(label(r));if(!words.every(w=>hay.includes(w)))continue;const score=!words.length?0:norm(r.name)===query?0:norm(r.locality)===query?1:hay.includes(query)?2:3;out.push({r,score})}
  out.sort((a,b)=>a.score-b.score||collator.compare(a.r.locality,b.r.locality)||collator.compare(a.r.name,b.r.name));return {count:out.length,rows:out.slice(0,limit).map(x=>x.r)}
 }
 const revision=globalThis.document?.currentScript?new URL(document.currentScript.src).searchParams.get('v'):'099';
 let seed=null,seedPromise=null,remote=null,remotePromise=null;
 const remoteUrl='https://raw.githubusercontent.com/SimpleJoysAbode/Repertoriu/church-data/churches.json',cacheName='repertoriu-church-directory-v1';
 async function readResponse(response){if(!response?.ok)throw Error('Director indisponibil');const t=await response.text();if(t.length>8000000)throw Error('Director prea mare');return validate(JSON.parse(t))}
 function loadSeed(){if(seed)return Promise.resolve(seed);if(!seedPromise)seedPromise=fetch('./churches-seed.json?v='+revision,{cache:'no-cache'}).then(readResponse).then(p=>seed=p).catch(e=>{seedPromise=null;throw e});return seedPromise}
 async function loadRemote(){
  if(remote)return remote;if(remotePromise)return remotePromise;
  remotePromise=(async()=>{let cache;try{cache=await caches.open(cacheName)}catch{}
   try{const r=await fetch(remoteUrl,{cache:'no-cache',credentials:'omit',signal:AbortSignal.timeout(6000)}),p=await readResponse(r.clone());if(cache)await cache.put(remoteUrl,r).catch(()=>{});remote=p;return p}
   catch{try{if(cache){const r=await cache.match(remoteUrl);if(r){remote=await readResponse(r);return remote}}}catch{}return null}
  })().finally(()=>{remotePromise=null});return remotePromise
 }
 globalThis.RChurches={norm,counties,canonicalCounty,label,validate,merge,search,localities,loadSeed,loadRemote};
})();
