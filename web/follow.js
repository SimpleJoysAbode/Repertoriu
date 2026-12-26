'use strict';
(function(){
 const common=new Set('a ai al ale am au ca ce cu da de din e ea el ei eu fi fost i ia in la le lor ma mai mea meu mi ne nici noi nu o ori pe prin sa se si sunt te tu un una va voi iar care cand cum dar daca pentru spre dupa tot toate este isus domnul dumnezeu'.split(' '));
 function normalize(s){return String(s??'').replace(/\{[^}]*\}/g,' ').replace(/^\s*\[[^\]\n]+\]\s*$/gm,' ').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/\biisus\b/g,'isus').replace(/[^\p{L}\p{N}]+/gu,' ').trim()}
 const words=s=>normalize(s).split(' ').filter(Boolean);
 const informative=t=>t.length>=3&&!common.has(t)&&!/^\d+$/.test(t);
 const info=a=>new Set(a.filter(informative)).size;
 function linesFrom(blocks){const out=[];for(let b=0;b<blocks.length;b++)for(const line of blocks[b].lines){if(!line.trim())continue;out.push({index:out.length,block:b,text:line,tokens:words(line),label:blocks[b].label||''})}return out}
 function compile(blocks){
  const lines=linesFrom(blocks),index=new Map(),windows=new Map();
  // Limit the work per utterance even for exceptionally long imported texts.
  let budget=12000;
  for(const line of lines){
   const prev=lines[line.index-1],prefix=prev?.block===line.block?prev.tokens.slice(-9):[],tokens=[...prefix,...line.tokens];
   for(let end=prefix.length+1;end<=tokens.length&&budget>0;end++){
    for(let len=3;len<=Math.min(10,end)&&budget>0;len++){
     const ts=tokens.slice(end-len,end);if(info(ts)<2)continue;budget--;
     const key=ts.join(' '),hit={line:line.index,tokens:ts};
     if(!index.has(key))index.set(key,[]);const ids=index.get(key);if(!ids.includes(line.index))ids.push(line.index);
     if(len>=5&&len<=8){if(!windows.has(len))windows.set(len,[]);windows.get(len).push(hit)}
    }
   }
   if(budget<=0)break
  }
  return {lines,index,windows}
 }
 function editOne(a,b){
  if(a===b)return true;if(Math.min(a.length,b.length)<5||Math.abs(a.length-b.length)>1)return false;
  let i=0,j=0,ed=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;continue}if(++ed>1)return false;if(a.length>=b.length)i++;if(b.length>=a.length)j++}
  return ed+(a.length-i)+(b.length-j)<=1
 }
 function fuzzyMatch(a,b){
  let exact=0,close=0,miss=0;for(let i=0;i<a.length;i++){if(a[i]===b[i]){if(informative(a[i]))exact++}else if(editOne(a[i],b[i]))close++;else miss++}
  return exact>=3&&miss<=1&&close+miss<=1
 }
 function candidates(model,transcript){
  const ts=words(transcript).slice(-18);if(ts.length<3||info(ts)<2)return null;
  // First use the longest distinctive exact suffix, including a boundary between lines.
  for(let trim=0;trim<=1;trim++)for(let n=Math.min(10,ts.length-trim);n>=3;n--){
   const part=ts.slice(ts.length-trim-n,ts.length-trim),key=part.join(' '),hits=model.index.get(key);
   if(hits?.length)return {hits,key,n,distinct:info(part),exact:true,trim};
  }
  for(let n=Math.min(8,ts.length);n>=5;n--){
   const part=ts.slice(-n);if(info(part)<3)continue;const hits=new Set();
   for(const w of model.windows.get(n)||[])if(fuzzyMatch(part,w.tokens))hits.add(w.line);
   if(hits.size)return {hits:[...hits],key:part.join(' '),n,distinct:info(part),exact:false,trim:0}
  }
  return null
 }
 function create(blocks){
  const model=compile(blocks);let current=-1,pending=null,lastKey='',lastAt=0,holdUntil=0;
  function choose(c){
   if(c.hits.length===1)return c.hits[0];
   if(current<0)return null;
   // Repeated refrains cannot establish position on their own. Prefer the
   // already active line, or a unique nearby forward continuation.
   if(c.hits.includes(current))return current;
   const near=c.hits.filter(i=>i>current&&i<=current+2);
   return near.length===1?near[0]:null
  }
  function select(index,now=Date.now()){if(!Number.isInteger(index)||index<0||index>=model.lines.length)return null;current=index;pending=null;lastKey='';holdUntil=now+2800;return current}
  function hold(now=Date.now(),ms=5000){holdUntil=Math.max(holdUntil,now+ms);pending=null}
  function consume(text,{final=false,now=Date.now()}={}){
   if(now<holdUntil)return {kind:'held',index:current};
   const c=candidates(model,text);if(!c){pending=null;return {kind:'unmatched',index:current}}
   const hit=choose(c);if(hit===null){pending=null;return {kind:'ambiguous',index:current}}
   if(hit===current){pending=null;return {kind:'matched',index:current,changed:false}}
   if(c.key===lastKey&&now-lastAt<2500)return {kind:'matched',index:current,changed:false};
   const near=current>=0&&hit>current&&hit<=current+2;
   const strong=c.exact&&!c.trim&&c.n>=5&&c.distinct>=3&&c.hits.length===1;
   const confirmed=pending?.index===hit&&pending.key!==c.key&&now-pending.at<12000;
   const accept=strong||near&&c.exact&&c.n>=4&&c.distinct>=2||confirmed&&((c.exact&&c.n>=3)||c.n>=5)||current<0&&final&&c.exact&&c.n>=4&&c.distinct>=2&&c.hits.length===1;
   if(!accept){pending={index:hit,key:c.key,at:now};return {kind:'candidate',index:current}}
   current=hit;pending=null;lastKey=c.key;lastAt=now;return {kind:'matched',index:current,changed:true}
  }
  return {lines:model.lines,consume,select,hold,get index(){return current}};
 }
 // Discovery is conservative: one distinctive contiguous phrase in exactly
 // one repertoire record. Never switch songs without a deliberate tap.
 function discovery(rows,transcript,exclude){
  const t=words(transcript).slice(-14);
  for(let n=Math.min(9,t.length);n>=6;n--){const part=t.slice(-n);if(info(part)<4)continue;
   const phrase=part.join(' '),needle=' '+phrase+' ';let only=null,count=0;
   for(const row of rows){if((' '+String(row.hay||'')+' ').includes(needle)){count++;only=row;if(count>1)break}}
   if(count===1&&only.ref!==exclude)return {row:only,phrase};
   if(count>1)return null
  }return null
 }
 // Compare token sequences with at most one recognition error. Require
 // several distinctive exact anchors, and retain all plausible sections.
 function alignOne(a,b){
  if(Math.abs(a.length-b.length)>1)return 0;
  let i=0,j=0,errors=0;const anchors=new Set();
  while(i<a.length&&j<b.length){
   if(a[i]===b[j]){if(informative(a[i]))anchors.add(a[i]);i++;j++;continue}
   if(++errors>1)return 0;
   if(a.length>b.length)i++;else if(b.length>a.length)j++;else{i++;j++}
  }
  errors+=a.length-i+b.length-j;
  return errors<=1?anchors.size:0
 }
 function sectionCandidates(model,transcript){
  const ts=words(transcript).slice(-18);if(ts.length<3||info(ts)<2)return null;
  let exact=null;
  for(let n=Math.min(10,ts.length);n>=3;n--)for(let trim=0;trim<=1;trim++){
   if(ts.length<n+trim)continue;
   const part=ts.slice(ts.length-trim-n,ts.length-trim),key=part.join(' '),hits=model.index.get(key);
   if(hits?.length){const c={hits,key,n,distinct:info(part),exact:true,trim};
    if(!trim&&n>=5&&(!exact||n>=exact.n))return c;if(!exact)exact=c}
  }
  for(let n=Math.min(9,ts.length);n>=5;n--){
   const part=ts.slice(-n),distinct=info(part);if(distinct<3)continue;
   const hits=new Map();
   for(const len of [n,n-1,n+1])for(const w of model.windows.get(len)||[]){
    const anchors=alignOne(part,w.tokens);if(anchors>=3)hits.set(w.line,Math.max(anchors,hits.get(w.line)||0))
   }
   if(hits.size&&(!exact||n>=exact.n)){return {hits:[...hits.keys()],key:part.join(' '),n,distinct,exact:false,trim:0,anchors:Math.max(...hits.values())}}
  }
  return exact
 }
 // A section is the only public position. Match phrases across its line boundaries,
 // but never expose an individual lyric line as the selected reading position.
 function createSections(blocks){
  const sections=blocks.map((b,i)=>({index:i,label:b.label|| (b.type==='chorus'?'Refren':'Strofa '+(i+1)),text:b.lines.join('\n')}));
  const model=compile(blocks.map(b=>({...b,lines:[b.lines.join(' ')]})));
  let current=-1,pending=null,holdUntil=0,lastAccepted='',lastAt=0;
  function select(i,now=Date.now()){if(!Number.isInteger(i)||i<0||i>=sections.length)return null;current=i;pending=null;holdUntil=now+3500;lastAccepted='';return i}
  function hold(now=Date.now(),ms=5500){holdUntil=Math.max(holdUntil,now+ms);pending=null}
  function consume(text,{final=false,now=Date.now()}={}){
   const unchanged=kind=>({kind,index:current,changed:false});
   if(now<holdUntil)return unchanged('held');
   const c=sectionCandidates(model,text);
   if(!c){pending=null;return unchanged('unmatched')}
   const hits=[...new Set(c.hits.map(i=>model.lines[i]?.block).filter(Number.isInteger))];
   if(hits.length!==1){pending=null;return unchanged(hits.includes(current)?'matched':'ambiguous')}
   const hit=hits[0];
   if(hit===current){pending=null;return unchanged('matched')}
   if(c.key===lastAccepted&&now-lastAt<4000)return unchanged('held');
   const confirmed=pending?.index===hit&&pending.key!==c.key&&now-pending.at<12000;
   const strong=c.exact&&!c.trim&&c.n>=5&&c.distinct>=3;
   const moderate=c.exact&&!c.trim&&c.n>=4&&c.distinct>=2;
   const robustFuzzy=!c.exact&&c.n>=6&&c.anchors>=4&&final;
   const accept=strong||robustFuzzy||confirmed&&((c.exact&&c.n>=3)||c.n>=5)||moderate&&final&&(current<0||hit===current+1);
   if(!accept){pending={index:hit,key:c.key,at:now};return unchanged('candidate')}
   current=hit;pending=null;lastAccepted=c.key;lastAt=now;return {kind:'matched',index:current,changed:true}
  }
  return {sections,consume,select,hold,get index(){return current}}
 }
 function resample(samples,rate){
  if(rate===16000)return Float32Array.from(samples);
  const length=Math.floor(samples.length*16000/rate),out=new Float32Array(length);
  for(let j=0;j<length;j++){const a=j*rate/16000,b=(j+1)*rate/16000;let sum=0,w=0;for(let k=Math.floor(a);k<Math.ceil(b)&&k<samples.length;k++){const f=Math.min(b,k+1)-Math.max(a,k);if(f>0){sum+=samples[k]*f;w+=f}}out[j]=w?sum/w:0}return out
 }
 globalThis.RFollow={normalize,words,linesFrom,compile,candidates,create,createSections,discovery,resample};
})();
