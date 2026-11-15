import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),folder=path.join(root,'assets/characters/vlad'),file=path.join(root,fs.readdirSync(root).find(f=>f!=='index.html'&&f.endsWith('.html')));
let html=fs.readFileSync(file,'utf8');const nl=html.includes('\r\n')?'\r\n':'\n',begin='// BEGIN VLAD_108',end='// END VLAD_108';
const block=[begin,'const vladAsset='+fs.readFileSync(path.join(folder,'vlad-asset.json'),'utf8').trim()+';','const vladEyes='+fs.readFileSync(path.join(folder,'eye-profile.json'),'utf8').trim()+';',fs.readFileSync(path.join(folder,'vlad-runtime.js'),'utf8').trim(),end,''].join('\n').replace(/\r?\n/g,nl);
if(html.includes(begin)){const a=html.indexOf(begin),b=html.indexOf(end,a);if(b<a)throw Error('Missing Vlad block end');html=html.slice(0,a)+block+html.slice(b+end.length).replace(/^\r?\n/,'');}
else{const anchor='function buildCollegeEntranceInterior(){';if(html.split(anchor).length!==2)throw Error('Missing college builder');html=html.replace(anchor,block+nl+anchor);}
if(!html.includes('vlad108=buildVladRoutine(')){
 const replace=(from,to)=>{if(html.split(from).length!==2)throw Error('Ambiguous Vlad hook: '+from);html=html.replace(from,to);};
 replace('denis108,student108Seats,classroom108Crossing','denis108,vlad108,student108Seats,classroom108Crossing');
 replace('{id:DENIS.id,...DENIS.seat}','{id:DENIS.id,...DENIS.seat},'+nl+'    {id:VLAD.id,...VLAD.seat}');
 replace('alanSeat,denisSeat]=seats;','alanSeat,denisSeat,vladSeat]=seats;');
 replace("   student108.name='Дима';","   vlad108=buildVladRoutine(studentAnchor,vladSeat.chair,classroom108Crossing,door108X,door108Z);"+nl+"   student108.name='Дима';");
 replace('alan108,denis108])student.root.userData','alan108,denis108,vlad108])student.root.userData');
 replace('andrey108,denis108,elena110,nvp110','andrey108,denis108,vlad108,elena110,nvp110');
 replace('denis108,student108Seats,teacher110','denis108,vlad108,student108Seats,teacher110');
}
if(!html.includes('world.vlad108,world.elena110'))html=html.replace('world.elena110,world.denis108','world.vlad108,world.elena110,world.denis108');
new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);fs.writeFileSync(file,html);console.log('Updated Vlad, 1.84 m, beside Dima in classroom 108');
