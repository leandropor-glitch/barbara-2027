class Capture extends AudioWorkletProcessor {
 constructor(){super();this.buffer=[];this.position=0;this.enabled=true;this.port.onmessage=e=>{this.enabled=e.data.enabled!==false};}
 process(inputs){const input=inputs[0]?.[0];if(!input||!this.enabled)return true;const step=sampleRate/16000;while(this.position<input.length){const v=input[Math.floor(this.position)]||0;this.buffer.push(Math.max(-1,Math.min(1,v)));this.position+=step;}this.position-=input.length;if(this.buffer.length>=640){const floats=this.buffer.splice(0,640),pcm=new ArrayBuffer(floats.length*2),view=new DataView(pcm);let energy=0;floats.forEach((v,i)=>{view.setInt16(i*2,v<0?v*32768:v*32767,true);energy+=v*v});this.port.postMessage({pcm,level:Math.sqrt(energy/floats.length)},[pcm]);}return true;}
}
registerProcessor('barbara-pcm',Capture);
