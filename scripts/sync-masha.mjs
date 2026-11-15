import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import {embedFittedEyes} from './lib/embed-fitted-eyes.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),folder=path.join(root,'assets/characters/masha'),file=path.join(root,fs.readdirSync(root).find(f=>f!=='index.html'&&f.endsWith('.html')));
let html=fs.readFileSync(file,'utf8');const nl=html.includes('\r\n')?'\r\n':'\n',begin='// BEGIN MASHA_108',end='// END MASHA_108';
const block=[begin,'const mashaAsset='+fs.readFileSync(path.join(folder,'masha-asset.json'),'utf8').trim()+';','const mashaEyes='+fs.readFileSync(path.join(folder,'eye-profile.json'),'utf8').trim()+';',fs.readFileSync(path.join(folder,'masha-runtime.js'),'utf8').trim(),end,''].join('\n').replace(/\r?\n/g,nl);
if(html.includes(begin)){const a=html.indexOf(begin),b=html.indexOf(end,a);if(b<a)throw Error('Missing Masha block end');html=html.slice(0,a)+block+html.slice(b+end.length).replace(/^\r?\n/,'');}
else{const anchor='function buildCollegeEntranceInterior(){';if(html.split(anchor).length!==2)throw Error('Missing college builder');html=html.replace(anchor,block+nl+anchor);}
if(!html.includes('masha108=buildMashaRoutine(')){
 const replace=(from,to)=>{if(html.split(from).length!==2)throw Error('Ambiguous Masha hook: '+from.slice(0,80));html=html.replace(from,to);};
 replace('valya108,student108Seats,classroom108Crossing','valya108,masha108,student108Seats,classroom108Crossing');
 replace('{id:VALYA.id,...VALYA.seat}','{id:VALYA.id,...VALYA.seat},'+nl+'    {id:MASHA.id,...MASHA.seat}');
 replace('const [dimaSeat,sanyaSeat,alexeySeat,mishaSeat,frontSeat,kiraSeat,ksyushaSeat,sonyaSeat,valyaSeat]=seats;','const [dimaSeat,sanyaSeat,alexeySeat,mishaSeat,frontSeat,kiraSeat,ksyushaSeat,sonyaSeat,valyaSeat,mashaSeat]=seats;');
 replace("   student108.name='Дима';","   masha108=buildMashaRoutine(studentAnchor,mashaSeat.chair,classroom108Crossing,door108X,door108Z);"+nl+"   student108.name='Дима';");
 replace('sonya108,valya108])student.root.userData','sonya108,valya108,masha108])student.root.userData');
 replace('sonya108,valya108,nvp110','sonya108,valya108,masha108,nvp110');
 replace('valya108,student108Seats,teacher110','valya108,masha108,student108Seats,teacher110');
}
if(!html.includes('world.masha108,world.valya108'))html=html.replace('world.valya108,world.sonya108','world.masha108,world.valya108,world.sonya108');
html=embedFittedEyes(html,nl);new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);fs.writeFileSync(file,html);console.log('Updated Masha, 1.68 m, beside Valya');
