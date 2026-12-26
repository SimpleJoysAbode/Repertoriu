'use strict';
class Capture extends AudioWorkletProcessor{
 constructor(){super();this.step=sampleRate/16000;this.acc=0;this.sum=0;this.weight=0;this.chunk=new Float32Array(8000);this.n=0}
 process(inputs){
  const channel=inputs[0]?.[0];if(!channel)return true;
  for(const x of channel){let remain=1;while(remain>1e-8){const used=Math.min(remain,this.step-this.acc);this.sum+=x*used;this.weight+=used;this.acc+=used;remain-=used;
   if(this.acc>=this.step-1e-8){this.chunk[this.n++]=this.sum/this.weight;this.acc=this.sum=this.weight=0;if(this.n===this.chunk.length){this.port.postMessage(this.chunk,[this.chunk.buffer]);this.chunk=new Float32Array(8000);this.n=0}}}}
  return true
 }
}
registerProcessor('repertoriu-voice-capture',Capture);
