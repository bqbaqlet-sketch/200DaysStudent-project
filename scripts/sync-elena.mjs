import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),folder=path.join(root,'assets/characters/elena'),file=path.join(root,fs.readdirSync(root).find(f=>f!=='index.html'&&f.endsWith('.html')));
let html=fs.readFileSync(file,'utf8');const nl=html.includes('\r\n')?'\r\n':'\n',begin='// BEGIN ELENA_110',end='// END ELENA_110';
const block=[begin,'const elenaAsset='+fs.readFileSync(path.join(folder,'elena-asset.json'),'utf8').trim()+';','const elenaEyes='+fs.readFileSync(path.join(folder,'eye-profile.json'),'utf8').trim()+';',fs.readFileSync(path.join(folder,'elena-runtime.js'),'utf8').trim(),end,''].join('\n').replace(/\r?\n/g,nl);
if(html.includes(begin)){const a=html.indexOf(begin),b=html.indexOf(end,a);if(b<a)throw Error('Missing Elena block end');html=html.slice(0,a)+block+html.slice(b+end.length).replace(/^\r?\n/,'');}
else{const anchor='function buildCollegeEntranceInterior(){';if(html.split(anchor).length!==2)throw Error('Missing college builder');html=html.replace(anchor,block+nl+anchor);}
if(!html.includes('elena110=buildElena110Routine(')){
 const replace=(from,to)=>{if(html.split(from).length!==2)throw Error('Ambiguous Elena hook: '+from);html=html.replace(from,to);};
 replace('teacher110,visitor110,director110,nvp110,room110Interaction;','teacher110,visitor110,director110,nvp110,elena110,room110Interaction;');
 replace('const movableChairs=[teacherSeat,visitorSeat,directorSeat,nvpSeat];',"const elenaSeat=conferenceChair(2.85,2.199,0,'elena-110-chair');"+nl+'  const movableChairs=[teacherSeat,visitorSeat,directorSeat,nvpSeat,elenaSeat];');
 replace("if(!movableChairs.some(chair=>chair.position.x===x))conferenceChair(x===2.50?2.68:x,2.199);","// Leave the adjacent aisle open; the spare chair is stored against the far wall."+nl+'   if(x!==2.50&&x!==3.21&&!movableChairs.some(chair=>chair.position.x===x))conferenceChair(x,2.199);');
 replace('conferenceChair(4.88,3.345,-Math.PI/2);','conferenceChair(4.88,3.345,-Math.PI/2);'+nl+'  conferenceChair(5.15,4.00,-Math.PI/2);');
 replace('nvp110=buildNvp110Routine(occupantAnchor,nvpSeat,crossing);','nvp110=buildNvp110Routine(occupantAnchor,nvpSeat,crossing);'+nl+'  elena110=buildElena110Routine(occupantAnchor,elenaSeat,crossing);');
 replace('denis108,nvp110,visitor110,teacher110].sort','denis108,elena110,nvp110,visitor110,teacher110].sort');
 replace('student108Seats,teacher110,visitor110,director110,nvp110,'+nl,'student108Seats,teacher110,visitor110,director110,nvp110,elena110,'+nl);
}
if(!html.includes('world.elena110,world.denis108'))html=html.replace('world.denis108,world.alan108','world.elena110,world.denis108,world.alan108');
new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);fs.writeFileSync(file,html);console.log('Updated Elena, curator, room 110, 1.69 m');
