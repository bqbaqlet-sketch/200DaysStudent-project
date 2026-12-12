// Non-rendering geometry tests exercise pointer handlers which also unlock
// world audio. Real decoding/output is covered by the browser audio checks.
const parameter=()=>({value:0,setValueAtTime(){},setTargetAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){},cancelScheduledValues(){}});
const node=(fields={})=>({connect(){},disconnect(){},...fields});
module.exports=class MockAudioContext{
 constructor(){this.sampleRate=8000;this.currentTime=1;this.state='running';this.destination=node();}
 createBuffer(channels,length,sampleRate=this.sampleRate){const data=Array.from({length:channels},()=>new Float32Array(length));return {length,numberOfChannels:channels,sampleRate,duration:length/sampleRate,getChannelData:index=>data[index]};}
 createBufferSource(){return node({playbackRate:parameter(),start(){},stop(){}});}
 createOscillator(){return node({frequency:parameter(),start(){},stop(){}});}
 createBiquadFilter(){return node({frequency:parameter(),Q:parameter()});}
 createGain(){return node({gain:parameter()});}
 createDelay(){return node({delayTime:parameter()});}
 createDynamicsCompressor(){return node({threshold:parameter(),knee:parameter(),ratio:parameter()});}
 createAnalyser(){return node({fftSize:1024,getFloatTimeDomainData:array=>array.fill(0)});}
 createStereoPanner(){return node({pan:parameter()});}
 resume(){return Promise.resolve();}
 decodeAudioData(){return Promise.resolve(this.createBuffer(1,1));}
};
