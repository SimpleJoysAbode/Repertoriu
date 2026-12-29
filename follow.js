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
 // Match recent recognized words against entire lyric sections, not lines.
 const anchorWord=t=>t.length>=3&&!/^\d+$/.test(t)&&(!common.has(t)||['isus','domnul','dumnezeu'].includes(t));
 function vocalWords(text){return words(text).map(t=>t.replace(/(.)\1{2,}/gu,'$1')).filter(Boolean)}
 function sectionEvidence(tokens,ts,frequency,count){
  const n=ts.length,m=tokens.length;if(n<2||m<2)return null;
  const w=t=>anchorWord(t)?(1.55+.65*(1-(frequency.get(t)||1)/Math.max(1,count))):.45;
  let previous=Array(m+1).fill(null),best=null;
  const choose=(a,b)=>!a||b&&b.score>a.score?b:a;
  for(let i=1;i<=n;i++){
   const row=Array(m+1).fill(null),t=ts[i-1];
   for(let j=1;j<=m;j++){
    const v=tokens[j-1],exact=t===v,close=!exact&&editOne(t,v),weight=exact?w(v):close&&anchorWord(v)?w(v)*.48:-1.35;
    const p=previous[j-1];
    let d=exact||close?{score:weight,anchors:exact&&anchorWord(v)?[v]:[],matches:exact?1:0,near:close?1:0,errors:0,steps:1,start:i,end:i}:null;
    if(p){let q={score:p.score+weight,anchors:exact&&anchorWord(v)&&!p.anchors.includes(v)?[...p.anchors,v]:p.anchors,matches:p.matches+(exact?1:0),near:p.near+(close?1:0),errors:p.errors+(!exact&&!close?1:0),steps:p.steps+1,start:p.start,end:i};if(q.score>0)d=choose(d,q)}
    const insertion=previous[j];if(insertion&&insertion.score>.9)d=choose(d,{...insertion,score:insertion.score-.9,errors:insertion.errors+1,steps:insertion.steps+1});
    const deletion=row[j-1];if(deletion&&deletion.score>.9)d=choose(d,{...deletion,score:deletion.score-.9,errors:deletion.errors+1,steps:deletion.steps+1});
    row[j]=d;
    if(!d||!exact&&!close||d.anchors.length<2||d.matches<2||d.matches+d.near<3||d.errors>Math.max(2,Math.floor(d.matches*.55)))continue;
    const trailing=n-i;if(trailing>5)continue;
    const evidence={...d,score:d.score*(1-.085*trailing),trailing,key:ts.slice(d.start-1,i).join(' ')};
    if(!best||evidence.score>best.score)best=evidence;
   }
   previous=row;
  }
  return best
 }
 function createSections(blocks){
  let verse=0;
  const sections=blocks.map((b,i)=>{if(b.type!=='chorus')verse++;return {index:i,label:b.label||(b.type==='chorus'?'Refren':'Strofa '+verse),text:b.lines.join('\n')}});
  const tokens=sections.map(s=>vocalWords(s.text).slice(0,2500)),frequency=new Map();
  for(const a of tokens)for(const t of new Set(a))frequency.set(t,(frequency.get(t)||0)+1);
  // Contextual spelling repair applies only to the matching index. The
  // raw ASR transcript and all stored lyrics stay untouched.
  const vocabulary=[...frequency.keys()],lookup=new Set(vocabulary),aliases=new Map();
  function contextualWord(word){
   if(lookup.has(word)||word.length<5)return word;
   if(aliases.has(word))return aliases.get(word);
   let candidate=null;
   for(const v of vocabulary){if(!anchorWord(v)||!editOne(word,v))continue;if(candidate!==null){candidate=null;break}candidate=v}
   const value=candidate||word;if(aliases.size<512)aliases.set(word,value);return value
  }
  // Songs often open a chorus with a repeated distinctive hook, such as a
  // repeated name. Ordinary ASR may return only that word, misspelled.
  // Never count repeated copies as independent evidence for other matches.
  const hooks=[];
  for(let i=0;i<tokens.length;i++){
   if(blocks[i].type!=='chorus')continue;
   const a=tokens[i],seen=new Set();
   for(let j=1;j<Math.min(a.length,12);j++){const v=a[j];if(v!==a[j-1]||v.length<4||!anchorWord(v)||frequency.get(v)!==1||seen.has(v))continue;
    // A competing near-spelling in another section makes this cue ambiguous.
    if(vocabulary.some(w=>w!==v&&editOne(v,w)&&tokens.some((t,k)=>k!==i&&t.includes(w))))continue;
    seen.add(v);hooks.push({index:i,word:v});
   }
  }
  let current=-1,pending=null,holdUntil=0,lastAccepted='',lastAt=0,lastHook='',lastHookAt=0;
  function hookCandidate(raw,ts){
   const tail=ts.slice(-5),rawTail=raw.slice(-5);
   if(tail.length<2)return null;
   const matches=hooks.filter(h=>{
    let n=0;for(let i=tail.length-1;i>=0&&tail[i]===h.word;i--)n++;
    // Require two sung occurrences at the newest edge, not just an old
    // word in the rolling buffer; repaired spelling needs the same cue.
    return n>=2&&tail.at(-1)===h.word&&rawTail.filter(w=>w===h.word||editOne(w,h.word)).length>=2
   });
   return matches.length===1?matches[0]:null
  }
  function select(i,now=Date.now()){if(!Number.isInteger(i)||i<0||i>=sections.length)return null;current=i;pending=null;holdUntil=now+2500;lastAccepted='';lastHook='';lastHookAt=0;return i}
  function hold(now=Date.now(),ms=2800){holdUntil=Math.max(holdUntil,now+ms);pending=null}
  function consume(text,{final=false,now=Date.now()}={}){
   const unchanged=kind=>({kind,index:current,changed:false});
   if(now<holdUntil)return unchanged('held');
   const raw=vocalWords(text).slice(-24),ts=raw.map(contextualWord);if(ts.length<2){pending=null;return unchanged('unmatched')}
   const hook=hookCandidate(raw,ts);
   const hits=[];for(let i=0;i<tokens.length;i++){const evidence=sectionEvidence(tokens[i],ts,frequency,sections.length);if(evidence)hits.push({...evidence,index:i})}
   hits.sort((a,b)=>b.score-a.score||a.trailing-b.trailing);
   if(hook&&final&&(!hits.length||hits[0].index===hook.index||hits[0].trailing>=2)){
    if(hook.index===current){pending=null;return unchanged('matched')}
    // Overlapping inference windows must not jump back to a chorus just
    // identified a moment ago after the next verse has already started.
    if(lastHook===hook.word&&now-lastHookAt<6500)return unchanged('held');
    current=hook.index;pending=null;lastAccepted=hook.word;lastAt=now;lastHook=hook.word;lastHookAt=now;
    return {kind:'matched',index:current,changed:true,evidence:'repeated-hook'}
   }
   if(!hits.length){
    // A unique two-word phrase with two meaningful words is useful when
    // singing is slow; allow it only for the next section or chorus.
    const pair=ts.slice(-2);if(final&&current>=0&&pair.every(t=>anchorWord(t)&&t.length>=4)&&pair[0]!==pair[1]&&raw.slice(-2).some((t,i)=>t===pair[i])){
     const found=tokens.map((a,i)=>a.some((t,j)=>t===pair[0]&&a[j+1]===pair[1])?i:-1).filter(i=>i>=0);
     if(found.length===1&&found[0]!==current&&(found[0]===current+1||blocks[found[0]].type==='chorus')){
      current=found[0];pending=null;lastAccepted=pair.join(' ');lastAt=now;return {kind:'matched',index:current,changed:true,evidence:'short-phrase'}
     }
    }
    pending=null;return unchanged('unmatched')
   }
   let hit=hits[0],other=hits[1];
   // A newly sung phrase should outrank older words in an overlapping window.
   if(hit.index===current){const newer=hits.find(x=>x.index!==current&&x.trailing<=1&&x.end>hit.end&&x.anchors.length>=2&&x.matches>=3&&x.score>=4.1);
    if(newer){const rival=hits.find(x=>x.index!==current&&x.index!==newer.index&&x.end>=newer.end-1&&x.score>=newer.score*.86);
     if(!rival&&hit.trailing>=2){other=null;hit=newer}}
   }
   const margin=other?hit.score-other.score:hit.score;
   if(other&&margin<Math.max(.9,hit.score*.14)){pending=null;return unchanged(hit.index===current||other.index===current?'matched':'ambiguous')}
   if(hit.index===current){pending=null;return unchanged('matched')}
   if(hit.key===lastAccepted&&now-lastAt<4000)return unchanged('held');
   const confirmed=pending?.index===hit.index&&now-pending.at<10000&&pending.key!==hit.key;
   const clean=hit.errors===0&&hit.near===0;
   const strong=hit.anchors.length>=3&&hit.matches>=4&&hit.score>=5.8;
   const short=hit.anchors.length>=2&&hit.matches>=3&&hit.score>=4.1&&hit.trailing<=2;
   const accept=strong||short&&(final&&(clean||hit.matches>=4||hit.anchors.length>=3&&hit.score>=4.8)||confirmed)||confirmed&&hit.matches>=3&&hit.score>=3.8;
   if(!accept){pending={index:hit.index,key:hit.key,at:now};return unchanged('candidate')}
   current=hit.index;pending=null;lastAccepted=hit.key;lastAt=now;return {kind:'matched',index:current,changed:true};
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
