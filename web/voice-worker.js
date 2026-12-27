'use strict';
// Pinned public runtime and multilingual quantized model. Only model files are
// fetched over the network; PCM and transcripts stay inside this worker/device.
let pipe=null,loading=null,busy=false;
const reply=(type,fields={})=>self.postMessage({type,...fields});
async function load(){
 if(pipe)return pipe;if(loading)return loading;
 loading=(async()=>{
  const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1');
  env.allowLocalModels=false;env.useBrowserCache=true;
  env.backends.onnx.wasm.numThreads=1;env.backends.onnx.wasm.proxy=false;
  pipe=await pipeline('automatic-speech-recognition','Xenova/whisper-tiny',{
   revision:'886cdcc',dtype:'q8',device:'wasm',progress_callback:p=>{
    if(p.status==='progress'&&Number.isFinite(p.progress))reply('progress',{message:'Model vocal · '+Math.round(p.progress)+'% din fișier'});
    else if(p.status==='initiate')reply('progress',{message:'Se pregătesc fișierele modelului…'})
   }
  });
  return pipe
 })();return loading
}
self.onmessage=async e=>{
 const m=e.data||{};
 try{
  if(m.type==='load'){await load();reply('ready');return}
  if(m.type!=='audio')return;
  if(!pipe||busy||!(m.audio instanceof Float32Array)||m.audio.length<48000||m.audio.length>144000){reply('error',{serial:m.serial,message:'Modelul nu a primit un fragment audio valid.'});return}
  busy=true;
  try{const result=await pipe(m.audio,{language:'romanian',task:'transcribe',return_timestamps:false,max_new_tokens:96,do_sample:false});reply('result',{serial:m.serial,text:String(result.text||'').slice(-600)})}finally{busy=false}
 }catch{reply('error',{message:'Modelul vocal nu a putut fi încărcat sau rulat. Verifică memoria, internetul și compatibilitatea browserului.'})}
};
