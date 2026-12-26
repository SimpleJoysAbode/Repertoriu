'use strict';
(function(){
 const LIMIT={search:250,visit:500},scopes=['all','title','lyrics','author'],sorts=['az','number','recent','rare'];
 const text=(v,n=400)=>typeof v==='string'?v.trim().slice(0,n):'';
 const norm=v=>text(v).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/\s+/g,' ');
 const key=scope=>'repertoriu-activity-v1:'+String(scope||'local');
 function filterView(f={}){return {q:text(f.q),searchScope:scopes.includes(f.searchScope)?f.searchScope:'all',category:text(f.category),key:text(f.key,100),sort:sorts.includes(f.sort)?f.sort:'az',favorite:f.favorite===true,learn:f.learn===true,archived:f.archived===true}}
 function searchKey(f){return JSON.stringify([norm(f.q),f.searchScope,norm(f.category),norm(f.key),f.sort,f.favorite,f.learn,f.archived])}
 function valid(x,k){return x&&typeof x==='object'&&Number.isFinite(x.at)&&x.at>0&&Number.isSafeInteger(x.count)&&x.count>0&&(k==='search'?typeof x.filters?.q==='string'&&x.filters.q.trim().length>=2:typeof x.id==='string'&&typeof x.title==='string')}
 function read(scope,storage=globalThis.localStorage){try{const data=JSON.parse(storage.getItem(key(scope))||'{}');return {search:(Array.isArray(data.search)?data.search:[]).filter(x=>valid(x,'search')).sort((a,b)=>b.at-a.at).slice(0,LIMIT.search),visit:(Array.isArray(data.visit)?data.visit:[]).filter(x=>valid(x,'visit')).sort((a,b)=>b.at-a.at).slice(0,LIMIT.visit)}}catch{return {search:[],visit:[]}}}
 function save(scope,d,storage=globalThis.localStorage){try{storage.setItem(key(scope),JSON.stringify(d));return true}catch{return false}}
 function upsert(scope,kind,item,id,storage){const d=read(scope,storage),prior=d[kind].find(x=>id(x)===id(item));if(prior&&item.at-prior.at<1500)return true;
  d[kind]=[{...item,count:(prior?.count||0)+1},...d[kind].filter(x=>id(x)!==id(item))].slice(0,LIMIT[kind]);return save(scope,d,storage)}
 function search(scope,filters,at=Date.now(),storage=globalThis.localStorage){const f=filterView(filters);if(f.q.length<2)return false;return upsert(scope,'search',{filters:f,at,count:1},x=>searchKey(x.filters),storage)}
 function visit(scope,s,query='',at=Date.now(),storage=globalThis.localStorage){if(!s?.id)return false;return upsert(scope,'visit',{id:text(s.id,200),title:text(s.title),query:text(query),at,count:1},x=>x.id,storage)}
 function clear(scope,kind,storage=globalThis.localStorage){const d=read(scope,storage);if(!Object.hasOwn(LIMIT,kind))return false;d[kind]=[];return save(scope,d,storage)}
 globalThis.RActivity={read,search,visit,clear,filterView,searchKey};
})();
