import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
// Original breath/soft-palate synthesis. No downloaded recording is used.
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),rate=16000,seconds=9.6,samples=new Float32Array(rate*seconds);
let seed=9317,noise=0,low=0,phase=0,peak=0;
const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
for(let i=0;i<samples.length;i++){
 const time=i/rate,cycle=time%4.8,inhale=ease((cycle-.32)/.65)*(1-ease((cycle-2.2)/.65)),exhale=ease((cycle-3)/.38)*(1-ease((cycle-4.08)/.45));
 seed=(Math.imul(seed,1664525)+1013904223)>>>0;const white=seed/4294967295*2-1;noise+=.24*(white-noise);low+=.055*(white-low);
 const frequency=67+10*Math.sin(time*2.1)+6*Math.sin(time*.59);phase+=2*Math.PI*frequency/rate;
 const flutter=.57+.43*Math.sin(phase*.53)**2,reed=Math.tanh(2.2*Math.sin(phase)+.6*Math.sin(phase*2.01)+.24*Math.sin(phase*3.03));
 const breath=(noise-low)*.43,rumble=reed*.13*flutter;
 const value=(inhale*(breath+rumble)+exhale*(breath*.42+Math.sin(phase*.76)*.026))*.8;
 samples[i]=value;peak=Math.max(peak,Math.abs(value));
}
const bytes=Buffer.alloc(44+samples.length*2);bytes.write('RIFF');bytes.writeUInt32LE(bytes.length-8,4);bytes.write('WAVEfmt ',8);bytes.writeUInt32LE(16,16);bytes.writeUInt16LE(1,20);bytes.writeUInt16LE(1,22);bytes.writeUInt32LE(rate,24);bytes.writeUInt32LE(rate*2,28);bytes.writeUInt16LE(2,32);bytes.writeUInt16LE(16,34);bytes.write('data',36);bytes.writeUInt32LE(samples.length*2,40);
for(let i=0;i<samples.length;i++)bytes.writeInt16LE(Math.round(samples[i]/peak*.63*32767),44+i*2);
fs.writeFileSync(path.join(root,'assets/voices/mom-snore.wav'),bytes);console.log('Prepared original 9.6-second snoring loop');
