'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const code=fs.readFileSync('web/voice.js','utf8');
async function main(){
 let permissionResolve,worker,stopped=0,contexts=0,transcripts=[],recognizer;
 const track={stop(){stopped++}},stream={getTracks:()=>[track],getAudioTracks:()=>[track]};
 const connectable=()=>({connect(){},disconnect(){}});
 class AudioContext{
  constructor(){contexts++;this.destination={};this.sampleRate=48000}
  resume(){return Promise.resolve()}
  close(){contexts--;return Promise.resolve()}
  createMediaStreamSource(){return connectable()}
  createGain(){return {...connectable(),gain:{value:1}}}
  createScriptProcessor(){return connectable()}
 }
 class Worker{constructor(){worker=this}postMessage(m){this.last=m}terminate(){this.terminated=true}}
 class SpeechRecognition{constructor(){recognizer=this}start(){this.onstart()}abort(){this.aborted=true}}
 const sandbox={document:{currentScript:{src:'https://example.test/voice.js?v=098'},hidden:false},URL,Worker,WebAssembly,AudioContext,SpeechRecognition,navigator:{mediaDevices:{getUserMedia:()=>new Promise(r=>permissionResolve=r)}},setTimeout:()=>1,clearTimeout(){}};
 vm.runInNewContext(code,sandbox);
 const voice=sandbox.RVoice.create({transcript:(t,m)=>transcripts.push([t,m.final])});
 const flush=()=>new Promise(r=>setImmediate(r));
 const starting=voice.startLocal();assert.equal(voice.phase,'starting');permissionResolve(stream);await flush();
 assert.equal(voice.phase,'preparing');assert.equal(worker.last.type,'load');
 worker.onmessage({data:{type:'ready'}});await starting;assert.equal(voice.phase,'listening');
 assert.equal(contexts,1);voice.stop();assert.equal(stopped,1);assert.equal(contexts,0);
 voice.startBrowser();assert.equal(voice.phase,'listening');assert.equal(worker.terminated,true);
 const event=final=>{const x=[{transcript:'o strofă de test'}];x.isFinal=final;recognizer.onresult({results:[x],resultIndex:0})};
 event(false);event(true);event(true);assert.deepEqual(transcripts,[['o strofă de test',false],['o strofă de test',true]]);
 voice.stop();assert.ok(recognizer.aborted);
 const cancelled=voice.startLocal();permissionResolve(stream);await flush();assert.equal(voice.phase,'preparing');
 voice.stop();await cancelled;assert.equal(worker.terminated,true);assert.equal(stopped,2);assert.equal(contexts,0);
 const pending=voice.startLocal();voice.stop();permissionResolve(stream);await pending;assert.equal(stopped,3);assert.equal(contexts,0);
 voice.close();console.log('PASS one-tap local voice, permission cancellation, browser interim/final and microphone release');
}
main().catch(e=>{console.error(e);process.exitCode=1});
