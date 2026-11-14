import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import {embedFittedEyes} from './lib/embed-fitted-eyes.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),folder=path.join(root,'assets/characters/kira'),file=path.join(root,fs.readdirSync(root).find(f=>f!=='index.html'&&f.endsWith('.html')));
let html=fs.readFileSync(file,'utf8');const newline=html.includes('\r\n')?'\r\n':'\n',begin='// BEGIN KIRA_108',end='// END KIRA_108';
const block=[begin,'const kiraAsset='+fs.readFileSync(path.join(folder,'kira-asset.json'),'utf8').trim()+';','const kiraEyes='+fs.readFileSync(path.join(folder,'eye-profile.json'),'utf8').trim()+';',fs.readFileSync(path.join(folder,'kira-runtime.js'),'utf8').trim(),end,''].join('\n').replace(/\r?\n/g,newline);
if(html.includes(begin)){const a=html.indexOf(begin),b=html.indexOf(end,a);if(b<a)throw Error('Missing Kira block end');html=html.slice(0,a)+block+html.slice(b+end.length).replace(/^\r?\n/,'');}
else{const anchor='function buildCollegeEntranceInterior(){';if(html.split(anchor).length!==2)throw Error('Missing college builder');html=html.replace(anchor,block+newline+anchor);}
if(!html.includes('kira108=buildKiraRoutine(')){
 const replace=(from,to)=>{if(html.split(from).length!==2)throw Error('Ambiguous Kira scene hook: '+from.slice(0,80));html=html.replace(from,to);};
 replace('misha108,frontStudent108,student108Seats,classroom108Crossing','misha108,frontStudent108,kira108,student108Seats,classroom108Crossing');
 replace('{id:FRONT_STUDENT.id,...FRONT_STUDENT.seat}','{id:FRONT_STUDENT.id,...FRONT_STUDENT.seat},'+newline+'    {id:KIRA.id,...KIRA.seat}');
 replace('const [dimaSeat,sanyaSeat,alexeySeat,mishaSeat,frontSeat]=seats;','const [dimaSeat,sanyaSeat,alexeySeat,mishaSeat,frontSeat,kiraSeat]=seats;');
 replace("   student108.name='Дима';","   kira108=buildKiraRoutine(studentAnchor,kiraSeat.chair,classroom108Crossing,door108X,door108Z,misha108);"+newline+"   student108.name='Дима';");
 replace('[student108,sanya108,alexey108,misha108,frontStudent108])student.root.userData','[student108,sanya108,alexey108,misha108,frontStudent108,kira108])student.root.userData');
 // Always update the dependency after Misha, regardless of the sorted clock schedules.
 replace('  for(const actor of arrivals)actor.update(clockElapsedMs,player,sync);','  for(const actor of arrivals)actor.update(clockElapsedMs,player,sync);'+newline+'  kira108.update(clockElapsedMs,player,sync);');
 replace('sanya108,alexey108,misha108,frontStudent108,student108Seats,teacher110','sanya108,alexey108,misha108,frontStudent108,kira108,student108Seats,teacher110');
}
html=embedFittedEyes(html,newline);
new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);fs.writeFileSync(file,html);console.log('Updated Kira, fitted eyes, paired chair and Misha arrival dependency');
