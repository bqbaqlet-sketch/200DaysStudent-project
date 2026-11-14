import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import {embedFittedEyes} from './lib/embed-fitted-eyes.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),folder=path.join(root,'assets/characters/ksyusha'),file=path.join(root,fs.readdirSync(root).find(f=>f!=='index.html'&&f.endsWith('.html')));
let html=fs.readFileSync(file,'utf8');const nl=html.includes('\r\n')?'\r\n':'\n',begin='// BEGIN KSYUSHA_108',end='// END KSYUSHA_108';
const block=[begin,'const ksyushaAsset='+fs.readFileSync(path.join(folder,'ksyusha-asset.json'),'utf8').trim()+';','const ksyushaEyes='+fs.readFileSync(path.join(folder,'eye-profile.json'),'utf8').trim()+';',fs.readFileSync(path.join(folder,'ksyusha-runtime.js'),'utf8').trim(),end,''].join('\n').replace(/\r?\n/g,nl);
if(html.includes(begin)){const a=html.indexOf(begin),b=html.indexOf(end,a);if(b<a)throw Error('Missing Ksyusha block end');html=html.slice(0,a)+block+html.slice(b+end.length).replace(/^\r?\n/,'');}
else{const anchor='function buildCollegeEntranceInterior(){';if(html.split(anchor).length!==2)throw Error('Missing college builder');html=html.replace(anchor,block+nl+anchor);}
if(!html.includes('ksyusha108=buildKsyushaRoutine(')){
 const replace=(from,to)=>{if(html.split(from).length!==2)throw Error('Ambiguous Ksyusha hook: '+from.slice(0,80));html=html.replace(from,to);};
 replace('frontStudent108,kira108,student108Seats,classroom108Crossing','frontStudent108,kira108,ksyusha108,student108Seats,classroom108Crossing');
 replace('{id:KIRA.id,...KIRA.seat}','{id:KIRA.id,...KIRA.seat},'+nl+'    {id:KSYUSHA.id,...KSYUSHA.seat}');
 replace('const [dimaSeat,sanyaSeat,alexeySeat,mishaSeat,frontSeat,kiraSeat]=seats;','const [dimaSeat,sanyaSeat,alexeySeat,mishaSeat,frontSeat,kiraSeat,ksyushaSeat]=seats;');
 replace("   student108.name='Дима';","   ksyusha108=buildKsyushaRoutine(studentAnchor,ksyushaSeat.chair,classroom108Crossing,door108X,door108Z);"+nl+"   student108.name='Дима';");
 replace('[student108,sanya108,alexey108,misha108,frontStudent108,kira108])student.root.userData','[student108,sanya108,alexey108,misha108,frontStudent108,kira108,ksyusha108])student.root.userData');
 replace('[student108,alexey108,sanya108,misha108,frontStudent108,nvp110','[student108,alexey108,sanya108,misha108,frontStudent108,ksyusha108,nvp110');
 replace('misha108,frontStudent108,kira108,student108Seats,teacher110','misha108,frontStudent108,kira108,ksyusha108,student108Seats,teacher110');
}
html=embedFittedEyes(html,nl);new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);fs.writeFileSync(file,html);console.log('Updated Ksyusha and the desk behind Misha');
