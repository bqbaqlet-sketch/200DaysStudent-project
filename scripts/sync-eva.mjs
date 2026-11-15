import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import {embedFittedEyes} from './lib/embed-fitted-eyes.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),folder=path.join(root,'assets/characters/eva'),file=path.join(root,fs.readdirSync(root).find(f=>f!=='index.html'&&f.endsWith('.html')));
let html=fs.readFileSync(file,'utf8');const nl=html.includes('\r\n')?'\r\n':'\n',begin='// BEGIN EVA_108',end='// END EVA_108';
const block=[begin,'const evaAsset='+fs.readFileSync(path.join(folder,'eva-asset.json'),'utf8').trim()+';','const evaEyes='+fs.readFileSync(path.join(folder,'eye-profile.json'),'utf8').trim()+';',fs.readFileSync(path.join(folder,'eva-runtime.js'),'utf8').trim(),end,''].join('\n').replace(/\r?\n/g,nl);
if(html.includes(begin)){const a=html.indexOf(begin),b=html.indexOf(end,a);if(b<a)throw Error('Missing Eva block end');html=html.slice(0,a)+block+html.slice(b+end.length).replace(/^\r?\n/,'');}
else{const anchor='function buildCollegeEntranceInterior(){';if(html.split(anchor).length!==2)throw Error('Missing college builder');html=html.replace(anchor,block+nl+anchor);}
if(!html.includes('eva108=buildEvaRoutine(')){
 const replace=(from,to)=>{if(html.split(from).length!==2)throw Error('Ambiguous Eva hook: '+from.slice(0,80));html=html.replace(from,to);};
 replace('masha108,student108Seats,classroom108Crossing','masha108,eva108,student108Seats,classroom108Crossing');
 replace('{id:MASHA.id,...MASHA.seat}','{id:MASHA.id,...MASHA.seat},'+nl+'    {id:EVA.id,...EVA.seat}');
 replace('const [dimaSeat,sanyaSeat,alexeySeat,mishaSeat,frontSeat,kiraSeat,ksyushaSeat,sonyaSeat,valyaSeat,mashaSeat]=seats;','const [dimaSeat,sanyaSeat,alexeySeat,mishaSeat,frontSeat,kiraSeat,ksyushaSeat,sonyaSeat,valyaSeat,mashaSeat,evaSeat]=seats;');
 replace("   student108.name='Дима';","   eva108=buildEvaRoutine(studentAnchor,evaSeat.chair,classroom108Crossing,door108X,door108Z,ksyusha108);"+nl+"   student108.name='Дима';");
 replace('valya108,masha108])student.root.userData','valya108,masha108,eva108])student.root.userData');
 replace('  kira108.update(clockElapsedMs,player,sync);','  kira108.update(clockElapsedMs,player,sync);'+nl+'  eva108.update(clockElapsedMs,player,sync);');
 replace('masha108,student108Seats,teacher110','masha108,eva108,student108Seats,teacher110');
}
if(!html.includes('world.eva108,world.masha108'))html=html.replace('world.masha108,world.valya108','world.eva108,world.masha108,world.valya108');
html=embedFittedEyes(html,nl);new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
for(let attempt=0;;attempt++){
 try{fs.writeFileSync(file,html);break;}
 catch(error){if(!['EBUSY','EPERM'].includes(error.code)||attempt>=9)throw error;await new Promise(resolve=>setTimeout(resolve,500));}
}
console.log('Updated Eva, 1.67 m, beside Ksyusha');
