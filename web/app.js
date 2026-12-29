'use strict';
(function app(){
'use strict';
const M=globalThis.RModel,S=globalThis.RStore,C=globalThis.RCloud,$=id=>document.getElementById(id);
const main=$('main'),nav=$('nav'),dialog=$('dialog');
const maxAudio=25*1024*1024,maxBackup=100*1024*1024;
const defaultCats=['Crăciun','Paște','Nuntă','Tineri','Evanghelizare','Duminică dimineața','Duminică seara','Laudă','Închinare'];
let followView=null;
let updateTasks=0,historyTab='performances',activityPage=0,activitySearchTimer=null,lastSearchSignature='';
let state=null,scope=null,libraryId=null,user=null,busy=false,pending=null,initialized=false,onlineVerified=false,saveTimer=null,toastTimer=null,player=null,recording=null,wake=null;
let page='songs',selected=null,tab='lyrics',worship=false,programContext=null,filters={q:'',searchScope:'all',category:'',key:'',sort:'az',favorite:false,learn:false,archived:false},historyFilter={q:'',location:'',from:'',to:'',category:''};
let prefs={font:22,chords:false,theme:'light',showNumbers:false,worshipFont:28,keepAwake:false,openInWorship:false,voiceEngine:'local',voiceModel:'base'};try{Object.assign(prefs,JSON.parse(localStorage.getItem('repertoriu-preferences')||'{}'))}catch{}prefs.font=Math.min(42,Math.max(14,Number(prefs.font)||22));prefs.chords=prefs.chords===true;prefs.showNumbers=prefs.showNumbers===true;prefs.keepAwake=prefs.keepAwake===true;prefs.openInWorship=prefs.openInWorship===true;if(!['local','browser'].includes(prefs.voiceEngine))prefs.voiceEngine='local';if(!['base','tiny'].includes(prefs.voiceModel))prefs.voiceModel='base';prefs.worshipFont=Math.min(64,Math.max(14,Number(prefs.worshipFont)||28));if(!['light','dark','system'].includes(prefs.theme))prefs.theme='light';
function setPrefs(){document.documentElement.dataset.theme=prefs.theme;const dark=prefs.theme==='dark'||prefs.theme==='system'&&matchMedia('(prefers-color-scheme: dark)').matches;document.querySelector('meta[name=theme-color]')?.setAttribute('content',dark?'#292d29':'#ffffff');try{localStorage.setItem('repertoriu-preferences',JSON.stringify(prefs))}catch{}}
setPrefs();
const names={songs:'Cântări',programs:'Programe',history:'Istoric',settings:'Setări'};
const types={recording:'Înregistrări personale',reference:'Versiuni de referință',backing:'Negative instrumentale'};
const typeSingle={recording:'Înregistrare personală',reference:'Versiune de referință',backing:'Negativ instrumental'};
const statuses={planned:'Planificat',completed:'Finalizat',cancelled:'Anulat'};
const paths={expand:'M9 4H4v5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5',songs:'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1z M12 6v14',programs:'M4 6h16v15H4z M4 10h16 M8 3v5 M16 3v5 M8 14h3 M14 14h3 M8 17h3',history:'M3 12a9 9 0 1 1 2.6 6.4 M3 5v7h7 M12 7v5l3 2',awake:'M8 3h8a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2 M10 17h4',check:'M5 12l4 4L19 6',settings:'M4 7h16 M4 12h16 M4 17h16 M8 5v4 M16 10v4 M10 15v4',search:'M10 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12 M15 15l5 5',next:'M9 5l7 7-7 7',back:'M15 5l-7 7 7 7',plus:'M12 5v14 M5 12h14',mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0z M6 11v1a6 6 0 0 0 12 0v-1 M12 18v4 M9 22h6'};
function node(tag,cls='',...children){const e=document.createElement(tag);if(cls)e.className=cls;add(e,...children);return e}
function add(parent,...children){for(const x of children.flat(Infinity)){if(x===null||x===undefined||x===false)continue;parent.append(typeof x==='string'||typeof x==='number'?document.createTextNode(String(x)):x)}return parent}
function icon(name){const ns='http://www.w3.org/2000/svg',s=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('class','icon');s.setAttribute('aria-hidden','true');p.setAttribute('d',paths[name]||'');s.append(p);return s}
function btn(label,fn,cls='',ico){const b=node('button',cls,ico?icon(ico):null,node('span','',label));b.type='button';b.addEventListener('click',()=>{try{const v=fn();if(v&&typeof v.then==='function'){updateTasks++;Promise.resolve(v).catch(report).finally(()=>{updateTasks--})}}catch(e){report(e)}});return b}
function input(type,value='',name='',placeholder=''){const e=node('input');e.type=type;e.value=value??'';e.name=name;e.placeholder=placeholder;return e}
function select(options,value='',name=''){const e=node('select');e.name=name;for(const opt of options){const [v,t]=Array.isArray(opt)?opt:[opt,opt];const o=node('option','',t);o.value=v;e.append(o)}if([...e.options].some(o=>o.value===String(value)))e.value=value;return e}
const muted=s=>node('small','muted',s), cap=s=>node('div','caption',s), bar=(...x)=>node('div','bar',...x), stack=(...x)=>node('div','stack',...x), surface=(...x)=>node('section','surface',...x), pad=(...x)=>node('div','pad stack compact',...x), empty=s=>node('p','empty',s);
function label(text,el,hint){
 if(el.type==='date'){
  const placeholder=node('span','date-placeholder','Alege data');placeholder.setAttribute('aria-hidden','true');
  const control=node('span','date-control',el,placeholder);
  const update=()=>{control.dataset.empty=String(!el.value)};
  el.addEventListener('input',update);el.addEventListener('change',update);update();
  return node('label','date-field',text,control,hint?muted(hint):null)
 }
 return node('label','',text,el,hint?muted(hint):null)
}
function check(text,checked,fn){const i=input('checkbox');i.checked=checked;i.addEventListener('change',()=>fn(i.checked));return node('label','check',i,text)}
function say(msg,error=false){const n=$('notice');n.textContent=msg||'';n.classList.toggle('error',error);n.hidden=!msg}
function toast(msg){const t=$('toast');t.textContent=msg;t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{t.hidden=true},3800)}
function report(e){say(e?.message||String(e),true);status()}
function dateText(s){return M.validDate(s)?s.split('-').reverse().join('.'):s||'—'}
function sizeText(n){return n<1024*1024?(n/1024).toFixed(0)+' KB':(n/1024/1024).toFixed(1)+' MB'}
function song(id,d=state?.data){return d?.songs.find(x=>x.id===id)}
function prog(id,d=state?.data){return d?.programs.find(x=>x.id===id)}
function markFor(p,i){return state.data.performances.find(h=>h.programId===p.id&&h.itemId===i.id)}
function dirty(){return !!state&&!M.same(state.data,state.base)}
function status(text){const e=$('sync-status');if(text)e.textContent=text;else if(!state)e.textContent=C?.configured?'Conectare privată':'Inițializare';else if(!C.configured){e.textContent='Local';e.title='Datele personale sunt salvate doar pe acest dispozitiv.';e.setAttribute('aria-label',e.title)}else if(busy)e.textContent='Se sincronizează…';else if(!navigator.onLine)e.textContent=dirty()?'Offline · modificări locale':'Offline';else if(pending)e.textContent='Conflict de rezolvat';else if(!onlineVerified)e.textContent='Verificare necesară';else e.textContent=dirty()?'De sincronizat':'Sincronizat';$('sync-now').hidden=!C?.configured||!state||worship;$('sync-now').disabled=busy||!navigator.onLine||!!recording}
$('sync-now').onclick=()=>sync(true).catch(report);
function stopAudio(){if(player){const old=player;player=null;old.el.pause();old.el.removeAttribute('src');old.el.load();URL.revokeObjectURL(old.url)}$('audio-status').hidden=true;document.body.classList.remove('audio-playing')}
function audioIndicator(){const a=$('audio-status');if(!player){a.hidden=true;return}a.hidden=false;a.replaceChildren(node('div','grow',node('strong','',player.asset.title),muted(player.asset.kind==='backing'?'Negativ instrumental':'Material audio')),btn(player.el.paused?'Reia':'Pauză',()=>{if(!player)return;if(player.el.paused)player.el.play().then(audioIndicator).catch(report);else{player.el.pause();audioIndicator()}},'small'),btn('Oprește',stopAudio,'primary small'));document.body.classList.add('audio-playing')}

let wakeEpoch=0,wakePending=false,wakeFailure='';
function paintWake(){for(const b of document.querySelectorAll('[data-awake]')){const active=!!wake&&!wake.released;b.setAttribute('aria-pressed',String(prefs.keepAwake));b.dataset.locked=String(active);b.querySelector('span').textContent=b.closest('.worship-toolbar')?(active?'Activ':prefs.keepAwake?(wakePending?'…':'Indisponibil'):'Ecran'):(active?'Ecran activ':prefs.keepAwake?(wakePending?'Se activează…':'Menținere indisponibilă'):'Menține ecranul activ');b.setAttribute('aria-label',active?'Oprește menținerea ecranului activ':prefs.keepAwake?'Dezactivează menținerea ecranului':'Menține ecranul activ');b.title=active?'Ecranul rămâne aprins cât timp aplicația este vizibilă.':wakeFailure||'Împiedică stingerea automată a ecranului.'}}
async function releaseWake(){wakeEpoch++;const old=wake;wake=null;wakePending=false;paintWake();try{await old?.release()}catch{}}
async function acquireWake(){
 if(!prefs.keepAwake||document.visibilityState!=='visible'){paintWake();return}
 if(!navigator.wakeLock?.request){wakeFailure='Browserul nu permite blocarea automată a ecranului. Folosește Configurări iPad → Afișaj și luminozitate → Auto-blocare.';paintWake();return}
 if(wake&&!wake.released||wakePending){paintWake();return}
 const epoch=++wakeEpoch;wakePending=true;wakeFailure='';paintWake();
 try{const lock=await navigator.wakeLock.request('screen');if(epoch!==wakeEpoch||!prefs.keepAwake||document.hidden){await lock.release();return}wake=lock;lock.addEventListener('release',()=>{if(wake===lock){wake=null;paintWake()}},{once:true})}
 catch(e){if(epoch===wakeEpoch)wakeFailure='iPadOS nu a permis menținerea ecranului activ. Verifică modul de consum redus și încearcă din nou.'}
 finally{if(epoch===wakeEpoch){wakePending=false;paintWake()}}
}
function updateWake(){if(prefs.keepAwake&&!document.hidden)acquireWake();else releaseWake()}
function awakeButton(){const b=btn('Menține ecranul activ',async()=>{prefs.keepAwake=!prefs.keepAwake;setPrefs();if(prefs.keepAwake){await acquireWake();if(!wake)toast(wakeFailure||'Ecranul nu poate fi menținut activ momentan.')}else await releaseWake()},'small awake-control','awake');b.dataset.awake='true';b.setAttribute('aria-pressed',String(prefs.keepAwake));return b}
function canNavigate(){if(dialog.open){toast('Închide fereastra activă.');return false}if(recording){toast('Oprește și salvează înregistrarea înainte de a continua.');return false}if(busy){toast('Operațiune în curs.');return false}return true}
function go(p){if(!canNavigate())return;flushActivitySearch();rememberLibraryScroll();catalogUI.reset();stopAudio();worship=false;updateWake();programContext=null;page=p;selected=null;tab='lyrics';returnScroll=p==='songs';render();if(p!=='songs')window.scrollTo({top:0,behavior:'instant'})}
function openSong(id,ctx=null,searchQuery=''){
 if(!canNavigate()||!song(id))return;rememberLibraryScroll();
 const enter=()=>{if(!canNavigate()||!song(id))return;catalogUI.reset();stopAudio();page='songs';selected=id;tab='lyrics';programContext=ctx;worship=prefs.openInWorship;recordSongVisit(id,searchQuery);render();updateWake();window.scrollTo(0,0)};
 const s=song(id);if(s.source?.catalogId&&(!(s.source.textRevision>=4)||s.source.lyricsState==='unverified'))return verifyOriginal(id).then(enter);
 enter()
}
function worshipMode(on){if(!canNavigate())return;stopAudio();worship=on;tab='lyrics';render();updateWake();window.scrollTo(0,0)}
function closeDetail(){if(!canNavigate())return;stopAudio();worship=false;updateWake();if(programContext){page='programs';programContext=null}else{page='songs';returnScroll=true}selected=null;tab='lyrics';render()}
function schedule(){clearTimeout(saveTimer);if(C?.configured&&state&&navigator.onLine)saveTimer=setTimeout(()=>{if(!dialog.open&&!recording&&!worship&&!player&&!busy&&!pending)sync(false).catch(report)},1400)}
async function mutate(fn,blobs=[]){if(!state||busy)throw Error('Operațiune în curs.');busy=true;status();const old=state;try{const d=M.clone(old.data);fn(d);M.validate(d);state=await S.write(scope,{...old,data:d},old.stamp,blobs);pending=null;say('');return true}finally{busy=false;status();schedule()}}
function showDialog(title,fields,onSave,{saveLabel='Salvează',cancelLabel='Anulează'}={}){
 if(dialog.open)throw Error('Închide fereastra activă.');const form=node('form','');const heading=node('h2','',title);heading.id='dialog-title';const err=node('div','form-error');err.setAttribute('role','alert');const cancel=btn(cancelLabel,()=>dialog.close(),'ghost');const submit=node('button','primary',saveLabel);submit.type='submit';const controls=node('div','form-actions',cancel,submit);form.append(heading,...fields,err,controls);dialog.replaceChildren(form);
 form.onsubmit=async e=>{e.preventDefault();submit.disabled=true;cancel.disabled=true;err.textContent='';try{const r=await onSave(new FormData(form),form);if(r!==false){dialog.close();render();schedule()}}catch(e){err.textContent=e.message||String(e)}finally{submit.disabled=false;cancel.disabled=false}};dialog.oncancel=e=>{if(submit.disabled)e.preventDefault()};dialog.showModal();
}
function textField(name,text,value='',required=false,max=400){const i=input('text',value,name);i.required=required;i.maxLength=max;return label(text,i)}
function dateField(name,text,value){const i=input('date',value,name);i.required=true;return label(text,i)}
function area(name,text,value='',required=false,max=200000,hint=''){const t=node('textarea');t.name=name;t.value=value;t.required=required;t.maxLength=max;return label(text,t,hint)}
const val=(f,k)=>String(f.get(k)||'').trim();
function showLogin(){
 nav.hidden=true;$('shell').classList.add('no-nav');main.replaceChildren();let email=input('email','','email'),password=input('password','','password');email.required=true;email.autocomplete='username';password.required=true;password.autocomplete='current-password';let error=node('p','form-error');let submit=node('button','primary','Conectează-te');submit.type='submit';let form=node('form','stack',label('Adresa de e-mail',email),label('Parolă',password),submit,error);
 form.onsubmit=async e=>{e.preventDefault();submit.disabled=true;error.textContent='';try{await C.login(email.value.trim(),password.value);password.value='';await openCloud(false)}catch(e){error.textContent=e.message;try{await C.logout()}catch{}state=null;user=null;status()}finally{submit.disabled=false}};
 main.append(node('section','surface pad login stack',node('h1','','Bibliotecă privată'),muted('Acces numai pentru conturile invitate. Cere administratorului un cont.'),form));
}
function membershipKey(u){return 'repertoriu-membership:'+C.url+':'+u.id}
async function openCloud(allowOffline){
 user=C.current();if(!user)throw Error('Autentificare necesară.');let remote;
 try{remote=await C.library();libraryId=remote.library_id;onlineVerified=true;try{localStorage.setItem(membershipKey(user),libraryId)}catch{}}
 catch(e){if(!allowOffline||e instanceof C.ApiError||navigator.onLine)throw e;libraryId=localStorage.getItem(membershipKey(user));if(!M.isId(libraryId))throw Error('Prima conectare necesită internet.');onlineVerified=false}
 scope='cloud:'+C.url+':'+user.id+':'+libraryId;state=await S.state(scope);
 if(!remote&&!state.stamp)throw Error('Biblioteca nu este disponibilă offline.');
 initialized=true;page='songs';selected=null;const restored=restoreUpdateView();if(selected)await verifyOriginal(selected);render();updateWake();if(restored)restoreUpdateScroll();if(remote)await sync(false,remote);
}
async function logout(){
 if(!canNavigate())return;if(dirty()){if(!confirm('Există modificări nesincronizate. Exportă un backup înainte de deconectare. Continui și ștergi copia locală?'))return}else if(!confirm('Te deconectezi? Copia locală a bibliotecii private va fi eliminată.'))return;
 stopAudio();clearTimeout(saveTimer);busy=true;try{await S.removeScope(scope);try{localStorage.removeItem(membershipKey(user))}catch{}try{await C.logout()}catch{}state=null;scope=null;libraryId=null;user=null;pending=null;onlineVerified=false;initialized=false;showLogin();say('')}finally{busy=false;status()}
}
async function sync(manual=false,initialRemote=null,resolution=null){
 if(!C?.configured||!state||busy||recording||worship||player||dialog.open&&!resolution)return;
 if(!navigator.onLine){if(manual)toast('Nu există conexiune la internet.');return}
 if(pending&&!resolution&&!manual)return;busy=true;status();let conflict=null;
 try{
  for(let attempt=0;attempt<3;attempt++){
   const current=state,remote=initialRemote||await C.library();initialRemote=null;onlineVerified=true;
   if(remote.library_id!==libraryId)throw Error('Biblioteca contului s-a schimbat. Reconectează-te.');
   let choices={};
   if(resolution){if(resolution.stamp!==current.stamp||resolution.revision!==remote.revision||!M.same(resolution.remote,remote.document))throw Error('Datele s-au schimbat între timp. Sincronizează din nou.');choices=resolution.choices}
   const merged=M.merge(current.base,current.data,remote.document,choices);
   if(merged.conflicts.length){conflict={stamp:current.stamp,revision:remote.revision,remote:remote.document,conflicts:merged.conflicts};pending=conflict;break}
   M.validate(merged.data);
   if(!M.same(merged.data,remote.document)){
    const remoteIds=new Set(remote.document.audio.map(a=>a.id));
    for(const a of merged.data.audio){if(remoteIds.has(a.id))continue;const blob=await S.getAudio(scope,a.id);if(!blob)throw Error('Fișierul audio lipsește din copia locală: '+a.title+'.');await C.upload(libraryId,a,blob)}
    const ok=await C.commit(libraryId,remote.revision,merged.data);
    if(ok!==true){resolution=null;continue}
    state=await S.write(scope,{data:merged.data,base:M.clone(merged.data),revision:remote.revision+1},current.stamp);
   }else if(!M.same(current.data,merged.data)||current.revision!==remote.revision||!M.same(current.base,remote.document)){
    state=await S.write(scope,{data:merged.data,base:M.clone(remote.document),revision:remote.revision},current.stamp);
   }
   pending=null;say(merged.renumbered.length?'Cântări adăugate simultan: '+merged.renumbered.map(x=>x.title+' #'+x.previous+' → #'+x.number).join('; '):'');
   if(manual)toast('Biblioteca este sincronizată.');render();return;
  }
  if(!conflict)throw Error('Biblioteca se modifică pe alt dispozitiv. Încearcă din nou.');
 }catch(e){if(e instanceof C.ApiError&&[401,403].includes(e.status)){onlineVerified=false;say('Accesul cloud nu a putut fi verificat. Datele locale nu au fost șterse. Exportă un backup dacă este necesar.',true)}else say('Sincronizare nefinalizată. Modificările locale rămân salvate.\n'+e.message,true);if(resolution)throw e}
 finally{busy=false;status()}
 if(conflict&&manual&&!dialog.open)resolveConflict(conflict);else if(conflict)say('Există modificări simultane ale acelorași date. Apasă Sincronizează pentru a alege versiunea.');
}
function resolveConflict(p){
 const fields=p.conflicts.map((c,i)=>node('section','stack compact',node('h3','',(c.local?.title||c.remote?.title||c.collection)+' · '+(i+1)),cap('Versiune locală'),node('pre','conflict',JSON.stringify(c.local,null,2)),cap('Versiune cloud'),node('pre','conflict',JSON.stringify(c.remote,null,2)),label('Alege versiunea',select([['','Alege…'],['local','Păstrează local'],['remote','Păstrează cloud']], '', 'c'+i))));
 for(const field of fields)field.querySelector('select').required=true;
 showDialog('Rezolvă modificările simultane',fields,async f=>{const choices={};p.conflicts.forEach((c,i)=>choices[c.code]=f.get('c'+i));await sync(true,null,{...p,choices})},{saveLabel:'Aplică și sincronizează'})
}
function disposeFollow(){const view=followView;followView=null;view?.close()}
function render(){
 disposeFollow();status();if(!state){showLogin();return}
 document.body.classList.toggle('worship',worship);document.documentElement.classList.toggle('worship-active',worship);nav.hidden=worship;$('shell').classList.toggle('no-nav',worship);$('brand-note').textContent=C.configured?'Bibliotecă privată':'Bibliotecă locală';
 nav.replaceChildren(...Object.entries(names).map(([v,n])=>{const b=btn(n,()=>go(v),page===v?'active':'',v);b.setAttribute('aria-label',n);if(page===v)b.setAttribute('aria-current','page');return b}));
 if(page==='songs'){if(catalogUI.mode&&!selected&&!worship)catalogUI.catalogView();else library()}else if(page==='programs')programs();else if(page==='history')history();else settings();
 paintWake();
 if(recording){for(const b of [...nav.querySelectorAll('button'),...main.querySelectorAll('button')])if(!['Oprește și salvează','Anulează înregistrarea'].includes(b.textContent))b.disabled=true;for(const x of main.querySelectorAll('input,select,textarea'))x.disabled=true;}
}

let libraryIndex=null,libraryRequest=null,libraryIndexError='',libraryPage=0,libraryScroll=0,returnScroll=false,filtersExpanded=false;
let quick=new URLSearchParams(location.search).get('quick')||'';
const libraryPageSize=60;
function loadLibraryIndex(force=false){
 if(libraryRequest)return libraryRequest;
 if(!force&&libraryIndex!==null)return Promise.resolve(libraryIndex);
 libraryRequest=globalThis.RCatalog.list().then(rows=>{if(rows.length||!libraryIndex?.length){libraryIndex=rows;libraryIndexError=''}else{libraryIndexError='Colecția nu a putut fi actualizată.'}return libraryIndex}).catch(e=>{libraryIndexError=e.message;return libraryIndex||[]}).finally(()=>{libraryRequest=null});
 return libraryRequest;
}
function currentRows(o=filters){return globalThis.RLibrary.rows(state.data,libraryIndex||[],o)}
function rememberLibraryScroll(){if(page==='songs'&&!selected&&!catalogUI.mode)libraryScroll=window.scrollY||0}
function restoreLibraryScroll(){if(!returnScroll||page!=='songs'||selected)return;returnScroll=false;requestAnimationFrame(()=>{if(page==='songs'&&!selected&&!catalogUI.mode)window.scrollTo({top:libraryScroll,behavior:'auto'})})}
async function originalRecord(s){
 if(!s?.source?.catalogId)return null;
 if(libraryIndex===null)await loadLibraryIndex();
 const r=await globalThis.RCatalog.get(s.source.catalogId);
 return r?.sourceExact===true&&r.id===s.source.catalogId?r:null
}
async function verifyOriginal(id){
 const s=song(id);if(!s?.source?.catalogId||s.source.textRevision>=4&&s.source.lyricsState!=='unverified')return;
 const originalScope=scope,originalText=s.lyrics;let r;
 busy=true;status('Verificăm versurile originale…');
 try{r=await originalRecord(s)}catch{}finally{busy=false;status()}
 if(!r||scope!==originalScope||song(id)?.lyrics!==originalText)return;
 try{await mutate(d=>globalThis.RLibrary.reconcileOriginal(song(id,d),r))}catch(e){report(e)}
}
async function recordForRef(ref){
 if(!ref.startsWith('catalog:')){if(!song(ref))throw Error('Cântarea nu mai există.');return null}
 const r=await globalThis.RCatalog.get(ref.slice(8));if(!r)throw Error('Cântarea nu este disponibilă. Verifică legătura la internet.');return r
}
async function openLibraryRow(r,searchQuery=filters.q){
 if(!canNavigate()||dialog.open)return;
 flushActivitySearch();rememberLibraryScroll();
 if(r.localId)return openSong(r.localId,null,searchQuery);
 const originalScope=scope;
 // A shared song becomes editable as soon as it is opened, without an import dialog.
 busy=true;status('Se deschide cântarea…');let record;
 try{record=await recordForRef(r.ref)}finally{busy=false;status()}
 if(scope!==originalScope||page!=='songs'||worship||dialog.open)return;
 let id;await mutate(d=>{id=globalThis.RLibrary.materialize(d,record,globalThis.RCatalog.source)});
 await openSong(id,null,searchQuery)
}


function startupProgress(p){const label=$('startup-phase'),detail=$('startup-detail'),bar=$('startup-progress');if(!label||!bar)return;const titles={manifest:'Verificăm colecția',cache:'Pregătim biblioteca locală',download:'Descărcăm cântările',verify:'Verificăm colecția',decompress:'Deschidem colecția',index:'Pregătim căutarea',ready:'Biblioteca este gata'};label.textContent=titles[p.phase]||'Se încarcă biblioteca';detail.textContent=p.detail||'';if(Number.isFinite(p.fraction)){bar.value=Math.min(1,Math.max(0,p.fraction))}else bar.removeAttribute('value')}
function applyQuick(){const v=quick;quick='';if(v==='favorites'){page='songs';filters.favorite=true}else if(v==='programs')page='programs';else if(v==='history')page='history';else if(v==='search')page='songs';return v}
function tabletWidget(){
 const upcoming=state.data.programs.filter(p=>p.status==='planned'&&p.date>=M.date()).sort((a,b)=>a.date.localeCompare(b.date))[0],favs=state.data.songs.filter(s=>s.favorite&&!s.archived).length;
 const box=node('section','tablet-widget');box.setAttribute('aria-label','Acces rapid');
 const actions=node('div','widget-actions',btn('Caută cântări',()=>{Object.assign(filters,{q:'',searchScope:'all',favorite:false,archived:false,learn:false,category:'',key:''});libraryPage=0;render();main.querySelector('input[type=search]')?.focus()},'widget-action','search'),btn('Favorite · '+favs,()=>{Object.assign(filters,{favorite:true,archived:false,learn:false,q:'',searchScope:'all',category:'',key:''});libraryPage=0;render()},'widget-action','songs'),btn('Programe',()=>go('programs'),'widget-action','programs'),btn('Istoric',()=>go('history'),'widget-action','history'));
 add(box,actions,upcoming?node('div','widget-next',muted('Următorul program'),node('strong','',upcoming.title),muted(dateText(upcoming.date)+' · '+upcoming.location)):null);return box
}

function filterPicker(el,title){
 const trigger=btn('',()=>{if(!canNavigate())return;
  const heading=node('h2','',title);heading.id='dialog-title';
  const choices=node('div','picker-options');
  const current=el.value;
  for(const opt of el.options){
   const b=btn(opt.textContent,()=>{el.value=opt.value;dialog.close();el.dispatchEvent(new Event('change',{bubbles:true}));update();trigger.focus()},'picker-option'+(opt.value===current?' chosen':''));
   b.setAttribute('aria-pressed',String(opt.value===current));if(opt.value===current)b.append(icon('check'));choices.append(b)
  }
  dialog.replaceChildren(node('div','picker-panel',bar(heading,node('span','grow'),btn('Închide',()=>dialog.close(),'ghost small')),choices));
  dialog.oncancel=null;dialog.showModal();choices.querySelector('.chosen')?.focus()
 },'filter-trigger');
 trigger.setAttribute('aria-haspopup','dialog');
 const chevron=icon('next');chevron.classList.add('picker-chevron');trigger.append(chevron);
 el.hidden=true;el.setAttribute('aria-hidden','true');el.tabIndex=-1;
 function update(){const name=el.selectedOptions[0]?.textContent||title;trigger.querySelector('span').textContent=name;trigger.setAttribute('aria-label',title+': '+name)}
 el.addEventListener('change',update);update();return {root:node('div','filter-picker',el,trigger),update}
}
function library(){
 const d=state.data;
 if(selected&&!song(selected)){selected=null;worship=false;updateWake()}
 const split=node('div','split'+(selected?' has-detail':'')),list=node('section','pane list-pane stack compact'),detail=node('section','pane detail-pane stack compact');
 const title=node('div','section-title',node('h1','','Cântări'),btn('Adaugă',()=>editSong(null),'primary small','plus'));
 const q=input('search',filters.q,'','Caută titlu, autor sau versuri');q.setAttribute('aria-label','Caută cântări');const query=node('div','search-box',icon('search'),q);
 const searchScopes=node('div','search-scopes',...Object.entries({all:'Toate',title:'Titlu',lyrics:'Versuri',author:'Autor'}).map(([v,n])=>{const b=btn(n,()=>{filters.searchScope=v;for(const x of searchScopes.querySelectorAll('button'))x.setAttribute('aria-pressed',String(x.dataset.scope===v));filterChanged()},'small');b.dataset.scope=v;b.setAttribute('aria-pressed',String(filters.searchScope===v));return b}));searchScopes.setAttribute('aria-label','Caută în');searchScopes.hidden=!filters.q;
 const cat=select([['','Toate categoriile']],filters.category);cat.setAttribute('aria-label','Categorie');
 const key=select([['','Toate gamele']],filters.key);key.setAttribute('aria-label','Gamă');
 const order=select([['az','Titlu A–Z'],['number','Număr'],['recent','Recent cântate'],['rare','Rar / necântate']],filters.sort);order.setAttribute('aria-label','Sortare');
 const listMode=select([['all','Toate cântările'],['favorite','Favorite'],['learn','De învățat'],['archived','Arhivate']],filters.archived?'archived':filters.favorite?'favorite':filters.learn?'learn':'all');listMode.setAttribute('aria-label','Tip listă');
 const pickers=[filterPicker(cat,'Categorie'),filterPicker(order,'Sortare'),filterPicker(key,'Gamă'),filterPicker(listMode,'Tip listă')];
 const filterPanel=node('div','filters filter-panel',pickers[0].root,pickers[2].root,pickers[3].root);filterPanel.id='library-filter-panel';filterPanel.hidden=!filtersExpanded;
 const filterToggle=btn('Filtre',()=>{filtersExpanded=!filtersExpanded;filterPanel.hidden=!filtersExpanded;filterToggle.setAttribute('aria-expanded',String(filtersExpanded))},'small filter-toggle','settings');filterToggle.setAttribute('aria-expanded',String(filtersExpanded));filterToggle.setAttribute('aria-controls',filterPanel.id);
 const retry=btn('Reîncearcă încărcarea',async()=>{retry.disabled=true;await loadLibraryIndex(true);render()},'small');const count=node('div','count'),rows=surface(),availability=muted(''),clearFilters=btn('Resetează',()=>{flushActivitySearch();lastSearchSignature='';Object.assign(filters,{q:'',searchScope:'all',category:'',key:'',sort:'az',favorite:false,learn:false,archived:false});libraryPage=0;libraryScroll=0;render()},'ghost small');
 const prev=btn('Anterior',()=>{libraryPage--;refresh();list.scrollIntoView({block:'start'})},'small','back'),next=btn('Următor',()=>{libraryPage++;refresh();list.scrollIntoView({block:'start'})},'small','next'),position=muted(''),paging=bar(prev,position,next);paging.classList.add('between');
 function fillFacets(){
  const {categories,keys}=globalThis.RLibrary.facets(state.data,libraryIndex||[],defaultCats);
  const c=[['','Toate categoriile'],...categories.map(v=>[v,v])],k=[['','Toate gamele'],...keys.map(v=>[v,v])];
  cat.replaceChildren(...select(c,filters.category).children);key.replaceChildren(...select(k,filters.key).children);
  if(!c.some(x=>x[0]===filters.category)){const equivalent=categories.find(x=>M.normalize(x)===M.normalize(filters.category));filters.category=equivalent||''}cat.value=filters.category;
  if(!k.some(x=>x[0]===filters.key)){const equivalent=keys.find(x=>M.normalize(x)===M.normalize(filters.key));filters.key=equivalent||''}key.value=filters.key;pickers.forEach(p=>p.update());
 }
 function refresh(){
  const all=currentRows(),pageCount=Math.max(1,Math.ceil(all.length/libraryPageSize));libraryPage=Math.min(Math.max(0,libraryPage),pageCount-1);
  const activeFilters=Number(!!filters.category)+Number(!!filters.key)+Number(!!(filters.archived||filters.favorite||filters.learn));filterToggle.querySelector('span').textContent=activeFilters?'Filtre · '+activeFilters:'Filtre';filterToggle.classList.toggle('has-filters',activeFilters>0);
  const visible=all.slice(libraryPage*libraryPageSize,(libraryPage+1)*libraryPageSize);count.textContent=all.length.toLocaleString('ro-RO')+(all.length===1?' cântare':' cântări')+(filters.q?' · după relevanță':'');clearFilters.hidden=!(filters.q||filters.searchScope!=='all'||filters.category||filters.key||filters.archived||filters.favorite||filters.learn||filters.sort!=='az');position.textContent=(libraryPage+1)+' / '+pageCount;prev.disabled=libraryPage===0;next.disabled=libraryPage>=pageCount-1;paging.hidden=pageCount===1;
  rows.replaceChildren(...visible.map(s=>{const b=btn('',()=>openLibraryRow(s),'row'+(s.localId===selected&&selected?' selected':''));
   b.replaceChildren();add(b,prefs.showNumbers?node('span','num',s.numberLabel):null,node('span','grow',node('span','row-title',s.title+(s.favorite?' ★':'')),node('span','row-sub',[s.categories.slice(0,4).join(' · '),s.author,s.match==='lyrics'?'În versuri':s.match==='similar'?'Titlu asemănător':'',s.learn?'De învățat':'',s.latest?'Cântată '+dateText(s.latest.date):''].filter(Boolean).join(' · '))),s.key?node('span','key',s.key):null,icon('next'));return b}));
  if(!visible.length){rows.append(empty(libraryIndex===null?'Se încarcă biblioteca…':filters.q||filters.category||filters.key||filters.archived||filters.favorite||filters.learn?'Nicio cântare pentru filtrele alese.':'Nu există încă nicio cântare. Apasă Adaugă pentru una nouă.'));if(filters.q&&(filters.searchScope!=='all'||filters.category||filters.key||filters.favorite||filters.learn||filters.archived))rows.append(pad(btn('Caută în toate cântările',()=>{Object.assign(filters,{searchScope:'all',category:'',key:'',favorite:false,learn:false,archived:false});libraryPage=0;render()},'small')))}
  const central=globalThis.RSharedCatalog.status();
  availability.textContent=libraryIndexError?'Colecția nu a putut fi încărcată. Cântările salvate rămân disponibile.':libraryIndex===null?'Se verifică biblioteca comună…':central.state==='awaiting-source'?'Colecția este pregătită; fișierul central nu a fost încă încărcat în GitHub.':central.state==='unavailable'?'Colecția online nu este momentan disponibilă.':central.state==='ready'&&central.offline?(central.packed?'Colecția completă este disponibilă offline.':'Colecție offline · versurile nedescărcate necesită internet.'):'';
  availability.hidden=!availability.textContent;retry.hidden=central.state!=='unavailable'&&!libraryIndexError;
 }
 const filterChanged=()=>{libraryPage=0;libraryScroll=0;refresh();if(!selected)queueActivitySearch()};
 let queryTimer;q.addEventListener('change',flushActivitySearch);q.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();flushActivitySearch()}});q.oninput=()=>{if(!q.value.trim())flushActivitySearch();filters.q=q.value;queueActivitySearch();if(!filters.q.trim()){filters.searchScope='all';for(const x of searchScopes.querySelectorAll('button'))x.setAttribute('aria-pressed',String(x.dataset.scope==='all'))}searchScopes.hidden=!filters.q;clearTimeout(queryTimer);queryTimer=setTimeout(()=>{if(q.isConnected)filterChanged()},70)};cat.onchange=()=>{filters.category=cat.value;filterChanged()};key.onchange=()=>{filters.key=key.value;filterChanged()};order.onchange=()=>{filters.sort=order.value;filterChanged()};listMode.onchange=()=>{Object.assign(filters,{archived:listMode.value==='archived',favorite:listMode.value==='favorite',learn:listMode.value==='learn'});filterChanged()};
 list.append(title,query,searchScopes,node('div','library-filterbar',count,node('span','grow'),filterToggle,pickers[1].root,clearFilters),filterPanel,availability,retry,rows,paging);
 fillFacets();refresh();
 if(worship)list.hidden=true;
 if(selected&&song(selected))songDetail(detail,song(selected));else detail.append(surface(empty('Selectează o cântare pentru a vedea versurile.')));
 split.append(list,detail);main.replaceChildren();if(!selected&&!worship)add(main,tabletWidget());main.append(split);
 if(libraryIndex===null)loadLibraryIndex().then(()=>{if(list.isConnected){fillFacets();refresh();restoreLibraryScroll()}}).catch(report);else restoreLibraryScroll()
}
function worshipEntry(){
 const b=btn('Mod slujbă',()=>worshipMode(true),'primary worship-enter');
 b.replaceChildren(icon('expand'),node('span','worship-entry-copy',node('strong','','Mod slujbă'),node('small','','Versuri pe tot ecranul')),icon('next'));
 b.setAttribute('aria-label','Mod slujbă');b.setAttribute('aria-description','Afișează versurile pe tot ecranul, fără controale de editare.');
 return b
}
function songDetail(root,s){
 const latest=M.last(state.data,s.id),ctx=programContext&&prog(programContext.programId),item=ctx?.items.find(i=>i.id===programContext.itemId);
 const head=node('div','songhead');
 if(!worship)add(head,bar(btn(ctx?'Program':'Înapoi',closeDetail,'ghost small','back')));else add(head,node('div','worship-mode-label',icon('expand'),node('span','','Mod slujbă')));
 add(head,prefs.showNumbers?cap('Cântarea '+globalThis.RLibrary.numberLabel(s)):null,node('h1','',globalThis.RText.songTitle(s)));
 if(!worship)head.append(worshipEntry());
 if(worship){if(item?.key||s.key)add(head,node('span','key',item?.key||s.key));if(s.source?.catalogId&&s.source.lyricsState!=='original')add(head,muted(s.source.lyricsState==='local'?'Versiune locală':'Text neverificat față de sursă'))}else{if(s.key||item?.key||s.categories.length)add(head,bar(s.key||item?.key?node('span','key',item?.key||s.key):null,s.categories.length?muted(s.categories.join(' · ')):null));if(latest)add(head,muted('Ultima interpretare: '+dateText(latest.date)+' · '+latest.location))}
 if(!worship&&s.source?.collection)head.append(muted([s.source.collection,s.source.author,s.source.copyright,s.source.lyricsState==='original'?'Versuri din sursă':s.source.lyricsState==='local'?'Versiune locală':'Textul salvat nu a fost încă verificat'].filter(Boolean).join(' · ')));
 if(!worship)head.append(bar(btn('Editează',()=>editSong(s),'small'),btn(s.favorite?'Elimină favorit':'Favorit',async()=>{await mutate(d=>song(s.id,d).favorite=!s.favorite);render()},'small'),btn(s.archived?'Restaurează':'Arhivează',async()=>{if(!confirm(s.archived?'Restaurezi cântarea?':'Arhivezi cântarea? Istoricul se păstrează.'))return;await mutate(d=>song(s.id,d).archived=!s.archived);render()},'small')));
 if(ctx&&item){const idx=ctx.items.indexOf(item);const previous=btn('Anterioara',()=>changeProgramSong(ctx,idx-1),'small','back'),next=btn('Următoarea',()=>changeProgramSong(ctx,idx+1),'small','next');previous.disabled=idx===0;next.disabled=idx===ctx.items.length-1;head.append(bar(previous,muted((idx+1)+' / '+ctx.items.length),next));}
 const box=surface(head);
 if(!worship){const tabs=node('div','tabbar',...Object.entries({lyrics:'Versuri',audio:'Audio',history:'Istoric'}).map(([v,n])=>btn(n,()=>{if(!canNavigate())return;if(player&&!(player.keep&&v==='lyrics'&&tab==='audio'&&player.asset.songId===s.id))stopAudio();tab=v;render()},tab===v?'active':'')));box.append(tabs)}
 if(tab==='audio'&&!worship)audioView(box,s);else if(tab==='history'&&!worship)songHistory(box,s);else lyricsView(box,s,ctx,item);
 root.append(box)
}
async function changeProgramSong(p,idx){if(!canNavigate()||!p.items[idx])return;disposeFollow();const was=worship;await verifyOriginal(p.items[idx].songId);if(!canNavigate()||!song(p.items[idx].songId))return;stopAudio();selected=p.items[idx].songId;programContext={programId:p.id,itemId:p.items[idx].id};tab='lyrics';worship=was;recordSongVisit(selected);render();window.scrollTo(0,0)}

function stanzaFollower(blocks,lyric,toolbar){
 const F=globalThis.RFollow,V=globalThis.RVoice;
 const matcher=F.createSections(blocks),capability=V.supported();
 let alive=true,engine=capability[prefs.voiceEngine]?prefs.voiceEngine:null,phase='idle',message='',matching='',optionsOpen=false,active=-1,focusCurrent=true,diagOpen=false,diag=null,lastText='',lastLatency=null,matched=false;
 const statusText=node('div','follow-status');statusText.setAttribute('role','status');statusText.setAttribute('aria-live','polite');
 const position=node('strong','follow-position','Alege strofa');
 const previous=btn('↑',()=>manual(Math.max(0,active-1)),'small follow-arrow'),next=btn('↓',()=>manual(Math.min(blocks.length-1,active+1)),'small follow-arrow');
 previous.setAttribute('aria-label','Strofa anterioară');next.setAttribute('aria-label','Strofa următoare');
 const microphone=btn('Microfon',toggleMic,'small follow-mic','mic');
 const engineButton=btn('Motor',()=>{optionsOpen=!optionsOpen;paint()},'ghost small follow-engine');
 const localButton=btn('Local precis',()=>choose('local','base'),'small'),fastButton=btn('Local rapid',()=>choose('local','tiny'),'small'),browserButton=btn('Motor browser',()=>choose('browser'),'small');
 localButton.disabled=fastButton.disabled=!capability.local;browserButton.disabled=!capability.browser;
 const focusButton=btn('Toate strofele',()=>{focusCurrent=!focusCurrent;paint()},'ghost small follow-focus');
 const diagButton=btn('Verificare',()=>{diagOpen=!diagOpen;paint()},'ghost small follow-diagnostic-button');
 const signal=node('meter','follow-meter');signal.min=0;signal.max=1;signal.value=0;signal.setAttribute('aria-label','Nivelul semnalului audio');
 const signalText=node('span','follow-signal-text');
 const diagnosticLine=node('div','follow-diagnostic-line',signal,signalText,diagButton,focusButton);
 const diagnosticText=node('div','follow-diagnostic-text');
 const details=node('div','follow-diagnostic-details',diagnosticText);
 const options=node('div','follow-options',bar(localButton,fastButton,browserButton),muted('Local precis: model multilingv mai mare. Local rapid: model mai mic. Ambele procesează audio pe dispozitiv, fără instalare separată. Motor browser: audio poate fi procesat de furnizor. Nu se salvează înregistrări.'));
 const root=node('div','stanza-follow',node('div','follow-bar',previous,position,next,microphone,engineButton),statusText,diagnosticLine,details,options);
 function listening(){return ['preparing','starting','listening'].includes(phase)}
 function paint(){
  if(!alive)return;const running=listening();
  position.textContent=active<0?'Alege strofa':matcher.sections[active].label+' · '+(active+1)+'/'+blocks.length;
  const focused=phase==='listening'&&matched&&active>=0&&focusCurrent;
  focusButton.hidden=!(phase==='listening'&&matched&&active>=0);focusButton.querySelector('span').textContent=focusCurrent?'Toate strofele':'Doar strofa';
  focusButton.setAttribute('aria-pressed',String(focusCurrent));diagButton.setAttribute('aria-expanded',String(diagOpen));
  previous.disabled=active<=0;next.disabled=active>=blocks.length-1||!blocks.length;
  microphone.querySelector('span').textContent=phase==='preparing'?'Anulează':phase==='starting'||phase==='listening'?'Oprește':phase==='ready'?'Pornește':'Microfon';
  microphone.setAttribute('aria-label',running?'Oprește urmărirea vocală':'Pornește urmărirea vocală');
  microphone.setAttribute('aria-pressed',String(running));microphone.dataset.phase=phase;
  engineButton.disabled=running;engineButton.setAttribute('aria-expanded',String(optionsOpen&&!running));engineButton.setAttribute('aria-label',engine==='local'?'Motor vocal: local':engine==='browser'?'Motor vocal: browser':'Alege motorul vocal');
  localButton.setAttribute('aria-pressed',String(engine==='local'&&prefs.voiceModel==='base'));fastButton.setAttribute('aria-pressed',String(engine==='local'&&prefs.voiceModel==='tiny'));browserButton.setAttribute('aria-pressed',String(engine==='browser'));
  options.hidden=!optionsOpen||running;
  statusText.textContent=[message,phase==='listening'?matching:''].filter(Boolean).join(' · ');
  statusText.hidden=!statusText.textContent;
  diagnosticLine.hidden=!['listening','error'].includes(phase);details.hidden=diagnosticLine.hidden||!diagOpen;
  paintDiagnostics();
  for(const el of lyric.querySelectorAll('[data-follow-section]')){
   const chosen=Number(el.dataset.followSection)===active;el.classList.toggle('current-stanza',chosen);
   el.hidden=focused&&!chosen;
   if(chosen)el.setAttribute('aria-current','true');else el.removeAttribute('aria-current')
  }
 }
 function paintDiagnostics(){
  if(!diag){signal.hidden=true;signalText.textContent='Aștept semnal';diagnosticText.textContent='Nu s-au primit încă date audio sau rezultate.';return}
  signal.hidden=diag.mode!=='local';signal.value=Math.min(1,Math.sqrt(Math.max(0,diag.level||0))*3);
  const stage=diag.stage;signalText.textContent=({
   'waiting-audio':'Aștept semnal','signal':'Semnal audio primit','quiet':'Semnal slab / liniște','decoding':'Analizez sunetul','slow':'Recunoaștere lentă','recognized':'Cuvinte recunoscute','no-words':'Fără cuvinte recunoscute','capture-fallback':'Captare compatibilă','browser-audio':'Microfon deschis','browser-sound':'Sunet detectat','stopped':'Oprit','error':'Problemă de captare sau analiză'}[stage]||'Aștept semnal');
  const data=diag.mode==='local'?`Model: ${diag.model==='base'?'precis':diag.model==='tiny'?'rapid':'local'} · Audio primit: ${((diag.received||0)/16000).toFixed(1)} s · Analize: ${diag.decoded||0} · Cu text: ${diag.nonempty||0}`:`Motor browser · Rezultate: ${diag.decoded||0}`;
  diagnosticText.textContent=data+(lastLatency!==null?' · Ultima analiză: '+(lastLatency/1000).toFixed(1)+' s':'')+'\nUltimele cuvinte: '+(lastText||'—')+'\n'+(matching||'Nicio strofă confirmată încă.');
 }
 function move(index,scroll=true){
  if(!alive||index<0||index>=blocks.length)return;
  const changed=active!==index;active=index;paint();
  if(scroll&&changed){const el=lyric.querySelector('[data-follow-section="'+index+'"]');if(el){
    const scroller=lyric.closest('.worship-scroll');if(scroller){const y=el.getBoundingClientRect().top-scroller.getBoundingClientRect().top+scroller.scrollTop-12;scroller.scrollTo({top:Math.max(0,y),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})}else el.scrollIntoView({block:'start',behavior:'smooth'})
  }}
 }
 function manual(index){if(matcher.select(index)===null)return;matching='Poziție aleasă manual';move(index)}
 const voice=V.create({status(p,msg){if(!alive)return;phase=p;message=msg;if(p!=='listening'){matching='';if(!['starting','preparing'].includes(p)){matched=false;if(p!=='error'){diag=null;lastText='';lastLatency=null}}}paint()},diagnostic(d){if(!alive)return;diag=d;if(typeof d.text==='string'&&d.text)lastText=d.text.slice(-240);if(d.stage==='recognized'||d.stage==='no-words'){if(Number.isFinite(d.latency))lastLatency=d.latency;}paintDiagnostics()},transcript(text,meta){
  if(!alive||document.hidden||phase!=='listening')return;
  const r=matcher.consume(text,meta);
  matching=r.kind==='ambiguous'?'Pasaj comun mai multor strofe':r.kind==='candidate'?'Se confirmă strofa':r.kind==='unmatched'?'Cuvinte recunoscute, fără strofă identificată':r.kind==='held'?'Poziție păstrată':r.kind==='matched'?'Strofă identificată':'';
  if(r.kind==='matched'&&r.index>=0)matched=true;
  if(r.changed)move(r.index);else paint()
 }});
 function choose(value,model='base'){
  if(listening()||!capability[value])return;voice.stop('');engine=value;prefs.voiceEngine=value;if(value==='local')prefs.voiceModel=model;setPrefs();optionsOpen=false;matching='';
  if(value==='local')voice.startLocal(prefs.voiceModel);else voice.startBrowser();paint()
 }
 function toggleMic(){
  if(listening()){voice.stop();return}
  diag=null;lastText='';lastLatency=null;matched=false;matching='';
  if(engine==='local'){voice.startLocal(prefs.voiceModel);return}
  if(engine==='browser'){voice.startBrowser();return}
  optionsOpen=true;message=capability.local||capability.browser?'Alege motorul de recunoaștere. Motorul browserului poate procesa audio prin serviciul furnizorului.':'Microfonul nu este disponibil aici. Folosește săgețile sau atinge o strofă.';paint()
 }
 function click(e){
  if(!alive||e.target.closest('button,input,a')||window.getSelection()?.toString())return;
  const el=e.target.closest('[data-follow-section]');if(el&&lyric.contains(el))manual(Number(el.dataset.followSection))
 }
 function key(e){if(e.target.matches('input,textarea,select,button')||!['ArrowDown','ArrowUp'].includes(e.key))return;e.preventDefault();manual(Math.min(blocks.length-1,Math.max(0,active+(e.key==='ArrowDown'?1:-1))))}
 const hold=()=>matcher.hold();
 lyric.addEventListener('click',click);lyric.addEventListener('keydown',key);
 lyric.addEventListener('touchmove',hold,{passive:true});lyric.addEventListener('wheel',hold,{passive:true});
 paint();
 return {root,paint,stop(){if(alive&&listening())voice.stop('Microfon oprit când aplicația nu este vizibilă.')},close(){if(!alive)return;alive=false;voice.close();lyric.removeEventListener('click',click);lyric.removeEventListener('keydown',key);lyric.removeEventListener('touchmove',hold);lyric.removeEventListener('wheel',hold)}}
}

function lyricsView(box,s,p,i){
 const fontKey=worship?'worshipFont':'font',maxFont=worship?64:42;const range=input('range',prefs[fontKey]);range.min=14;range.max=maxFont;range.step=1;range.setAttribute('aria-label','Dimensiunea versurilor');
 const fontLabel=muted(prefs[fontKey]+' px'),blocks=M.lyricBlocks(s.lyrics);let lyric=node('div','lyrics'),follower=null;
 const minus=btn('A−',()=>{prefs[fontKey]=Math.max(14,prefs[fontKey]-2);adjust()},'small font-step'),plus=btn('A+',()=>{prefs[fontKey]=Math.min(maxFont,prefs[fontKey]+2);adjust()},'small font-step');
 const fontGroup=node('div','font-group',minus,worship?fontLabel:range,plus,worship?null:fontLabel);
 const exit=worship?btn('Ieși din mod slujbă',()=>worshipMode(false),'ghost worship-exit','back'):null;if(exit){exit.setAttribute('aria-label','Ieși din mod slujbă');exit.querySelector('span').textContent='Detalii';exit.title='Revino la detaliile cântării'}
 const controls=node('div','lyrics-tools'+(worship?' worship-toolbar':''),exit,fontGroup,check('Acorduri',prefs.chords,v=>{prefs.chords=v;setPrefs();draw()}),awakeButton());range.oninput=()=>{prefs[fontKey]=Number(range.value);adjust()};for(const b of controls.querySelectorAll('button')){b.style.touchAction='manipulation';b.addEventListener('dblclick',e=>e.preventDefault())}
 function adjust(){range.value=prefs[fontKey];fontLabel.textContent=prefs[fontKey]+' px';setPrefs();lyric.style.fontSize=prefs[fontKey]+'px'}
 function lineNode(text){
  const line=node('div','lyricline');for(const part of text.split(/(\{[^}]+\}|\/[ \t]*:|:[ \t]*\/+)/g)){
   if(/^\{[^}]+\}$/.test(part)){if(prefs.chords)line.append(node('span','chord',part.slice(1,-1)))}
   else if(/^(?:\/[ \t]*:|:[ \t]*\/+)$/.test(part))line.append(node('span','repeat-literal',part))
   else line.append(document.createTextNode(part))
  }return line
 }
 function draw(){lyric.replaceChildren();let verse=0;for(const [idx,b] of blocks.entries()){if(b.type==='verse')verse++;const block=node('section','lyricblock'+(b.type==='chorus'?' chorus':''),node('div','label',b.label||(b.type==='chorus'?'Refren':'Strofa '+verse)));if(worship){block.dataset.followSection=String(idx);block.tabIndex=0;block.setAttribute('aria-label',b.label||(b.type==='chorus'?'Refren':'Strofa '+verse));block.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();block.click()}})}for(const line of b.lines)block.append(line.trim()?lineNode(line):node('div','lyricgap'));lyric.append(block)}adjust();follower?.paint()}

 draw();if(worship){if(blocks.length&&globalThis.RFollow&&globalThis.RVoice){follower=stanzaFollower(blocks,lyric,controls);followView=follower;controls.append(follower.root)}box.classList.add('worship-sheet');const scroll=node('div','worship-scroll');scroll.setAttribute('aria-label','Versuri');scroll.tabIndex=0;scroll.append(...box.childNodes,lyric);box.append(controls,scroll)}else box.append(controls,lyric);
 if(!worship){if(s.notes)box.append(node('p','note','Notițe: '+s.notes));const marked=p&&i?markFor(p,i):null;const mark=btn(marked?'Interpretată':'Marchează ca interpretată',()=>marked?editPerformance(marked):markSong(s,p,i),'primary','check');if(p?.status==='cancelled')mark.disabled=true;box.append(pad(mark))}
}
function editSong(s){
 const d=state.data,categoryHelp=[...new Set([...defaultCats,...d.songs.flatMap(x=>x.categories)])].slice(0,20).join(', ');
 const favorite=input('checkbox','','favorite'),learn=input('checkbox','','learn');favorite.checked=!!s?.favorite;learn.checked=!!s?.learn;
 let restoredLyrics=null;
 const titleField=textField('title','Titlu',globalThis.RText.songTitle(s),true),lyricsField=area('lyrics','Versuri',s?.lyrics||'',true,200000,'Versurile se păstrează exact cum le introduci. Marcajele de strofe, refren și repetare nu se corectează automat.');
 const restore=s?.source?.catalogId?btn('Restabilește versurile originale din ZIP',async()=>{
  const r=await originalRecord(s);if(!dialog.open||!lyricsField.isConnected)return;if(!r){toast('Originalul nu este disponibil momentan. Textul local nu a fost modificat.');return}
  if(lyricsField.querySelector('textarea').value!==r.lyrics&&!confirm('Înlocuiești textul din formular cu originalul? Modificarea se aplică doar după Salvare.'))return;
  restoredLyrics=r.lyrics;lyricsField.querySelector('textarea').value=r.lyrics;toast('Originalul a fost încărcat în formular.')
 },'small'):null;
 const fields=[titleField,textField('key','Gamă',s?.key||'',false,100),label('Categorii (separate prin virgulă)',input('text',s?.categories.join(', ')||'','categories'),categoryHelp),lyricsField,restore,area('notes','Notițe personale',s?.notes||'',false,20000),node('label','check',favorite,'Favorită'),node('label','check',learn,'De învățat')].filter(Boolean);
 showDialog(s?'Editează cântarea':'Cântare nouă',fields,async f=>{const values={title:val(f,'title'),key:val(f,'key'),categories:val(f,'categories'),lyrics:lyricsField.querySelector('textarea').value,notes:val(f,'notes'),favorite:f.has('favorite'),learn:f.has('learn')};if(!values.title||!values.lyrics.trim())throw Error('Completează titlul și versurile.');
  const similar=state.data.songs.find(a=>a.id!==s?.id&&M.normalize(a.title)===M.normalize(values.title));const catalogMatch=!s||M.normalize(s.title)!==M.normalize(values.title)?(libraryIndex||[]).find(a=>a.id!==s?.source?.catalogId&&M.normalize(a.title)===M.normalize(values.title)):null;if((similar||catalogMatch)&&!confirm('Există deja „'+(similar||catalogMatch).title+'”. Salvezi totuși o variantă distinctă?'))return false;
  let id=s?.id;await mutate(d=>{if(s){const target=song(s.id,d);if(target.source?.catalogId){if(restoredLyrics!==null&&values.lyrics===restoredLyrics){target.source.lyricsState='original';target.source.textRevision=4}else if(values.lyrics!==target.lyrics){target.source.lyricsState='local';target.source.textRevision=4}}Object.assign(target,{...values,categories:M.cats(values.categories),updatedAt:M.iso()})}else{const created=M.newSong(d,values);created.lyrics=values.lyrics;id=created.id}});selected=id;page='songs';tab='lyrics';toast('Cântarea a fost salvată.')
 })
}
function markSong(s,p,i){showDialog('Marchează ca interpretată',[muted(globalThis.RText.songTitle(s)),dateField('date','Data interpretării',p?.date||M.date()),churchLocationField(p?.location||''),textField('key','Gama interpretată',i?.key||s.key,false,100),area('notes','Observații','',false,20000)],async f=>{await mutate(d=>M.mark(d,s.id,{date:val(f,'date'),location:val(f,'location'),key:val(f,'key'),notes:val(f,'notes'),programId:p?.id,itemId:i?.id}));toast('Interpretare înregistrată.')})}
function editPerformance(h){showDialog('Editează interpretarea',[dateField('date','Data',h.date),churchLocationField(h.location),textField('key','Gamă',h.key,false,100),area('notes','Observații',h.notes,false,20000)],async f=>{await mutate(d=>Object.assign(d.performances.find(x=>x.id===h.id),{date:val(f,'date'),location:val(f,'location'),key:val(f,'key'),notes:val(f,'notes')}))})}
function removePerformance(h){if(!confirm('Elimini această interpretare din istoric?'))return;return mutate(d=>{d.performances=d.performances.filter(x=>x.id!==h.id)}).then(render)}
function performanceRow(h,withSong=true){const s=song(h.songId);return node('div','history-row',node('div','grow',withSong&&s?btn(globalThis.RText.songTitle(s),()=>openSong(s.id),'text-link'):node('strong','',withSong?'Cântare':dateText(h.date)),muted((withSong?dateText(h.date)+' · ':'')+h.location+(h.key?' · '+h.key:'')+(h.programId?' · Program':'')),h.notes?node('p','muted',h.notes):null),btn('Editează',()=>editPerformance(h),'small'),btn('Șterge',()=>removePerformance(h),'danger small'))}
function songHistory(box,s){const rows=state.data.performances.filter(h=>h.songId===s.id).sort((a,b)=>b.date.localeCompare(a.date)||String(b.createdAt).localeCompare(String(a.createdAt)));box.append(pad(bar(node('strong','',rows.length+' interpretări'),node('span','grow'),btn('Adaugă',()=>markSong(s),'primary small'))));if(!rows.length)box.append(empty('Nu există încă interpretări.'));else box.append(...rows.map(h=>performanceRow(h,false)))}
function programs(){
 const d=state.data;const top=node('div','section-title',node('h1','','Programe'),btn('Program nou',()=>editProgram(null),'primary small','plus'));const list=node('div','stack');
 for(const p of d.programs.slice().sort((a,b)=>b.date.localeCompare(a.date)||a.title.localeCompare(b.title,'ro'))){
  const count=p.items.filter(i=>markFor(p,i)).length,head=node('div','program-head stack compact',bar(node('div','grow',node('h2','',p.title),muted(dateText(p.date)+' · '+p.location)),node('span','key',statuses[p.status])),muted(count+' / '+p.items.length+' cântări marcate ca interpretate'),p.notes?node('p','muted',p.notes):null);
  const open=btn('Deschide programul',()=>{const i=p.items[0];if(i)openSong(i.songId,{programId:p.id,itemId:i.id})},'primary small');open.disabled=!p.items.length;head.append(bar(open,btn('Editează',()=>editProgram(p),'small'),btn('Adaugă cântare',()=>addProgramItem(p),'small','plus')));
  const box=surface(head);
  for(const [idx,i] of p.items.entries()){
   const s=song(i.songId),h=markFor(p,i);if(!s)continue;const row=node('div','program-item',node('span','num',idx+1),node('div','grow',node('strong','',globalThis.RText.songTitle(s)),muted([i.key||s.key,s.archived?'Arhivată':''].filter(Boolean).join(' · ')),h?node('div','done','Interpretată · '+dateText(h.date)):null));
   const up=btn('↑',()=>moveItem(p.id,i.id,-1),'small'),down=btn('↓',()=>moveItem(p.id,i.id,1),'small');up.setAttribute('aria-label','Mută mai sus '+s.title);down.setAttribute('aria-label','Mută mai jos '+s.title);up.disabled=idx===0;down.disabled=idx===p.items.length-1;
   row.append(bar(btn('Versuri',()=>openSong(s.id,{programId:p.id,itemId:i.id}),'small'),up,down,btn('Gamă',()=>editItem(p,i),'small'),btn(h?'Marcată ✓':'Marchează',()=>h?editPerformance(h):markSong(s,p,i),'small'),btn('Elimină',async()=>{if(!confirm('Elimini cântarea din program? Istoricul existent rămâne.'))return;await mutate(d=>{const q=prog(p.id,d);q.items=q.items.filter(x=>x.id!==i.id)});render()},'danger small')));if(p.status==='cancelled')row.querySelectorAll('button')[4].disabled=!h;box.append(row)
  }
  if(!p.items.length)box.append(empty('Adaugă cântări din repertoriu.'));
  list.append(box)
 }
 if(!d.programs.length)list.append(surface(empty('Nu ai încă programe. Creează unul pentru următoarea slujbă.')));
 main.replaceChildren(stack(top,list))
}
async function moveItem(id,itemId,delta){await mutate(d=>{const p=prog(id,d),i=p.items.findIndex(x=>x.id===itemId),j=i+delta;if(i<0||j<0||j>=p.items.length)return;[p.items[i],p.items[j]]=[p.items[j],p.items[i]]});render()}

function churchLocationField(value=''){
 const R=globalThis.RChurches,loc=input('text',value,'location','Scrie sau caută biserica');loc.required=true;loc.maxLength=400;loc.autocomplete='off';
 const county=select([['','Toate județele'],...R.counties],'');county.setAttribute('aria-label','Județul bisericii');
 const locality=select([['','Toate localitățile']],'');locality.setAttribute('aria-label','Localitatea bisericii');locality.disabled=true;
 const rows=node('div','church-results'),info=muted(''),panel=node('div','church-panel',node('div','church-filters',county,locality),info,rows);panel.hidden=true;panel.id='church-picker-results';
 const toggle=btn('Alege biserica',()=>{panel.hidden=!panel.hidden;toggle.setAttribute('aria-expanded',String(!panel.hidden));if(!panel.hidden){draw();load()}},'small','search');toggle.setAttribute('aria-controls',panel.id);toggle.setAttribute('aria-expanded','false');
 const recent=[...state.data.programs,...state.data.performances].sort((a,b)=>String(b.date).localeCompare(String(a.date))).map(p=>p.location).filter(Boolean);
 const used=[...new Set(recent)].slice(0,12);let pack=null,loading=false,attempted=false,limit=30,remoteChecked=false,query='';
 function choose(v){loc.value=v;query='';panel.hidden=true;toggle.setAttribute('aria-expanded','false');loc.dispatchEvent(new Event('change',{bubbles:true}));toggle.focus()}
 function draw(){
  rows.replaceChildren();
  const q=query.trim(),normalized=R.norm(q),countyValue=county.value,localityValue=locality.value;
  if(!countyValue&&!localityValue){const matches=used.filter(v=>!normalized||normalized.split(' ').every(w=>R.norm(v).includes(w))).slice(0,5);
   if(matches.length){rows.append(node('div','church-group-label','Locații folosite recent'));for(const v of matches)rows.append(btn(v,()=>choose(v),'church-choice recent'))}}
  if(!pack){info.textContent=loading?'Se încarcă directorul…':'Directorul nu este disponibil momentan. Poți introduce locația manual.';return}
  const result=R.search(pack,q,countyValue,limit,localityValue);info.textContent=result.count.toLocaleString('ro-RO')+' rezultate din '+pack.records.length.toLocaleString('ro-RO')+' înregistrări · director incomplet'+(!remoteChecked?' · se verifică sursele naționale…':'');
  if(result.rows.length)rows.append(node('div','church-group-label','Biserici și filiale'));
  for(const r of result.rows){const b=btn('',()=>choose(R.label(r)),'church-choice');b.replaceChildren(node('span','grow',node('strong','',r.name),muted([r.locality,r.county].filter(Boolean).join(' · '))),icon('next'));b.title=pack.sources[r.source]?.label||'Sursă publică';if(r.source==='mf')b.querySelector('.grow').append(muted('Registru fiscal · afiliere neconfirmată'));else if(!pack.sources[r.source]?.official)b.querySelector('.grow').append(muted('Director public · afiliere neconfirmată'));rows.append(b)}
  if(!result.count)rows.append(empty('Nu am găsit biserica. Poți folosi denumirea introdusă.'));
  if(result.count>limit)rows.append(btn('Mai multe rezultate',()=>{limit+=30;draw()},'small'));
  if(q)rows.append(btn('Folosește locația introdusă',()=>choose(q),'small ghost'));
 }
 function refreshLocalities(){const old=locality.value,choices=R.localities(pack,county.value);locality.replaceChildren(...select([['','Toate localitățile'],...choices],old).children);locality.value=choices.includes(old)?old:'';locality.disabled=!choices.length}
 async function load(){
  if(loading||attempted)return;attempted=true;loading=true;draw();
  try{pack=R.merge(await R.loadSeed());refreshLocalities();draw()}catch{}finally{loading=false;draw()}
  try{const extra=await R.loadRemote();if(extra){pack=R.merge(pack,extra);refreshLocalities()}}catch{}finally{remoteChecked=true;if(panel.isConnected)draw()}
 }
 loc.addEventListener('input',()=>{query=loc.value;panel.hidden=false;toggle.setAttribute('aria-expanded','true');limit=30;draw();load()});
 county.onchange=()=>{limit=30;locality.value='';refreshLocalities();draw()};locality.onchange=()=>{limit=30;draw()};
 return node('div','stack compact church-field',label('Biserica / locația',loc),toggle,panel)
}

function editProgram(p){showDialog(p?'Editează programul':'Program nou',[textField('title','Denumire',p?.title||'',true),dateField('date','Data',p?.date||M.date()),churchLocationField(p?.location||''),label('Stare',select(Object.entries(statuses),p?.status||'planned','status')),area('notes','Observații',p?.notes||'',false,20000),muted('Finalizarea programului nu marchează automat cântările. Confirmă individual ce ai cântat.')],async f=>{const v={title:val(f,'title'),date:val(f,'date'),location:val(f,'location'),status:val(f,'status'),notes:val(f,'notes')};await mutate(d=>{if(p)Object.assign(prog(p.id,d),v);else d.programs.push({id:M.id(),...v,items:[]})})})}
function addProgramItem(p){
 const search=input('search','','','Filtrează cântările'),choice=select([['','Alege cântarea']],'','song'),count=muted('');choice.required=true;
 function update(){const all=currentRows({q:search.value,sort:'az'}),old=choice.value,visible=all.slice(0,100);if(old&&!visible.some(s=>s.ref===old)){const match=all.find(s=>s.ref===old);if(match)visible.unshift(match)}choice.replaceChildren(...select([['','Alege cântarea'],...visible.map(s=>[s.ref,(prefs.showNumbers?s.numberLabel+' · ':'')+s.title])],old).children);choice.value=visible.some(s=>s.ref===old)?old:'';count.textContent=all.length>100?'Primele 100 din '+all.length.toLocaleString('ro-RO')+' cântări. Caută pentru a restrânge.':all.length+' cântări disponibile.'}
 search.oninput=update;update();
 showDialog('Adaugă cântare la program',[label('Caută',search),label('Cântare',choice),count,textField('key','Gamă pentru acest program','',false,100),muted('Lasă gama necompletată pentru a folosi gama din repertoriu.')],async f=>{const ref=val(f,'song');if(!ref)throw Error('Selectează o cântare.');const r=await recordForRef(ref);await mutate(d=>{const songId=r?globalThis.RLibrary.materialize(d,r,globalThis.RCatalog.source):ref;prog(p.id,d).items.push({id:M.id(),songId,key:val(f,'key')})})});
 if(libraryIndex===null)loadLibraryIndex().then(()=>{if(choice.isConnected&&dialog.open)update()}).catch(report)
}
function editItem(p,i){showDialog('Gamă pentru program',[muted(song(i.songId)?.title),textField('key','Gamă',i.key,false,100),muted('Gol = gama obișnuită a cântării.')],async f=>{await mutate(d=>{prog(p.id,d).items.find(x=>x.id===i.id).key=val(f,'key')})})}
function performanceHistory(){
 const data=state.data,locations=[...new Set(data.performances.map(h=>h.location))].sort((a,b)=>a.localeCompare(b,'ro')),cats=[...new Set(data.songs.flatMap(s=>s.categories))].sort();
 const q=input('search',historyFilter.q,'','Caută cântare sau biserică'),loc=select([['','Toate locațiile'],...locations],historyFilter.location),cat=select([['','Toate categoriile'],...cats],historyFilter.category),from=input('date',historyFilter.from),to=input('date',historyFilter.to),rows=node('div','stack compact'),count=muted('');
 function refresh(){const f=historyFilter,all=data.performances.filter(h=>{const s=song(h.songId);return (!f.q||M.normalize(globalThis.RText.songTitle(s)+' '+h.location).includes(M.normalize(f.q)))&&(!f.location||h.location===f.location)&&(!f.category||s?.categories.includes(f.category))&&(!f.from||h.date>=f.from)&&(!f.to||h.date<=f.to)}).sort((a,b)=>b.date.localeCompare(a.date)||String(b.createdAt).localeCompare(String(a.createdAt)));count.textContent=all.length+' interpretări · '+new Set(all.map(h=>h.songId)).size+' cântări';rows.replaceChildren();let groups=new Map();for(const h of all){const k=h.date+'\n'+h.location;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(h)}for(const [k,hs] of groups){const [date,location]=k.split('\n');rows.append(surface(node('div','date-label',dateText(date)+' · '+location),...hs.map(h=>performanceRow(h))))}if(!all.length)rows.append(surface(empty('Nu există interpretări pentru filtrele alese.')))}
 for(const [el,k] of [[q,'q'],[loc,'location'],[cat,'category'],[from,'from'],[to,'to']])el.addEventListener(el===q?'input':'change',()=>{historyFilter[k]=el.value;refresh()});
 refresh();return stack(node('h2','','Interpretate recent'),q,node('div','filters history-filters',label('Locație',loc),label('Categorie',cat),label('De la',from),label('Până la',to)),count,rows)
}

function queueActivitySearch(){
 clearTimeout(activitySearchTimer);activitySearchTimer=null;
 if(!initialized||!scope||page!=='songs')return;if(filters.q.trim().length<2){lastSearchSignature='';return}
 activitySearchTimer=setTimeout(()=>flushActivitySearch(),750)
}
function flushActivitySearch(){
 clearTimeout(activitySearchTimer);activitySearchTimer=null;
 if(!initialized||!scope||page!=='songs'||filters.q.trim().length<2)return;
 const signature=scope+'|'+globalThis.RActivity.searchKey(globalThis.RActivity.filterView(filters));
 if(signature===lastSearchSignature)return;
 globalThis.RActivity.search(scope,filters);lastSearchSignature=signature
}
function recordSongVisit(id,query=''){
 const s=song(id);if(!scope||!s)return;
 globalThis.RActivity.visit(scope,{id:s.id,title:globalThis.RText.songTitle(s)},query)
}
function resumeSearch(f){
 if(!canNavigate())return;catalogUI.reset();stopAudio();worship=false;programContext=null;selected=null;tab='lyrics';page='songs';
 Object.assign(filters,globalThis.RActivity.filterView(f));libraryPage=0;libraryScroll=0;returnScroll=false;lastSearchSignature='';flushActivitySearch();render();updateWake();window.scrollTo(0,0)
}
function activityTime(at){
 return new Intl.DateTimeFormat('ro-RO',{dateStyle:'medium',timeStyle:'short'}).format(new Date(at))
}
function activityPanel(kind){
 const entries=globalThis.RActivity.read(scope)[kind],rows=surface(),count=muted(entries.length+(kind==='search'?' căutări distincte':' cântări accesate'));
 const heading=bar(count,node('span','grow'),btn('Șterge istoricul',()=>{if(!confirm(kind==='search'?'Ștergi istoricul căutărilor?':'Ștergi istoricul accesărilor?'))return;globalThis.RActivity.clear(scope,kind);lastSearchSignature='';activityPage=0;render()},'ghost small'));
 const n=Math.max(1,Math.ceil(entries.length/30));activityPage=Math.min(Math.max(0,activityPage),n-1);
 for(const entry of entries.slice(activityPage*30,(activityPage+1)*30)){
  const isSearch=kind==='search',s=isSearch?null:song(entry.id);
  const title=isSearch?entry.filters.q:s?globalThis.RText.songTitle(s):entry.title;
  const summary=[activityTime(entry.at),entry.count>1?entry.count+(isSearch?' căutări':' accesări'):'',isSearch?({title:'Titlu',lyrics:'Versuri',author:'Autor'}[entry.filters.searchScope]||''):entry.query?'Căutare: '+entry.query:''].filter(Boolean).join(' · ');
  const b=btn('',()=>isSearch?resumeSearch(entry.filters):openSong(entry.id),'row activity-row');
  b.replaceChildren(icon(isSearch?'search':'songs'),node('span','grow',node('span','row-title',title),node('span','row-sub',summary)),icon('next'));b.disabled=!isSearch&&!s;rows.append(b)
 }
 if(!entries.length)rows.append(empty(kind==='search'?'Căutările noi vor apărea aici.':'Cântările pe care le deschizi vor apărea aici.'));
 const pager=n>1?bar(btn('Anterior',()=>{activityPage--;render()},'small'),muted((activityPage+1)+' / '+n),btn('Următor',()=>{activityPage++;render()},'small')):null;
 if(pager){pager.querySelector('button').disabled=activityPage===0;pager.querySelectorAll('button')[1].disabled=activityPage>=n-1}
 return stack(heading,rows,pager,muted('Salvat doar pe acest dispozitiv. Nu marchează cântările ca interpretate.'))
}
function history(){
 const group=node('div','history-tabs theme-options');group.setAttribute('role','group');group.setAttribute('aria-label','Tip istoric');
 for(const [id,label] of [['performances','Interpretări'],['visit','Accesate'],['search','Căutări']]){
  const b=btn(label,()=>{historyTab=id;activityPage=0;render()},'theme-choice');
  b.setAttribute('aria-pressed',String(historyTab===id));group.append(b)
 }
 main.replaceChildren(stack(node('h1','','Istoric'),group,historyTab==='performances'?performanceHistory():activityPanel(historyTab)))
}

const mimes={mp3:'audio/mpeg',m4a:'audio/mp4',mp4:'audio/mp4',aac:'audio/aac',wav:'audio/wav',ogg:'audio/ogg',oga:'audio/ogg',webm:'audio/webm',flac:'audio/flac',aif:'audio/aiff',aiff:'audio/aiff','3gp':'audio/3gpp'};
function mimeFor(blob){let mime=String(blob.type||'').split(';')[0].toLowerCase();if(!/^(audio\/|video\/(mp4|webm)$|application\/ogg$)/.test(mime))mime=mimes[String(blob.name||'').split('.').pop().toLowerCase()]||'';if(!mime)throw Error('Format audio nerecunoscut. Încearcă MP3, M4A, WAV, OGG sau WebM.');return mime}
async function attach(s,kind,title,key,blob){if(blob.size<1||blob.size>maxAudio)throw Error('Fișierul trebuie să aibă între 1 octet și 25 MB.');const mime=mimeFor(blob),a={id:M.id(),songId:s.id,kind,title:title.trim(),key:key.trim(),mime,size:blob.size,archived:false,createdAt:M.iso()};await mutate(d=>d.audio.push(a),[{id:a.id,blob:new Blob([blob],{type:mime})}]);toast('Materialul audio a fost salvat.')}
function importAudio(s){const f=input('file','','file');f.accept='audio/*,.mp3,.m4a,.wav,.ogg,.webm,.flac,.aac';f.required=true;const title=input('text','','title');title.maxLength=400;f.onchange=()=>{if(f.files[0]&&!title.value)title.value=f.files[0].name.replace(/\.[^.]+$/,'')};showDialog('Atașează material audio',[label('Tip',select(Object.entries(typeSingle),'recording','kind')),label('Fișier',f,'Maximum 25 MB per fișier.'),label('Denumire',title),textField('key','Gamă',s.key,false,100)],async data=>{const file=f.files[0];if(!file)throw Error('Selectează un fișier.');await attach(s,val(data,'kind'),val(data,'title')||file.name,val(data,'key'),file)})}
function editAsset(a){showDialog('Editează materialul audio',[textField('title','Denumire',a.title,true),label('Tip',select(Object.entries(typeSingle),a.kind,'kind')),textField('key','Gamă',a.key,false,100)],async f=>{await mutate(d=>Object.assign(d.audio.find(x=>x.id===a.id),{title:val(f,'title'),kind:val(f,'kind'),key:val(f,'key')}))})}
async function getBlob(a){let b=await S.getAudio(scope,a.id);if(b){if(b.size!==a.size)throw Error('Fișier audio local incomplet.');return b}if(!C.configured||!navigator.onLine)throw Error('Materialul audio nu este descărcat pe acest dispozitiv.');b=await C.download(libraryId,a);await S.putAudio(scope,a.id,b);return b}
async function openAudio(a){if(worship||recording||busy||dialog.open||tab!=='audio'||selected!==a.songId)return;stopAudio();const currentScope=scope,blob=await getBlob(a);if(scope!==currentScope||worship||recording||busy||dialog.open||tab!=='audio'||selected!==a.songId)return;const keep=input('checkbox','','keep');keep.checked=false;
 showDialog('Confirmă pornirea audio',[node('div','audio-warning',typeSingle[a.kind],node('p','',a.title),muted('Sunetul va fi redat prin ieșirea audio activă. Nu pornește automat următorul fișier.')),node('label','check',keep,'Continuă când revin la versurile acestei cântări')],async f=>{
  if(worship||tab!=='audio'||selected!==a.songId)throw Error('Deschide secțiunea audio pentru a porni redarea.');
  stopAudio();const url=URL.createObjectURL(blob),el=new Audio(url);el.preload='auto';el.loop=false;const current={el,url,asset:a,keep:f.has('keep')};player=current;
  el.onended=()=>{if(player===current)stopAudio()};el.onpause=()=>{if(player===current)audioIndicator()};el.onplay=()=>{if(player===current)audioIndicator()};el.onerror=()=>{if(player===current){stopAudio();say('Formatul audio nu poate fi redat pe acest dispozitiv.',true)}};
  try{await el.play();if(player===current)audioIndicator()}catch(e){if(player===current)stopAudio();throw Error('Redarea nu a pornit: '+e.message)}
 },{saveLabel:'Pornește audio'})
}
async function startRecording(s){
 if(recording||busy||worship)return;if(!navigator.mediaDevices?.getUserMedia||!globalThis.MediaRecorder)throw Error('Înregistrarea necesită HTTPS și un browser compatibil.');stopAudio();
 const r={song:s,stream:null,rec:null,chunks:[],bytes:0,discard:false,started:Date.now(),timer:null,limit:false};recording=r;render();
 try{r.stream=await navigator.mediaDevices.getUserMedia({audio:true});if(recording!==r||r.discard){r.stream.getTracks().forEach(t=>t.stop());return}
 const supported=['audio/mp4','audio/webm;codecs=opus','audio/webm','audio/ogg;codecs=opus'].find(x=>MediaRecorder.isTypeSupported?.(x));r.rec=supported?new MediaRecorder(r.stream,{mimeType:supported}):new MediaRecorder(r.stream);
 r.rec.ondataavailable=e=>{if(!e.data.size)return;r.bytes+=e.data.size;if(r.bytes<=maxAudio)r.chunks.push(e.data);else{r.limit=true;if(r.rec.state==='recording')r.rec.stop()}};
 r.rec.onerror=()=>{r.discard=true;if(r.rec.state!=='inactive')r.rec.stop();else finishRecording(r).catch(report)};
 r.rec.onstop=()=>finishRecording(r).catch(report);r.rec.start(1000);r.timer=setTimeout(()=>{if(r.rec?.state==='recording')r.rec.stop()},10*60*1000);render();
 }catch(e){r.stream?.getTracks().forEach(t=>t.stop());if(recording===r)recording=null;render();throw Error('Microfon indisponibil: '+e.message)}
}
async function finishRecording(r){
 if(r.finished)return;r.finished=true;clearTimeout(r.timer);r.stream?.getTracks().forEach(t=>t.stop());if(recording===r)recording=null;
 if(r.discard){render();toast('Înregistrare anulată.');return}if(r.limit){render();throw Error('Înregistrarea a depășit limita de 25 MB. Înregistrează un fragment mai scurt.')}
 try{const b=new Blob(r.chunks,{type:r.rec?.mimeType||r.chunks[0]?.type||'audio/mp4'});await attach(r.song,'recording','Înregistrare '+new Date(r.started).toLocaleString('ro-RO'),r.song.key,b)}finally{render()}
}
function stopRecording(discard=false){const r=recording;if(!r)return;r.discard=discard;if(r.rec?.state==='recording')r.rec.stop();else if(!r.rec){recording=null;render()}}
function audioView(box,s){
 const content=pad(node('div','audio-warning',node('strong','','Materiale audio separate'),node('p','','Redarea pornește numai după alegerea fișierului și confirmare. Modul slujbă nu are controale audio.')));
 if(recording){content.append(node('div','asset',node('strong','',recording.rec?'Microfon activ · înregistrare în curs':'Se solicită acces la microfon…'),muted('Maximum 10 minute / 25 MB.'),bar(btn('Oprește și salvează',()=>stopRecording(false),'primary'),btn('Anulează înregistrarea',()=>{if(confirm('Renunți la înregistrare?'))stopRecording(true)},'danger'))))}
 else content.append(bar(btn('Înregistrează',()=>startRecording(s),'primary','mic'),btn('Importă fișier',()=>importAudio(s),'small')));
 const assets=state.data.audio.filter(a=>a.songId===s.id);
 for(const [kind,title] of Object.entries(types)){
  const group=node('div','asset-group',cap(title));const list=assets.filter(a=>a.kind===kind&&!a.archived);if(!list.length)group.append(muted('Niciun fișier.'));
  for(const a of list){
   const play=btn('Deschide audio',()=>openAudio(a),'small'),download=btn('Păstrează offline',async()=>{await getBlob(a);toast('Fișier disponibil offline.');download.textContent='Disponibil offline'},'small');play.disabled=!!recording;download.disabled=!!recording;
   group.append(node('div','asset',node('strong','',a.title),muted([a.key,sizeText(a.size)].filter(Boolean).join(' · ')),bar(play,download,btn('Editează',()=>editAsset(a),'small'),btn('Arhivează',async()=>{if(!confirm('Arhivezi fișierul? Poate fi restaurat.'))return;stopAudio();await mutate(d=>d.audio.find(x=>x.id===a.id).archived=true);render()},'danger small'))))
  }content.append(group)
 }
 const archived=assets.filter(a=>a.archived);if(archived.length)content.append(cap('Audio arhivat'),...archived.map(a=>bar(node('span','grow',a.title),btn('Restaurează',async()=>{await mutate(d=>d.audio.find(x=>x.id===a.id).archived=false);render()},'small'))));
 if(recording){for(const b of content.querySelectorAll('button'))if(!['Oprește și salvează','Anulează înregistrarea'].includes(b.textContent))b.disabled=true}
 box.append(content)
}
function downloadFile(filename,blob){const url=URL.createObjectURL(blob),a=node('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)}
function blobToBase64(blob){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=()=>reject(reader.error);reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.readAsDataURL(blob)})}
function base64ToBlob(s,mime){if(typeof s!=='string'||s.length>Math.ceil(maxAudio/3)*4+4)throw Error('Backup audio invalid.');const a=atob(s),b=new Uint8Array(a.length);for(let i=0;i<a.length;i++)b[i]=a.charCodeAt(i);return new Blob([b],{type:mime})}
async function backup(full){
 if(busy||recording)return;busy=true;status();try{const data=M.clone(state.data),files={},missing=[];if(full){let total=0;for(const a of data.audio){total+=a.size;if(total>maxBackup)throw Error('Backup-ul audio depășește 100 MB. Exportă metadatele și păstrează audio din cloud separat.');try{const b=await getBlob(a);files[a.id]=await blobToBase64(b)}catch(e){missing.push(a.title)}}if(missing.length&&!confirm('Nu se pot include: '+missing.join(', ')+'. Exporți un backup parțial?'))return}const out={format:'repertoriu-backup-2',createdAt:M.iso(),document:data,audio:files,includesAudio:full,missingAudio:missing};downloadFile('lauda-'+M.date()+(full?'-audio':'')+'.json',new Blob([JSON.stringify(out)],{type:'application/json'}));toast('Backup exportat.') }finally{busy=false;status()}
}
function restoreBackup(){
 if(C.configured){toast('Restaurarea completă se face în modul local sau de administrator.');return}
 const file=input('file','','file');file.accept='.json,application/json';file.required=true;showDialog('Restaurează backup',[label('Fișier JSON',file),node('div','audio-warning','Această operațiune înlocuiește biblioteca locală. Exportă mai întâi un backup al datelor existente.')],async()=>{
  const f=file.files[0];if(!f||f.size>maxBackup*1.5+12*1024*1024)throw Error('Fișier prea mare sau indisponibil.');const raw=JSON.parse(await f.text()),d=M.migrate(raw.document||raw),blobs=[];let total=0;
  if(raw.format==='repertoriu-backup-2'){for(const a of d.audio){if(raw.audio?.[a.id]){const b=base64ToBlob(raw.audio[a.id],a.mime);if(b.size!==a.size)throw Error('Dimensiune nevalidă pentru '+a.title);total+=b.size;if(total>maxBackup)throw Error('Backup audio prea mare.');blobs.push({id:a.id,blob:b})}}}
  if(!confirm('Înlocuiești biblioteca locală cu '+d.songs.length+' cântări, '+d.programs.length+' programe și '+d.performances.length+' interpretări?'))return false;
  const old=state;state=await S.write(scope,{data:d,base:M.empty(),revision:0},old.stamp,blobs);selected=null;page='songs';toast('Backup restaurat. '+(d.audio.length-blobs.length)+' fișiere audio nu sunt incluse în backup.')
 },{saveLabel:'Restaurează'})
}
function songOpeningOptions(){
 const group=node('div','theme-options song-open-options');
 group.setAttribute('role','group');group.setAttribute('aria-label','La deschiderea unei cântări');
 for(const [value,name] of [[false,'Detalii'],[true,'Mod slujbă']]){
  const b=btn(name,()=>{prefs.openInWorship=value;setPrefs();for(const x of group.querySelectorAll('button'))x.setAttribute('aria-pressed',String(x.dataset.openWorship===String(value)))},'theme-choice');
  b.dataset.openWorship=String(value);b.setAttribute('aria-pressed',String(prefs.openInWorship===value));group.append(b)
 }
 return node('div','stack compact',node('div','pref-label','La deschiderea unei cântări'),group,muted('În mod slujbă, versurile se deschid direct pe tot ecranul. Butonul Detalii revine la afișarea obișnuită.'))
}
function settings(){
 const theme=node('div','theme-options',...Object.entries({light:'Luminos',dark:'Întunecat',system:'Automat'}).map(([v,n])=>{const b=btn(n,()=>{prefs.theme=v;setPrefs();for(const x of theme.querySelectorAll('button'))x.setAttribute('aria-pressed',String(x.dataset.themeOption===v))},'theme-choice');b.dataset.themeOption=v;b.setAttribute('aria-pressed',String(prefs.theme===v));return b}));theme.setAttribute('role','group');theme.setAttribute('aria-label','Temă');
 const f=input('range',prefs.font);f.min=14;f.max=42;const n=muted(prefs.font+' px');f.oninput=()=>{prefs.font=Number(f.value);n.textContent=prefs.font+' px';setPrefs()};
 const appearance=surface(pad(node('h2','','Aspect'),node('div','stack compact',node('label','','Temă'),theme),songOpeningOptions(),label('Dimensiune versuri',f),n,check('Afișează acordurile',prefs.chords,v=>{prefs.chords=v;setPrefs()}),check('Afișează numerele cântărilor',prefs.showNumbers,v=>{prefs.showNumbers=v;setPrefs()}),awakeButton(),muted('Menține ecranul aprins cât timp aplicația este vizibilă, dacă iPadOS permite.')));
 const cloud=surface(pad(node('h2','','Date și acces'),muted(C.configured?'Cont: '+(user?.email||'Autentificat'):'Datele sunt salvate pe acest dispozitiv, în IndexedDB. Nu sunt partajate automat.'),muted(C.configured?'Revizie cloud '+state.revision+' · '+(dirty()?'Modificări locale în așteptare':'Fără modificări locale'):'Mod de evaluare local; fără cont sau sincronizare.'),C.configured?bar(btn('Sincronizează acum',()=>sync(true),'primary'),btn('Deconectare',logout,'danger')):null));
 const b=surface(pad(node('h2','','Backup și recuperare'),muted('Browserul poate elimina stocarea locală. Păstrează periodic un backup într-un loc privat.'),btn('Exportă cântări, programe și istoric',()=>backup(false)),btn('Exportă backup inclusiv audio',()=>backup(true)),!C.configured?btn('Restaurează backup',restoreBackup,'danger'):null));
 const collection=surface(pad(node('h2','','Colecția de cântări'),muted('Biblioteca comună este inclusă automat în Cântări. Importurile și descărcarea offline sunt opționale.'),btn('Administrare colecție',()=>catalogUI.openCatalog()),btn('Actualizează biblioteca comună',async()=>{if(busy)return;await loadLibraryIndex(true);toast('Biblioteca a fost verificată.')})));
 const home=surface(pad(node('h2','','Pictograma de pe ecranul principal'),node('img','settings-app-icon'),muted('Dacă iOS afișează pictograma veche, exportă mai întâi un backup complet. Deschide Laudă în Safari și folosește Partajare → Adaugă pe ecranul principal. Verifică datele în noua pictogramă înainte de a șterge vechea aplicație. iOS nu permite aplicației să înlocuiască direct pictograma deja instalată.')));home.querySelector('img').src='./lauda-home-180.png';home.querySelector('img').alt='Logo Laudă';
 const settingsPage=stack(node('h1','','Setări'),appearance,cloud,b,collection,home,node('div','version-label','Laudă · 0.9.12'));settingsPage.classList.add('settings-page');main.replaceChildren(settingsPage)
}

const catalogUI = (function catalogUI(){
 const RC=globalThis.RCatalog;
 let catalogMode=false,index=null,loading=false,catalogQuery='',catalogCategory='',catalogPage=0,catalogSelected=new Set(),cancelImport=false;
 const pageSize=50;
 function sourceLink(){const a=node('a','','Descarcă arhiva oficială OpenSong');a.href=RC.source;a.target='_blank';a.rel='noopener noreferrer';return a}
 function openCatalog(){if(!canNavigate())return;stopAudio();catalogMode=true;page='songs';selected=null;programContext=null;tab='lyrics';render();window.scrollTo(0,0)}
 function fromCatalog(d,r){
  const count=d.songs.length,id=globalThis.RLibrary.materialize(d,r,RC.source);return {id,added:d.songs.length>count}
 }
 function already(r){return state.data.songs.find(s=>s.source?.catalogId===r.id)}
 async function addCatalog(ids,open=false){
  if(!ids.length)return;if(ids.length>200)throw Error('Adaugă maximum 200 de cântări per operațiune.');
  const records=await Promise.all(ids.map(id=>RC.get(id)));if(records.some(r=>!r))throw Error('Unele cântări nu mai există în catalog. Reîncarcă lista.');
  let count=0,target=null;
  await mutate(d=>{for(const r of records){const v=fromCatalog(d,r);if(v.added)count++;target=v.id}});
  ids.forEach(x=>catalogSelected.delete(x));toast(count+' cântări adăugate · '+(records.length-count)+' deja existente.');
  if(open&&target){await verifyOriginal(target);catalogMode=false;selected=target;tab='lyrics';worship=prefs.openInWorship;recordSongVisit(target);updateWake()}
  render()
 }
 function previewCatalog(id){
  return RC.get(id).then(r=>{
   if(!r||!catalogMode||page!=='songs'||selected||busy)return;
   const licenseLink=node('a','','Condiții de licențiere · CC BY-NC-SA 3.0');licenseLink.href='https://creativecommons.org/licenses/by-nc-sa/3.0/';licenseLink.target='_blank';licenseLink.rel='noopener noreferrer';
   const body=node('div','catalog-preview stack compact',muted([r.author,r.key,r.categories.join(' · ')].filter(Boolean).join(' · ')||'Resurse Creștine'),r.copyright?muted(r.copyright):null,r.presentation?muted('Ordine originală: '+r.presentation):null);
   let i=0;for(const b of M.lyricBlocks(r.lyrics)){const section=node('section','catalog-verse'+(b.type==='chorus'?' chorus':''),cap(b.label||(b.type==='chorus'?'Refren':'Strofa '+(++i))),node('div','lyricline',b.lines.join('\n').replace(/\{[^}]*\}/g,'')));body.append(section)}
   showDialog(r.title,[body,muted('Sursa: Resurse Creștine – OpenSong. Text din sursă; doar formatul OpenSong este adaptat pentru afișare.'),sourceLink(),licenseLink],async()=>{await addCatalog([id],true)},{saveLabel:already(r)?'Deschide din repertoriu':'Adaugă în repertoriu',cancelLabel:'Înapoi'})
  })
 }
 async function loadCatalog(){
  if(loading)return;loading=true;
  try{index=(await loadLibraryIndex(true)).slice();index.sort((a,b)=>a.title.localeCompare(b.title,'ro')||a.id.localeCompare(b.id));catalogSelected=new Set([...catalogSelected].filter(id=>index.some(r=>r.id===id)))}
  finally{loading=false;if(catalogMode&&!selected&&page==='songs'&&!busy)render()}
 }
 function catalogView(){
  const title=bar(btn('Repertoriul meu',()=>{if(!canNavigate())return;catalogMode=false;selected=null;render()},'ghost small','back'),node('span','grow'),node('span','key','OpenSong'));
  const archive=input('file','','archive');archive.multiple=true;archive.setAttribute('aria-label','Alege arhiva ZIP sau fișierele OpenSong');
  const progress=node('progress','catalog-progress');progress.hidden=true;progress.max=1;progress.value=0;
  const message=node('p','muted');message.setAttribute('role','status');
  const cancel=btn('Oprește importul',()=>{cancelImport=true;cancel.disabled=true;message.textContent='Se încheie importul curent…'},'danger small');cancel.hidden=true;
  const start=btn('Importă arhiva',async()=>{
   if(!archive.files?.length){toast('Selectează arhiva ZIP descărcată.');return}if(busy)return;
   const files=Array.from(archive.files);busy=true;cancelImport=false;status();start.disabled=true;archive.disabled=true;cancel.hidden=false;progress.hidden=false;message.textContent='Se verifică arhiva…';
   try{
    const stats=await RC.importFiles(files,p=>{progress.max=Math.max(p.total,1);progress.value=p.read;message.textContent=p.read+' / '+p.total+' fișiere · '+p.count+' cântări în catalog · '+p.errors+' erori'},()=>cancelImport);
    say((stats.cancelled?'Import oprit. ':'Import finalizat. ')+stats.added+' cântări noi · '+stats.count+' în catalog · '+stats.skipped+' fișiere omise · '+stats.errors+' erori.');
   }catch(e){say('Import incomplet: '+e.message+' Cântările deja salvate se păstrează.',true)}
   finally{busy=false;status();index=null;catalogPage=0;await loadCatalog()}
  },'primary small');
  const shared=globalThis.RSharedCatalog.status();
  const centralMessage=shared.state==='ready'?(shared.count.toLocaleString('ro-RO')+' cântări din catalogul GitHub'+(shared.packed&&shared.cached?' · colecție salvată integral':shared.offline?' · index salvat offline':'')):shared.state==='unavailable'?'Catalogul GitHub nu poate fi încărcat momentan.':shared.state==='unknown'?'Se verifică versiunea din GitHub…':'Arhiva centrală nu a fost încă publicată în GitHub.';
  const offlineProgress=node('p','muted');offlineProgress.setAttribute('role','status');
  const offlineBtn=btn('Salvează tot catalogul offline',async()=>{
   if(busy)return;busy=true;status();offlineBtn.disabled=true;
   try{const p=await globalThis.RSharedCatalog.prefetch(s=>{offlineProgress.textContent=s.done+' / '+s.total+' segmente · '+s.saved+' salvate'});toast(p.saved===p.total?'Catalogul a fost salvat offline.':'Unele segmente nu au putut fi salvate. Verifică spațiul disponibil.')}
   catch(e){say('Descărcare incompletă: '+e.message,true)}finally{busy=false;status();offlineBtn.disabled=false}
  },'small');
  const refreshCentral=btn('Actualizează catalogul',async()=>{if(busy)return;index=null;await loadCatalog()},'small');
  const localImport=node('details','stack compact',node('summary','','Import local opțional'),muted('Pentru arhive personale. Catalogul comun din GitHub se încarcă automat, fără import manual.'),sourceLink(),label('Arhivă ZIP sau fișiere OpenSong',archive),bar(start,cancel),progress,message);
  const importBox=surface(pad(node('h2','','Catalog comun · GitHub'),muted(centralMessage),bar(refreshCentral,shared.state==='ready'?offlineBtn:null),offlineProgress,localImport));
  const resultRows=surface(),counter=muted(''),query=input('search',catalogQuery,'','Caută titlu, autor sau număr'),cats=[...new Set((index||[]).flatMap(r=>r.categories))].sort((a,b)=>a.localeCompare(b,'ro'));
  query.setAttribute('aria-label','Caută catalogul');const category=select([['','Toate categoriile'],...cats],catalogCategory);category.setAttribute('aria-label','Categorie catalog');
  const selection=muted(''),pages=muted(''),prev=btn('Anterior',()=>{catalogPage--;draw()},'small'),next=btn('Următor',()=>{catalogPage++;draw()},'small');
  const add=btn('Adaugă selecția',()=>addCatalog([...catalogSelected]),'primary small'),selectPage=btn('Selectează pagina',()=>{for(const r of current){if(!already(r)&&catalogSelected.size<200)catalogSelected.add(r.id)}draw()},'small'),clearSelection=btn('Deselectează',()=>{catalogSelected.clear();draw()},'ghost small');
  let current=[];
  function selectedStatus(){selection.textContent=catalogSelected.size+' selectate (max. 200)';add.disabled=!catalogSelected.size||busy;clearSelection.disabled=!catalogSelected.size||busy}
  function draw(){
   const all=RC.search(index||[],catalogQuery,catalogCategory),pageCount=Math.max(1,Math.ceil(all.length/pageSize));catalogPage=Math.min(Math.max(0,catalogPage),pageCount-1);current=all.slice(catalogPage*pageSize,(catalogPage+1)*pageSize);
   counter.textContent=index?all.length+' rezultate · '+index.length+' în catalog':'Se încarcă biblioteca locală…';pages.textContent=(catalogPage+1)+' / '+pageCount;prev.disabled=catalogPage===0;next.disabled=catalogPage>=pageCount-1;resultRows.replaceChildren();
   for(const r of current){
    const existing=already(r),choose=input('checkbox');choose.checked=catalogSelected.has(r.id);choose.disabled=!!existing;choose.setAttribute('aria-label','Selectează '+r.title);choose.onchange=()=>{if(choose.checked){if(catalogSelected.size>=200){choose.checked=false;toast('Maximum 200 de cântări selectate.');return}catalogSelected.add(r.id)}else catalogSelected.delete(r.id);selectedStatus()};
    const b=btn('',()=>previewCatalog(r.id),'catalog-song');b.replaceChildren(node('span','grow',node('span','row-title',r.title),node('span','row-sub',[r.author,r.key,r.categories.slice(0,3).join(' · ')].filter(Boolean).join(' · ')||'Resurse Creștine')),existing?node('span','key','Adăugată'):icon('next'));resultRows.append(node('div','catalog-row',choose,b));
   }
   if(!current.length)resultRows.append(empty(index?.length?'Nicio cântare pentru filtrele alese.':index?'Catalogul central nu conține încă nicio cântare.':'Se încarcă…'));
   selectPage.disabled=!current.length||busy;selectedStatus()
  }
  query.oninput=()=>{catalogQuery=query.value;catalogPage=0;draw()};category.onchange=()=>{catalogCategory=category.value;catalogPage=0;draw()};
  const tools=surface(pad(query,category,bar(counter),bar(selectPage,clearSelection,add),selection));
  main.replaceChildren(stack(title,node('h1','','Catalog Resurse Creștine'),importBox,tools,resultRows,bar(prev,pages,next)));
  draw();if(index===null&&!loading)loadCatalog().catch(report)
 }
 return {openCatalog,catalogView,get mode(){return catalogMode},reset(){catalogMode=false}}
})();

async function boot(){
 try{
  if(!M||!S||!C||!globalThis.RCatalog||!globalThis.RLibrary||!globalThis.RText)throw Error('Nu s-au încărcat toate componentele. Reîncarcă pagina.');
  if(C.configured){if(!C.current()){showLogin();status();return}try{await openCloud(true)}catch(e){report(e);state=null;showLogin();status()}}
  else{scope='local';const unsubscribe=globalThis.RSharedCatalog.subscribe(startupProgress);try{const loading=loadLibraryIndex();state=await S.state(scope);await loading;initialized=true;const restored=restoreUpdateView(),v=restored?'':applyQuick();if(selected)await verifyOriginal(selected);render();updateWake();if(restored)restoreUpdateScroll();if(v==='search')main.querySelector('input[type=search]')?.focus()}finally{unsubscribe()}}
 }catch(e){report(e);main.replaceChildren(surface(empty('Biblioteca nu poate fi deschisă. Verifică dacă browserul permite stocarea locală.')))}
}
window.addEventListener('online',()=>{status();if(state){schedule();loadLibraryIndex(true).then(()=>{if(!busy&&!dialog.open&&!recording&&!player&&!worship&&page==='songs'&&!selected)render()}).catch(report)}else if(C?.current())boot()});window.addEventListener('offline',()=>{onlineVerified=false;status()});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){updateWake();if(state)schedule()}else{followView?.stop();releaseWake()}});
window.addEventListener('pagehide',()=>{disposeFollow();flushActivitySearch();releaseWake();if(recording){recording.discard=true;recording.stream?.getTracks().forEach(t=>t.stop());if(recording.rec?.state==='recording')recording.rec.stop()}});
setInterval(()=>{if(initialized&&C?.configured&&state&&!document.hidden&&!dialog.open&&!recording&&!worship&&!player&&!busy&&!pending&&navigator.onLine)sync(false).catch(report)},30000);
// Navigation state only; song content, recordings and personal data stay in IndexedDB.
let updateView=globalThis.RUpdate?.takeSnapshot(),updateScroll=null;
function captureUpdateView(){
 const context=programContext?{programId:programContext.programId,itemId:programContext.itemId}:null;
 flushActivitySearch();return {scope,page,selected,tab,programContext:context,filters:{...filters},historyFilter:{...historyFilter},historyTab,activityPage,libraryPage,libraryScroll,filtersExpanded,scroll:Math.max(0,window.scrollY||0)}
}
function restoreUpdateView(){
 const v=updateView;updateView=null;if(!v||v.scope!==scope)return false;
 if(Object.prototype.hasOwnProperty.call(names,v.page))page=v.page;
 if(['performances','visit','search'].includes(v.historyTab))historyTab=v.historyTab;activityPage=Number.isSafeInteger(v.activityPage)&&v.activityPage>=0?v.activityPage:0;
 for(const k of Object.keys(filters))if(typeof v.filters?.[k]===typeof filters[k])filters[k]=v.filters[k];
 for(const k of Object.keys(historyFilter))if(typeof v.historyFilter?.[k]==='string')historyFilter[k]=v.historyFilter[k];
 libraryPage=Number.isSafeInteger(v.libraryPage)&&v.libraryPage>=0?v.libraryPage:0;
 libraryScroll=Number.isFinite(v.libraryScroll)&&v.libraryScroll>=0?v.libraryScroll:0;filtersExpanded=v.filtersExpanded===true;
 selected=page==='songs'&&typeof v.selected==='string'&&song(v.selected)?v.selected:null;
 tab=selected&&['lyrics','audio','history'].includes(v.tab)?v.tab:'lyrics';
 const p=v.programContext&&prog(v.programContext.programId);
 programContext=selected&&p?.items.some(i=>i.id===v.programContext.itemId&&i.songId===selected)?{programId:p.id,itemId:v.programContext.itemId}:null;
 quick='';worship=false;returnScroll=false;updateScroll=Number.isFinite(v.scroll)&&v.scroll>=0?v.scroll:0;return true
}
function restoreUpdateScroll(){const y=updateScroll;updateScroll=null;if(y!==null)requestAnimationFrame(()=>requestAnimationFrame(()=>window.scrollTo({top:y,behavior:'instant'})))}
function canApplyUpdate(){
 if(busy||updateTasks||libraryRequest||pending||dialog.open||recording||player||worship||catalogUI.mode)return false;
 const focus=document.activeElement;
 if(focus?.matches?.('input,textarea,select,[contenteditable=true]')||main.querySelector('input[type=file]')?.files?.length)return false;
 if(!initialized||!state){const login=main.querySelector('.login');return !!login&&!Array.from(login.querySelectorAll('input')).some(x=>x.value)&&!login.querySelector('button[type=submit]')?.disabled}
 return true
}
globalThis.RUpdate?.start({canReload:canApplyUpdate,capture:captureUpdateView});

boot();
})();
