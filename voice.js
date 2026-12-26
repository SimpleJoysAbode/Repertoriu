'use strict';
(function(){
 const Recognition=()=>globalThis.SpeechRecognition||globalThis.webkitSpeechRecognition;
 const currentScript=document.currentScript.src,revision=new URL(currentScript).searchParams.get('v');
 const asset=name=>new URL(name+'?v='+revision,currentScript).href;
 const errorText=e=>({ 'not-allowed':'Accesul la microfon nu a fost permis.', 'service-not-allowed':'Recunoașterea vocală nu este permisă aici.', 'audio-capture':'Microfonul nu este disponibil.', 'language-not-supported':'Limba română nu este disponibilă în acest motor.', network:'Motorul browserului nu are conexiune.', NotAllowedError:'Accesul la microfon nu a fost permis.', NotFoundError:'Nu există un microfon disponibil.'}[e?.error||e?.name]||'Recunoașterea nu este disponibilă. Încearcă din nou sau folosește urmărirea manuală.');
 function supported(){return {browser:!!Recognition(),local:!!(globalThis.Worker&&globalThis.WebAssembly&&navigator.mediaDevices?.getUserMedia&&(globalThis.AudioContext||globalThis.webkitAudioContext))}}
 function create(callbacks={}){
  let phase='idle',generation=0,worker=null,ready=false,rec=null,stream=null,ctx=null,source=null,processor=null,sink=null,restart=null,deadline=null,pcm=[],samples=0,since=0,inflight=false,failures=0,closed=false,mode=null,serial=0,modelWait=null,resolveModel=null,rejectModel=null;
  const say=(p,msg='')=>{phase=p;callbacks.status?.(p,msg)};
  function cleanupAudio(){
   clearTimeout(restart);clearTimeout(deadline);restart=deadline=null;generation++;serial++;
   if(rec){const r=rec;rec=null;r.onend=r.onresult=r.onerror=r.onstart=null;try{r.abort()}catch{}}
   if(processor){try{processor.disconnect();if(processor.port)processor.port.onmessage=null;processor.onaudioprocess=null}catch{}processor=null}
   try{source?.disconnect();sink?.disconnect()}catch{}source=sink=null;
   if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}
   if(ctx){const c=ctx;ctx=null;try{c.close().catch(()=>{})}catch{}}
   pcm=[];samples=since=0;inflight=false;failures=0;
  }
  function destroyModel(){worker?.terminate();worker=null;ready=false;const reject=rejectModel;modelWait=resolveModel=rejectModel=null;reject?.(Error('Model cancelled'))}
  function stop(message='Microfon oprit'){
   const loading=!!modelWait,decoding=inflight;cleanupAudio();if(loading||decoding)destroyModel();
   say(ready?'ready':'idle',message)
  }
  function fail(message){cleanupAudio();destroyModel();say('error',message)}
  function close(){closed=true;cleanupAudio();destroyModel();say('idle','')}
  function ensureModel(){
  if(ready)return Promise.resolve();
  if(modelWait)return modelWait;
  if(!supported().local)return Promise.reject(Error('Model local indisponibil'));
  let w;try{w=new Worker(asset('voice-worker.js'),{type:'module'})}catch(e){return Promise.reject(e)}
  worker=w;modelWait=new Promise((resolve,reject)=>{resolveModel=resolve;rejectModel=reject});
  const waiting=modelWait;
  deadline=setTimeout(()=>{if(worker===w&&!ready)fail('Pregătirea modelului a durat prea mult. Verifică internetul și încearcă din nou.')},180000);
  w.onerror=()=>{if(worker===w)fail('Modelul local nu a putut fi încărcat în acest browser.')};
  w.onmessage=e=>{
   if(worker!==w||closed)return;const m=e.data||{};
   if(m.type==='progress'&&!ready)say('preparing',m.message||'Se pregătește modelul…');
   else if(m.type==='ready'&&!ready){clearTimeout(deadline);ready=true;const resolve=resolveModel;modelWait=resolveModel=rejectModel=null;resolve?.()}
   else if(m.type==='result'&&m.serial===serial){clearTimeout(deadline);inflight=false;if(phase==='listening'){callbacks.transcript?.(m.text,{final:true});if(since>=48000)send()}}
   else if(m.type==='error')fail(m.message||'Modelul local nu a putut procesa audio.')
  };
  try{w.postMessage({type:'load'})}catch(e){fail('Modelul local nu a putut fi pornit.')}
  return waiting
 }
 function append(chunk){
   if(phase!=='listening')return;pcm.push(chunk);samples+=chunk.length;since+=chunk.length;
   while(samples>128000&&pcm.length>1){samples-=pcm.shift().length}
   if(samples>=64000&&since>=48000&&!inflight)send()
  }
  function send(){
   if(!worker||!ready||inflight||phase!=='listening'||samples<64000)return;
   const audio=new Float32Array(samples);let at=0;for(const c of pcm){audio.set(c,at);at+=c.length}
   // Avoid decoding silence; musical accompaniment is still handled by the
   // lyric matcher's confidence gate rather than inventing a lyric.
   let energy=0;for(let i=Math.max(0,audio.length-48000);i<audio.length;i++)energy+=audio[i]*audio[i];
   since=0;if(Math.sqrt(energy/Math.min(48000,audio.length))<.003)return;
   inflight=true;const id=++serial;
   deadline=setTimeout(()=>{if(inflight&&serial===id)fail('Modelul procesează prea lent pe acest dispozitiv. Poți folosi motorul browserului sau urmărirea manuală.')},45000);
   worker.postMessage({type:'audio',serial:id,audio},[audio.buffer])
  }
  async function startLocal(){
   if(closed||['preparing','starting','listening'].includes(phase))return;
   if(!supported().local){say('error','Modelul local nu este disponibil pe acest dispozitiv.');return}
   mode='local';const run=++generation;say('starting','Se solicită accesul la microfon…');
   try{
    const AC=globalThis.AudioContext||globalThis.webkitAudioContext;
    const c=new AC();ctx=c;const resume=Promise.resolve(c.resume());resume.catch(()=>{});
    const st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false},video:false});
    if(run!==generation||closed){st.getTracks().forEach(t=>t.stop());return}stream=st;await resume;
    if(run!==generation||closed)return;
    // Permission is requested during the tap. The model then loads automatically.
    for(const track of st.getAudioTracks())track.onended=()=>{if(run===generation)fail('Microfonul a fost deconectat.')};
    if(!ready){say('preparing','Microfon autorizat · se pregătește automat modelul local…');await ensureModel()}
    if(run!==generation||closed)return;
    source=c.createMediaStreamSource(st);sink=c.createGain();sink.gain.value=0;sink.connect(c.destination);
    if(c.audioWorklet&&globalThis.AudioWorkletNode){
     await c.audioWorklet.addModule(asset('voice-capture.js'));if(run!==generation||closed)return;
     processor=new AudioWorkletNode(c,'repertoriu-voice-capture');processor.port.onmessage=e=>{if(run===generation)append(e.data)};
    }else{
     processor=c.createScriptProcessor(4096,1,1);processor.onaudioprocess=e=>{if(run===generation)append(globalThis.RFollow.resample(e.inputBuffer.getChannelData(0),c.sampleRate))};
    }
    source.connect(processor);processor.connect(sink);for(const track of st.getAudioTracks())track.onended=()=>{if(run===generation)fail('Microfonul a fost deconectat.')};
    say('listening','Ascultă · procesare locală');
   }catch(e){if(run===generation)fail(errorText(e))}
  }
  function startBrowser(){
   if(closed||['preparing','listening','starting'].includes(phase))return;
   const R=Recognition();if(!R){say('error','Motorul vocal al browserului nu este disponibil. Încearcă modelul local.');return}
   if(worker)destroyModel();mode='browser';const run=++generation;let ended=0;
   function launch(){
    if(run!==generation||closed)return;
    say('starting','Se pornește microfonul…');
    const r=new R();rec=r;r.lang='ro-RO';r.continuous=true;r.interimResults=true;r.maxAlternatives=1;
    let previous='',previousFinal=false;
    r.onstart=()=>{if(rec===r){clearTimeout(deadline);say('listening','Ascultă · motor browser')}};
    r.onresult=e=>{if(rec!==r||run!==generation)return;
     let final=false,parts=[];for(let j=Math.max(0,e.results.length-4);j<e.results.length;j++){const v=e.results[j];if(v?.[0]?.transcript)parts.push(v[0].transcript);if(j>=e.resultIndex&&v.isFinal)final=true}
     const text=parts.join(' ').trim().slice(-400);if(text&&(text!==previous||final&&!previousFinal)){previous=text;previousFinal=final;ended=0;callbacks.transcript?.(text,{final})}
    };
    r.onerror=e=>{if(rec!==r||run!==generation)return;if(e.error==='no-speech')return;fail(errorText(e))};
    r.onend=()=>{if(rec!==r||run!==generation)return;clearTimeout(deadline);rec=null;if(document.hidden){stop();return}
     if(++ended>3){fail('Motorul vocal s-a oprit repetat. Repornește microfonul sau folosește modelul local.');return}
     say('starting','Se reconectează microfonul…');restart=setTimeout(launch,700)
    };
    deadline=setTimeout(()=>{if(rec===r&&phase==='starting')fail('Motorul vocal nu a pornit. Verifică permisiunile sau folosește modelul local.')},12000);
    try{r.start()}catch(e){fail(errorText(e))}
   }
   launch()
  }
  return {startLocal,startBrowser,stop,close,get phase(){return phase},get ready(){return ready}};
 }
 globalThis.RVoice={supported,create};
})();
