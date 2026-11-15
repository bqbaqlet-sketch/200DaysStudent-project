import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import {embedFittedEyes} from './lib/embed-fitted-eyes.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),folder=path.join(root,'assets/characters/andrey'),file=path.join(root,fs.readdirSync(root).find(f=>f!=='index.html'&&f.endsWith('.html')));
let html=fs.readFileSync(file,'utf8');const nl=html.includes('\r\n')?'\r\n':'\n',begin='// BEGIN ANDREY_108',end='// END ANDREY_108';
const block=[begin,'const andreyAsset='+fs.readFileSync(path.join(folder,'andrey-asset.json'),'utf8').trim()+';','const andreyEyes='+fs.readFileSync(path.join(folder,'eye-profile.json'),'utf8').trim()+';',fs.readFileSync(path.join(folder,'andrey-runtime.js'),'utf8').trim(),end,''].join('\n').replace(/\r?\n/g,nl);
if(html.includes(begin)){const a=html.indexOf(begin),b=html.indexOf(end,a);if(b<a)throw Error('Missing Andrey block end');html=html.slice(0,a)+block+html.slice(b+end.length).replace(/^\r?\n/,'');}
else{const anchor='function buildCollegeEntranceInterior(){';if(html.split(anchor).length!==2)throw Error('Missing college builder');html=html.replace(anchor,block+nl+anchor);}
if(!html.includes('andrey108=buildAndreyRoutine(')){
 const replace=(from,to)=>{if(html.split(from).length!==2)throw Error('Ambiguous Andrey hook: '+from.slice(0,80));html=html.replace(from,to);};
 replace('boris108,student108Seats,classroom108Crossing','boris108,andrey108,student108Seats,classroom108Crossing');
 replace('{id:BORIS.id,...BORIS.seat}','{id:BORIS.id,...BORIS.seat},'+nl+'    {id:ANDREY.id,...ANDREY.seat}');
 replace('evaSeat,borisSeat]=seats;','evaSeat,borisSeat,andreySeat]=seats;');
 replace("   student108.name='Дима';","   andrey108=buildAndreyRoutine(studentAnchor,andreySeat.chair,classroom108Crossing,door108X,door108Z);"+nl+"   student108.name='Дима';");
 replace('eva108,boris108])student.root.userData','eva108,boris108,andrey108])student.root.userData');
 replace('masha108,boris108,nvp110','masha108,boris108,andrey108,nvp110');
 replace('boris108,student108Seats,teacher110','boris108,andrey108,student108Seats,teacher110');
}
if(!html.includes('world.andrey108,world.boris108'))html=html.replace('world.boris108,world.eva108','world.andrey108,world.boris108,world.eva108');
html=embedFittedEyes(html,nl);new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
for(let attempt=0;;attempt++){
 try{fs.writeFileSync(file,html);break;}
 catch(error){if(!['EBUSY','EPERM'].includes(error.code)||attempt>=9)throw error;await new Promise(resolve=>setTimeout(resolve,500));}
}
console.log('Updated Andrey, 1.77 m, beside Alexey');
