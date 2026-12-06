import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import {createCanvas} from '@napi-rs/canvas';
import {synchronizeOutdoorSurfaces} from './lib/embed-outdoor-surfaces.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),folder=path.join(root,'assets/characters/pedestrians');
const file=path.join(root,fs.readdirSync(root).find(n=>n!=='index.html'&&n.endsWith('.html'))),original=fs.readFileSync(file,'utf8'),nl=original.includes('\r\n')?'\r\n':'\n';
// Subsequent instances need their own bones but share the first mesh and maps.
const arrays=[new Int16Array(9),new Int8Array(9),new Uint16Array(6),new Uint8Array(12),new Uint8Array([255,0,0,0,255,0,0,0,255,0,0,0]),new Uint16Array([0,1,2])],chunks=[];
for(const array of arrays){const bytes=Buffer.from(array.buffer);chunks.push(bytes);if(bytes.length%4)chunks.push(Buffer.alloc(4-bytes.length%4));}
const canvas=createCanvas(1,1);canvas.getContext('2d').fillRect(0,0,1,1);const pixel=canvas.toDataURL('image/png');
const stub={vertices:3,indexCount:3,mesh:Buffer.concat(chunks).toString('base64'),maps:{color:pixel,normal:pixel,surface:pixel}};
const begin='// BEGIN OUTDOOR_PEDESTRIANS',end='// END OUTDOOR_PEDESTRIANS',block=[begin,'const pedestrianAssets='+fs.readFileSync(path.join(folder,'pedestrian-assets.json'),'utf8').trim()+';','const pedestrianMotions='+fs.readFileSync(path.join(folder,'pedestrian-motion.json'),'utf8').trim()+';','const pedestrianRigStub='+JSON.stringify(stub)+';',fs.readFileSync(path.join(folder,'pedestrian-navigation.js'),'utf8').trim(),fs.readFileSync(path.join(folder,'pedestrian-runtime.js'),'utf8').trim(),fs.readFileSync(path.join(folder,'pedestrian-traffic.js'),'utf8').trim(),end].join('\n').replace(/\r?\n/g,nl);
let html=synchronizeOutdoorSurfaces(original,root,nl);
function add(anchor,line){if(html.includes(anchor+nl+line))return;if(html.split(anchor).length!==2)throw Error('Ambiguous hook: '+anchor);html=html.replace(anchor,()=>anchor+nl+line);}
if(html.includes(begin)){const a=html.indexOf(begin),b=html.indexOf(end,a);if(b<0)throw Error('Incomplete pedestrian block');html=html.slice(0,a)+block+html.slice(b+end.length);}else add('// END CAMPUS_CROWD',block);
add(' installCampusCrowd(activeWorld,id);',' installPedestrians(activeWorld,id);');
add("installCampusCrowd(locations.college,'college');","installPedestrians(locations.college,'college');");
// Equipment cannot collide with a passer eight metres from its pivot.
// Avoid evaluating every articulated seat for every street steering query.
add(' function blocks(x,z,feet=0){'+nl+'  for(const unit of [...units,...scenery]){','   const pivot=unit.part?.pivot;if(pivot&&(Math.abs(x-pivot.x)>8||Math.abs(z-pivot.z)>8))continue;');
new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);if(html!==original)fs.writeFileSync(file,html);
const index=path.join(root,'index.html');fs.writeFileSync(index,fs.readFileSync(index,'utf8').replace(/\?v=\d{8}-[a-z-]+/g,'?v=20261207-surface-contact'));
console.log('Outdoor pedestrians synchronized; existing interior crowds preserved.');
