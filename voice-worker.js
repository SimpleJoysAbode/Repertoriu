'use strict';
// Local multilingual ASR: downloads public model files, never uploads audio.
let pipe=null,loading=null,busy=false,actualModel='';
const models={base:{id:'Xenova/whisper-base',revision:'64da57285918e20ea79ea5c88eed7197933abaa8'},tiny:{id:'Xenova/whisper-tiny',revision:'886cdcc'}};
const reply=(type,fields={})=>self.postMessage({type,...fields});
async function load(profile='base'){
 if(pipe)return pipe;if(loading)return loading;
 loading=(async()=>{
  const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1');
  env.allowLocalModels=false;env.useBrowserCache=true;
  env.backends.onnx.wasm.numThreads=1;env.backends.onnx.wasm.proxy=false;
  async function prepare(key){
   const model=models[key];reply('progress',{message:key==='base'?'Se pregătește modelul vocal precis…':'Se pregătește modelul vocal rapid…'});
   const loaded=await pipeline('automatic-speech-recognition',model.id,{
    revision:model.revision,dtype:'q8',device:'wasm',progress_callback:p=>{
     if(p.status==='progress'&&Number.isFinite(p.progress))reply('progress',{message:'Model '+(key==='base'?'precis':'rapid')+' · '+Math.round(p.progress)+'% din fișier'});
    }
   });
   actualModel=key;return loaded
  }
  // Prefer the stronger multilingual model. If the device or download
  // cannot support it, explicitly report the lightweight local fallback.
  if(profile==='tiny')pipe=await prepare('tiny');
  else{try{pipe=await prepare('base')}catch{reply('progress',{message:'Modelul precis nu este disponibil · încerc modelul rapid…'});pipe=await prepare('tiny')}}
  return pipe
 })();return loading
}
self.onmessage=async e=>{
 const m=e.data||{};
 try{
  if(m.type==='load'){await load(m.profile);reply('ready',{model:actualModel});return}
  if(m.type!=='audio')return;
  if(!pipe||busy||!(m.audio instanceof Float32Array)||m.audio.length<48000||m.audio.length>144000){reply('error',{serial:m.serial,message:'Modelul nu a primit un fragment audio valid.'});return}
  busy=true;
  try{
   const result=await pipe(m.audio,{language:'romanian',task:'transcribe',return_timestamps:false,max_new_tokens:64,do_sample:false,no_repeat_ngram_size:5});
   reply('result',{serial:m.serial,text:String(result.text||'').slice(-600),model:actualModel})
  }finally{busy=false}
 }catch{reply('error',{message:'Modelul vocal nu a putut fi încărcat sau rulat. Verifică memoria, internetul și compatibilitatea browserului.'})}
};
