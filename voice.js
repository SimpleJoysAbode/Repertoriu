'use strict';
(function(){
 const Recognition=()=>globalThis.SpeechRecognition||globalThis.webkitSpeechRecognition;
 const currentScript=document.currentScript.src,revision=new URL(currentScript).searchParams.get('v');
 const asset=name=>new URL(name+'?v='+revision,currentScript).href;
 const errorText=e=>({ 'not-allowed':'Accesul la microfon nu a fost permis.', 'service-not-allowed':'Recunoașterea vocală nu este permisă aici.', 'audio-capture':'Microfonul nu este disponibil.', 'language-not-supported':'Limba română nu este disponibilă în acest motor.', network:'Motorul browserului nu are conexiune.', NotAllowedError:'Accesul la microfon nu a fost permis.', NotFoundError:'Nu există un microfon disponibil.'}[e?.error||e?.name]||'Recunoașterea nu este disponibilă. Încearcă din nou sau folosește urmărirea manuală.');
 function supported(){const local=!!(globalThis.Worker&&globalThis.WebAssembly&&navigator.mediaDevices?.getUserMedia&&(globalThis.AudioContext||globalThis.webkitAudioContext));return {browser:!!Recognition(),local,fast:local}}
 function create(callbacks={}){
  let phase='idle',generation=0,worker=null,ready=false,rec=null,stream=null,ctx=null,source=null,processor=null,sink=null,restart=null,deadline=null,pcm=[],samples=0,since=0,inflight=false,failures=0,closed=false,mode=null,serial=0,modelWait=null,resolveModel=null,rejectModel=null,monitor=null,received=0,decoded=0,nonempty=0,submittedAt=0,captureKind='',lastAudio=0,lastResult=0,level=0,lastMeterAt=0,requestedModel='base',actualModel='';
  const diagnostics=(stage,extra={})=>callbacks.diagnostic?.({stage,mode,capture:captureKind,received,decoded,nonempty,level,model:actualModel,...extra});
  const say=(p,msg='')=>{phase=p;callbacks.status?.(p,msg)};
  function cleanupAudio(){
   clearTimeout(restart);clearTimeout(deadline);clearTimeout(monitor);restart=deadline=monitor=null;generation++;serial++;
   if(rec){const r=rec;rec=null;r.onend=r.onresult=r.onerror=r.onstart=r.onaudiostart=r.onsoundstart=r.onsoundend=null;try{r.abort()}catch{}}
   if(processor){try{processor.disconnect();if(processor.port)processor.port.onmessage=null;processor.onaudioprocess=null}catch{}processor=null}
   try{source?.disconnect();sink?.disconnect()}catch{}source=sink=null;
   if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}
   if(ctx){const c=ctx;ctx=null;try{c.close().catch(()=>{})}catch{}}
   pcm=[];samples=since=0;inflight=false;failures=0;received=decoded=nonempty=lastAudio=lastResult=level=submittedAt=0;captureKind='';lastMeterAt=0;diagnostics('stopped');
  }
  function destroyModel(){worker?.terminate();worker=null;ready=false;actualModel='';const reject=rejectModel;modelWait=resolveModel=rejectModel=null;reject?.(Error('Model cancelled'))}
  function stop(message='Microfon oprit'){
   const loading=!!modelWait,decoding=inflight;cleanupAudio();if(loading||decoding)destroyModel();
   say(ready?'ready':'idle',message)
  }
  function fail(message){const snapshot={mode,capture:captureKind,received,decoded,nonempty,level};cleanupAudio();destroyModel();diagnostics('error',snapshot);say('error',message)}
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
   else if(m.type==='ready'&&!ready){clearTimeout(deadline);ready=true;actualModel=m.model==='tiny'?'tiny':m.model==='base'?'base':requestedModel;const resolve=resolveModel;modelWait=resolveModel=rejectModel=null;resolve?.()}
   else if(m.type==='result'&&m.serial===serial){
    clearTimeout(deadline);inflight=false;
    if(phase==='listening'){
     decoded++;lastResult=Date.now();const text=String(m.text||'').trim();if(text)nonempty++;
     diagnostics(text?'recognized':'no-words',{text,latency:Math.max(0,lastResult-submittedAt)});
     if(text)callbacks.transcript?.(text,{final:true});
     if(since>=32000)send()
    }
   }
   else if(m.type==='error')fail(m.message||'Modelul local nu a putut procesa audio.')
  };
  try{w.postMessage({type:'load',profile:requestedModel})}catch(e){fail('Modelul local nu a putut fi pornit.')}
  return waiting
 }
 function append(chunk){
   if(phase!=='listening'||!chunk?.length)return;
   received+=chunk.length;lastAudio=Date.now();let energy=0;for(const x of chunk)energy+=x*x;
   level=Math.min(1,Math.sqrt(energy/chunk.length));if(lastAudio-lastMeterAt>=250){lastMeterAt=lastAudio;diagnostics(inflight?(lastAudio-submittedAt>7000?'slow':'decoding'):level>.0015?'signal':'quiet')}
   pcm.push(chunk);samples+=chunk.length;since+=chunk.length;
   while(samples>128000&&pcm.length>1){samples-=pcm.shift().length}
   if(samples>=48000&&since>=32000&&!inflight)send()
  }
  function send(){
   if(!worker||!ready||inflight||phase!=='listening'||samples<48000)return;
   const audio=new Float32Array(samples);let at=0;for(const c of pcm){audio.set(c,at);at+=c.length}
   // Avoid decoding silence; musical accompaniment is still handled by the
   // lyric matcher's confidence gate rather than inventing a lyric.
   let energy=0;for(let i=Math.max(0,audio.length-48000);i<audio.length;i++)energy+=audio[i]*audio[i];
   since=0;const rms=Math.sqrt(energy/Math.min(48000,audio.length));if(rms<.0015){diagnostics('quiet');return;}
   // Normalize quiet but real singing before inference, without changing
   // the capture meter or amplifying silent windows. No playback.
   const gain=Math.min(6,Math.max(1,.055/Math.max(rms,.0015)));if(gain>1){let mean=0;for(const x of audio)mean+=x;mean/=audio.length;for(let i=0;i<audio.length;i++)audio[i]=Math.max(-.95,Math.min(.95,(audio[i]-mean)*gain))}
   inflight=true;submittedAt=Date.now();const id=++serial;diagnostics('decoding');
   deadline=setTimeout(()=>{if(inflight&&serial===id)fail('Modelul procesează prea lent pe acest dispozitiv. Poți folosi motorul browserului sau urmărirea manuală.')},45000);
   try{worker.postMessage({type:'audio',serial:id,audio},[audio.buffer])}catch{fail('Sunetul nu a putut fi transmis modelului vocal.')}
  }
  async function startLocal(profile='base'){
   if(closed||['preparing','starting','listening'].includes(phase))return;
   if(!supported().local){say('error','Modelul local nu este disponibil pe acest dispozitiv.');return}
   profile=profile==='tiny'?'tiny':'base';if(worker&&requestedModel!==profile)destroyModel();requestedModel=profile;
   mode='local';const run=++generation;say('starting','Se solicită accesul la microfon…');
   try{
    const AC=globalThis.AudioContext||globalThis.webkitAudioContext;
    const c=new AC();ctx=c;const resume=Promise.resolve(c.resume());resume.catch(()=>{});
    const st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false},video:false});
    if(run!==generation||closed){st.getTracks().forEach(t=>t.stop());return}stream=st;
    if(run!==generation||closed)return;
    // Permission is requested during the tap. The model then loads automatically.
    for(const track of st.getAudioTracks())track.onended=()=>{if(run===generation)fail('Microfonul a fost deconectat.')};
    if(!ready){say('preparing','Microfon autorizat · se pregătește automat modelul local…');await ensureModel()}
    if(run!==generation||closed)return;
    source=c.createMediaStreamSource(st);sink=c.createGain();sink.gain.value=0;sink.connect(c.destination);
    function detachProcessor(){if(processor){try{source.disconnect(processor)}catch{}try{processor.disconnect()}catch{}if(processor.port)processor.port.onmessage=null;processor.onaudioprocess=null;processor=null}}
    function connect(p,kind){processor=p;captureKind=kind;source.connect(p);p.connect(sink)}
    function legacy(){detachProcessor();const p=c.createScriptProcessor(4096,1,1);p.onaudioprocess=e=>{if(run===generation)append(globalThis.RFollow.resample(e.inputBuffer.getChannelData(0),c.sampleRate))};connect(p,'compatibil')}
    if(c.audioWorklet&&globalThis.AudioWorkletNode){
     try{await c.audioWorklet.addModule(asset('voice-capture.js'));if(run!==generation||closed)return;
      const p=new globalThis.AudioWorkletNode(c,'repertoriu-voice-capture',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1]});
      p.port.onmessage=e=>{if(run===generation)append(e.data)};p.onprocessorerror=()=>{if(run===generation&&phase==='listening'){try{legacy();diagnostics('capture-fallback')}catch{fail('Captarea audio nu funcționează. Încearcă motorul browserului.')}}};connect(p,'worklet')
     }catch{if(run!==generation||closed)return;legacy()}
    }else legacy();
    say('listening',actualModel==='base'?'Model precis · ascultă':requestedModel==='base'?'Model rapid (alternativă) · ascultă':'Model rapid · ascultă');
    diagnostics('waiting-audio');
    // The context may be suspended by iOS while the model is loading.
    if(c.state&&c.state!=='running')Promise.resolve(c.resume()).catch(()=>{});
    let fallback=captureKind!=='worklet',started=Date.now();
    function inspect(){
     if(run!==generation||closed||phase!=='listening')return;
     const now=Date.now();
     if((!lastAudio&&now-started>3500)||(lastAudio&&now-lastAudio>4500)){
      if(!fallback&&captureKind==='worklet'){try{legacy();fallback=true;started=now;lastAudio=0;diagnostics('capture-fallback')}catch{fail('Nu se primesc date audio. Încearcă motorul browserului.');return}}
      else{fail('Microfonul este autorizat, dar nu livrează date audio. Verifică permisiunile sau încearcă motorul browserului.');return}
     }else if(inflight&&now-submittedAt>7000)diagnostics('slow',{latency:now-submittedAt});
     else if(received&&level<=.0015&&!inflight)diagnostics('quiet');
     monitor=setTimeout(inspect,1000)
    }
    monitor=setTimeout(inspect,1000);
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
    r.onstart=()=>{if(rec===r){clearTimeout(deadline);say('listening','Motor browser · se așteaptă sunet');captureKind='browser';diagnostics('waiting-audio');clearTimeout(monitor);monitor=setTimeout(()=>{if(rec===r&&run===generation&&phase==='listening'&&decoded===0)diagnostics('no-words')},12000)}};
    r.onaudiostart=()=>{if(rec===r&&run===generation)diagnostics('browser-audio')};
    r.onsoundstart=()=>{if(rec===r&&run===generation)diagnostics('browser-sound')};
    r.onsoundend=()=>{if(rec===r&&run===generation)diagnostics('browser-audio')};
    r.onresult=e=>{if(rec!==r||run!==generation)return;
     let final=false,parts=[];for(let j=Math.max(0,e.results.length-4);j<e.results.length;j++){const v=e.results[j];if(v?.[0]?.transcript)parts.push(v[0].transcript);if(j>=e.resultIndex&&v.isFinal)final=true}
     const text=parts.join(' ').trim().slice(-400);if(text&&(text!==previous||final&&!previousFinal)){previous=text;previousFinal=final;ended=0;decoded++;nonempty++;diagnostics('recognized',{text,latency:null});callbacks.transcript?.(text,{final})}
    };
    r.onerror=e=>{if(rec!==r||run!==generation)return;if(e.error==='no-speech'){diagnostics('no-words');return}fail(errorText(e))};
    r.onend=()=>{if(rec!==r||run!==generation)return;clearTimeout(deadline);clearTimeout(monitor);rec=null;if(document.hidden){stop();return}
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
