import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import {embedFittedEyes} from './lib/embed-fitted-eyes.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),folder=path.join(root,'assets/characters/boris'),file=path.join(root,fs.readdirSync(root).find(f=>f!=='index.html'&&f.endsWith('.html')));
let html=fs.readFileSync(file,'utf8');const nl=html.includes('\r\n')?'\r\n':'\n',begin='// BEGIN BORIS_108',end='// END BORIS_108';
const block=[begin,'const borisAsset='+fs.readFileSync(path.join(folder,'boris-asset.json'),'utf8').trim()+';','const borisEyes='+fs.readFileSync(path.join(folder,'eye-profile.json'),'utf8').trim()+';',fs.readFileSync(path.join(folder,'boris-runtime.js'),'utf8').trim(),end,''].join('\n').replace(/\r?\n/g,nl);
if(html.includes(begin)){const a=html.indexOf(begin),b=html.indexOf(end,a);if(b<a)throw Error('Missing Boris block end');html=html.slice(0,a)+block+html.slice(b+end.length).replace(/^\r?\n/,'');}
else{const anchor='function buildCollegeEntranceInterior(){';if(html.split(anchor).length!==2)throw Error('Missing college builder');html=html.replace(anchor,block+nl+anchor);}
if(!html.includes('boris108=buildBorisRoutine(')){
 const replace=(from,to)=>{if(html.split(from).length!==2)throw Error('Ambiguous Boris hook: '+from.slice(0,80));html=html.replace(from,to);};
 replace('eva108,student108Seats,classroom108Crossing','eva108,boris108,student108Seats,classroom108Crossing');
 replace('{id:EVA.id,...EVA.seat}','{id:EVA.id,...EVA.seat},'+nl+'    {id:BORIS.id,...BORIS.seat}');
 replace('mashaSeat,evaSeat]=seats;','mashaSeat,evaSeat,borisSeat]=seats;');
 replace("   student108.name='Дима';","   boris108=buildBorisRoutine(studentAnchor,borisSeat.chair,classroom108Crossing,door108X,door108Z);"+nl+"   student108.name='Дима';");
 replace('masha108,eva108])student.root.userData','masha108,eva108,boris108])student.root.userData');
 replace('sonya108,valya108,masha108,nvp110','sonya108,valya108,masha108,boris108,nvp110');
 replace('eva108,student108Seats,teacher110','eva108,boris108,student108Seats,teacher110');
}
if(!html.includes('world.boris108,world.eva108'))html=html.replace('world.eva108,world.masha108','world.boris108,world.eva108,world.masha108');
html=embedFittedEyes(html,nl);new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
for(let attempt=0;;attempt++){
 try{fs.writeFileSync(file,html);break;}
 catch(error){if(!['EBUSY','EPERM'].includes(error.code)||attempt>=9)throw error;await new Promise(resolve=>setTimeout(resolve,500));}
}
console.log('Updated Boris, 1.74 m, behind Ilya');
