import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import {embedFittedEyes} from './lib/embed-fitted-eyes.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),folder=path.join(root,'assets/characters/sonya'),file=path.join(root,fs.readdirSync(root).find(f=>f!=='index.html'&&f.endsWith('.html')));
let html=fs.readFileSync(file,'utf8');const nl=html.includes('\r\n')?'\r\n':'\n',begin='// BEGIN SONYA_108',end='// END SONYA_108';
const block=[begin,'const sonyaAsset='+fs.readFileSync(path.join(folder,'sonya-asset.json'),'utf8').trim()+';','const sonyaEyes='+fs.readFileSync(path.join(folder,'eye-profile.json'),'utf8').trim()+';',fs.readFileSync(path.join(folder,'sonya-runtime.js'),'utf8').trim(),end,''].join('\n').replace(/\r?\n/g,nl);
if(html.includes(begin)){const a=html.indexOf(begin),b=html.indexOf(end,a);if(b<a)throw Error('Missing Sonya block end');html=html.slice(0,a)+block+html.slice(b+end.length).replace(/^\r?\n/,'');}
else{const anchor='function buildCollegeEntranceInterior(){';if(html.split(anchor).length!==2)throw Error('Missing college builder');html=html.replace(anchor,block+nl+anchor);}
if(!html.includes('sonya108=buildSonyaRoutine(')){
 const replace=(from,to)=>{if(html.split(from).length!==2)throw Error('Ambiguous Sonya hook: '+from.slice(0,80));html=html.replace(from,to);};
 replace('ksyusha108,student108Seats,classroom108Crossing','ksyusha108,sonya108,student108Seats,classroom108Crossing');
 replace('{id:KSYUSHA.id,...KSYUSHA.seat}','{id:KSYUSHA.id,...KSYUSHA.seat},'+nl+'    {id:SONYA.id,...SONYA.seat}');
 replace('const [dimaSeat,sanyaSeat,alexeySeat,mishaSeat,frontSeat,kiraSeat,ksyushaSeat]=seats;','const [dimaSeat,sanyaSeat,alexeySeat,mishaSeat,frontSeat,kiraSeat,ksyushaSeat,sonyaSeat]=seats;');
 replace("   student108.name='Дима';","   sonya108=buildSonyaRoutine(studentAnchor,sonyaSeat.chair,classroom108Crossing,door108X,door108Z);"+nl+"   student108.name='Дима';");
 replace('frontStudent108,kira108,ksyusha108])student.root.userData','frontStudent108,kira108,ksyusha108,sonya108])student.root.userData');
 replace('frontStudent108,ksyusha108,nvp110','frontStudent108,ksyusha108,sonya108,nvp110');
 replace('ksyusha108,student108Seats,teacher110','ksyusha108,sonya108,student108Seats,teacher110');
}
// Keep her positional footsteps when this character is prepared independently.
if(!html.includes('world.sonya108,world.frontStudent108'))html=html.replace('world.frontStudent108,world.misha108','world.sonya108,world.frontStudent108,world.misha108');
html=embedFittedEyes(html,nl);new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);fs.writeFileSync(file,html);console.log('Updated Sonya, 1.64 m, at the desk behind Ksyusha');
