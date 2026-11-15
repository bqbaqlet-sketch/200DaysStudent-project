import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import {embedFittedEyes} from './lib/embed-fitted-eyes.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),folder=path.join(root,'assets/characters/valya'),file=path.join(root,fs.readdirSync(root).find(f=>f!=='index.html'&&f.endsWith('.html')));
let html=fs.readFileSync(file,'utf8');const nl=html.includes('\r\n')?'\r\n':'\n',begin='// BEGIN VALYA_108',end='// END VALYA_108';
const block=[begin,'const valyaAsset='+fs.readFileSync(path.join(folder,'valya-asset.json'),'utf8').trim()+';','const valyaEyes='+fs.readFileSync(path.join(folder,'eye-profile.json'),'utf8').trim()+';',fs.readFileSync(path.join(folder,'valya-runtime.js'),'utf8').trim(),end,''].join('\n').replace(/\r?\n/g,nl);
if(html.includes(begin)){const a=html.indexOf(begin),b=html.indexOf(end,a);if(b<a)throw Error('Missing Valya block end');html=html.slice(0,a)+block+html.slice(b+end.length).replace(/^\r?\n/,'');}
else{const anchor='function buildCollegeEntranceInterior(){';if(html.split(anchor).length!==2)throw Error('Missing college builder');html=html.replace(anchor,block+nl+anchor);}
if(!html.includes('valya108=buildValyaRoutine(')){
 const replace=(from,to)=>{if(html.split(from).length!==2)throw Error('Ambiguous Valya hook: '+from.slice(0,80));html=html.replace(from,to);};
 replace('sonya108,student108Seats,classroom108Crossing','sonya108,valya108,student108Seats,classroom108Crossing');
 replace('{id:SONYA.id,...SONYA.seat}','{id:SONYA.id,...SONYA.seat},'+nl+'    {id:VALYA.id,...VALYA.seat}');
 replace('const [dimaSeat,sanyaSeat,alexeySeat,mishaSeat,frontSeat,kiraSeat,ksyushaSeat,sonyaSeat]=seats;','const [dimaSeat,sanyaSeat,alexeySeat,mishaSeat,frontSeat,kiraSeat,ksyushaSeat,sonyaSeat,valyaSeat]=seats;');
 replace("   student108.name='Дима';","   valya108=buildValyaRoutine(studentAnchor,valyaSeat.chair,classroom108Crossing,door108X,door108Z);"+nl+"   student108.name='Дима';");
 replace('ksyusha108,sonya108])student.root.userData','ksyusha108,sonya108,valya108])student.root.userData');
 replace('ksyusha108,sonya108,nvp110','ksyusha108,sonya108,valya108,nvp110');
 replace('sonya108,student108Seats,teacher110','sonya108,valya108,student108Seats,teacher110');
}
if(!html.includes('world.valya108,world.sonya108'))html=html.replace('world.sonya108,world.frontStudent108','world.valya108,world.sonya108,world.frontStudent108');
html=embedFittedEyes(html,nl);new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);fs.writeFileSync(file,html);console.log('Updated Valya, 1.67 m, at the desk behind Sonya');
