'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=name=>fs.readFileSync('web/'+name,'utf8');
async function main(){
 let processor,worker,stopped=0,states=[],diagnostics=[],events=[],timers=new Map(),timer=0,now=10000;
 const track={stop(){stopped++}},stream={getTracks:()=>[track],getAudioTracks:()=>[track]};
 const connected=()=>({connect(){},disconnect(){}});
 class Worker{constructor(){worker=this}postMessage(m){this.last=m}terminate(){this.terminated=true}}
 class AudioContext{
  constructor(){this.destination={};this.sampleRate=16000;this.state='running'}
  resume(){return Promise.resolve()}close(){return Promise.resolve()}
  createMediaStreamSource(){return connected()}
  createGain(){return {...connected(),gain:{value:1}}}
  createScriptProcessor(){return processor=connected()}
 }
 const sandbox={document:{currentScript:{src:'https://example.test/voice.js?v=101'},hidden:false},URL,Worker,WebAssembly,AudioContext,navigator:{mediaDevices:{getUserMedia:async()=>stream}},Date:{now:()=>now},setTimeout:(fn,ms)=>{timers.set(++timer,{fn,ms});return timer},clearTimeout:id=>timers.delete(id)};
 vm.runInNewContext(read('follow.js'),sandbox);vm.runInNewContext(read('voice.js'),sandbox);
 const matcher=sandbox.RFollow.createSections([{type:'verse',lines:['În zori lumina blândă răsare peste munte']},{type:'chorus',lines:['Ridicăm glasuri pline de bucurie veșnică']},{type:'verse',lines:['Prin furtuni puternice găsim mereu adăpost']}]);
 const voice=sandbox.RVoice.create({status:(phase,msg)=>states.push([phase,msg]),diagnostic:d=>diagnostics.push(d),transcript:(t,m)=>events.push(matcher.consume(t,{...m,now}))});
 const flush=()=>new Promise(r=>setImmediate(r));
 const start=voice.startLocal();await flush();assert.equal(worker.last.type,'load');worker.onmessage({data:{type:'ready'}});await start;
 assert.equal(voice.phase,'listening');assert.ok(processor);
 const audio=(n,v=.025)=>{for(let i=0;i<n;i++){now+=500;processor.onaudioprocess({inputBuffer:{getChannelData:()=>new Float32Array(8000).fill(v)}})}};
 const result=text=>worker.onmessage({data:{type:'result',serial:worker.last.serial,text}});
 audio(6);assert.equal(worker.last.type,'audio');assert.equal(worker.last.audio.length,48000);
 assert.equal(diagnostics.at(-1).stage,'decoding');assert.equal(diagnostics.at(-1).received,48000);
 result('in zori lumina blanda rasare peste munte');assert.equal(events.at(-1).index,0);
 audio(4);result('ridicam glasuri pline de bucurie vesnica');assert.equal(events.at(-1).index,1);
 audio(4);result('prin furtuni puternice gasim mereu adapost');assert.equal(events.at(-1).index,2);
 assert.equal(diagnostics.at(-1).decoded,3);
 audio(4);result('');assert.equal(diagnostics.at(-1).stage,'no-words');assert.equal(events.length,3);
 voice.stop();assert.equal(stopped,1);assert.equal(timers.size,0);
 // No audio delivered: monitor must report a fault rather than pretend to listen.
 await voice.startLocal();now+=5000;
 const tick=[...timers.entries()].find(([,t])=>t.ms===1000);assert.ok(tick);
 timers.delete(tick[0]);tick[1].fn();assert.equal(voice.phase,'error');
 assert.match(states.at(-1)[1],/nu livrează date audio/);assert.equal(stopped,2);
 // Real worklet code with synthetic constant PCM at two input rates.
 for(const rate of [44100,48000]){
  let Capture,chunks=[];
  const worklet={sampleRate:rate,AudioWorkletProcessor:class{constructor(){this.port={postMessage:a=>chunks.push(a)}}},registerProcessor:(name,C)=>{assert.equal(name,'repertoriu-voice-capture');Capture=C}};
  vm.runInNewContext(read('voice-capture.js'),worklet);
  const c=new Capture(),input=new Float32Array(rate).fill(.05);
  for(let i=0;i<input.length;i+=128)c.process([[input.subarray(i,i+128)]]);
  assert.equal(chunks.length,2,'one second of input should emit two 8000-sample chunks');
  assert.equal(chunks[0].length,8000);assert.ok(Math.abs(chunks[0][0]-.05)<1e-5);
 }
 // Real worker handler, substituting only the external inference dependency.
 const replies=[],requests=[];
 const model={env:{backends:{onnx:{wasm:{}}}},pipeline:async()=>async(audio,opts)=>{requests.push({length:audio.length,opts});return {text:'refren de test'}}};
 const workerEnv={self:{postMessage:m=>replies.push(m)},Float32Array,fakeModel:model};
 const source=read('voice-worker.js').replace("await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1')",'fakeModel');
 assert.notEqual(source,read('voice-worker.js'));vm.runInNewContext(source,workerEnv);
 await workerEnv.self.onmessage({data:{type:'load'}});assert.equal(replies.at(-1).type,'ready');
 await workerEnv.self.onmessage({data:{type:'audio',serial:7,audio:new Float32Array(48000)}});
 assert.equal(replies.at(-1).type,'result');assert.equal(replies.at(-1).serial,7);assert.equal(requests[0].length,48000);assert.equal(requests[0].opts.language,'romanian');
 await workerEnv.self.onmessage({data:{type:'audio',serial:8,audio:new Float32Array(10)}});assert.equal(replies.at(-1).type,'error');
 console.log('PASS synthetic capture -> worker boundary -> stanza transitions, silence/fault reporting and worklet sample rates; real ASR not tested.');
}
main().catch(e=>{console.error(e);process.exitCode=1});
