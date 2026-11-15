import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import {embedFittedEyes} from './lib/embed-fitted-eyes.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),folder=path.join(root,'assets/characters/alan'),file=path.join(root,fs.readdirSync(root).find(f=>f!=='index.html'&&f.endsWith('.html')));
let html=fs.readFileSync(file,'utf8');const nl=html.includes('\r\n')?'\r\n':'\n';
const oldRadius="const radius=other.userData.routinePhase==='seated'?.53:.64;",newRadius="const radius=(other.userData.routinePhase==='seated'||root.userData.chairManeuver||other.userData.chairManeuver) ? .53 : .64;";
html=html.replace(oldRadius,newRadius);if(!html.includes(newRadius))throw Error('Missing chair traffic rule');
if(!html.includes('root.userData.chairManeuver=next>=')){
 const anchor='  let nextPose=sequence.sample(next,seated);waitReason=null;';
 if(html.split(anchor).length!==2)throw Error('Missing scheduled routine pose');
 html=html.replace(anchor,anchor+nl+'  root.userData.chairManeuver=next>=clearAt&&next<duration&&Math.hypot(nextPose.x-seated.x,nextPose.z-seated.z)<1.10;');
}
function embed(id,body){const begin='// BEGIN '+id,end='// END '+id,block=[begin,body.trim(),end,''].join('\n').replace(/\r?\n/g,nl);if(html.includes(begin)){const a=html.indexOf(begin),b=html.indexOf(end,a);if(b<a)throw Error('Missing end '+id);html=html.slice(0,a)+block+html.slice(b+end.length).replace(/^\r?\n/,'');}else{const anchor='function buildCollegeEntranceInterior(){';if(html.split(anchor).length!==2)throw Error('Missing college builder');html=html.replace(anchor,block+nl+anchor);}}
embed('STUDENT_ARRIVAL_DEPENDENCY',fs.readFileSync(path.join(root,'assets/characters/shared/student-arrival-dependency.js'),'utf8'));
for(const [name,id]of [['andrey','ANDREY_108'],['boris','BORIS_108'],['alan','ALAN_108']]){const dir=path.join(root,'assets/characters',name);embed(id,'const '+name+'Asset='+fs.readFileSync(path.join(dir,name+'-asset.json'),'utf8').trim()+';\nconst '+name+'Eyes='+fs.readFileSync(path.join(dir,'eye-profile.json'),'utf8').trim()+';\n'+fs.readFileSync(path.join(dir,name+'-runtime.js'),'utf8'));}
if(!html.includes('alan108=buildAlanRoutine(')){
 const replace=(from,to)=>{if(html.split(from).length!==2)throw Error('Ambiguous Alan hook: '+from.slice(0,90));html=html.replace(from,to);};
 replace('andrey108,student108Seats,classroom108Crossing','andrey108,alan108,student108Seats,classroom108Crossing');
 replace('{id:ANDREY.id,...ANDREY.seat}','{id:ANDREY.id,...ANDREY.seat},'+nl+'    {id:ALAN.id,...ALAN.seat}');
 replace('borisSeat,andreySeat]=seats;','borisSeat,andreySeat,alanSeat]=seats;');
 replace('   boris108=buildBorisRoutine(studentAnchor,borisSeat.chair,classroom108Crossing,door108X,door108Z);'+nl,'');
 replace("   student108.name='Дима';","   alan108=buildAlanRoutine(studentAnchor,alanSeat.chair,classroom108Crossing,door108X,door108Z,andrey108);"+nl+"   boris108=buildBorisRoutine(studentAnchor,borisSeat.chair,classroom108Crossing,door108X,door108Z,alan108);"+nl+"   student108.name='Дима';");
 replace('boris108,andrey108])student.root.userData','boris108,andrey108,alan108])student.root.userData');
 replace('masha108,boris108,andrey108,nvp110','masha108,andrey108,nvp110');
 replace('  eva108.update(clockElapsedMs,player,sync);','  eva108.update(clockElapsedMs,player,sync);'+nl+'  alan108.update(clockElapsedMs,player,sync);'+nl+'  boris108.update(clockElapsedMs,player,sync);');
 replace('andrey108,student108Seats,teacher110','andrey108,alan108,student108Seats,teacher110');
}
if(!html.includes('world.alan108,world.andrey108'))html=html.replace('world.andrey108,world.boris108','world.alan108,world.andrey108,world.boris108');
html=embedFittedEyes(html,nl);new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
for(let attempt=0;;attempt++){try{fs.writeFileSync(file,html);break;}catch(error){if(!['EBUSY','EPERM'].includes(error.code)||attempt>=9)throw error;await new Promise(resolve=>setTimeout(resolve,500));}}
console.log('Updated Alan, 1.80 m, beside Boris; sequential seating after Andrey');
