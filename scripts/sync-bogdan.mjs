import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const folder=path.join(root,'assets/characters/bogdan');
const main=path.join(root,fs.readdirSync(root).find(name=>name!=='index.html'&&name.endsWith('.html')));
const original=fs.readFileSync(main,'utf8');
const newline=original.includes('\r\n')?'\r\n':'\n';
let html=original.replace(/\r\n/g,'\n');
const read=name=>fs.readFileSync(path.join(folder,name),'utf8').trim().replace(/\r\n/g,'\n');
const block=['// BEGIN BOGDAN_108',`const bogdanAsset=${read('bogdan-asset.json')};`,
 `const bogdanEyes=${read('eye-profile.json')};`,`const bogdanMotion=${read('motion.json')};`,
 read('bogdan-runtime.js'),'// END BOGDAN_108'].join('\n');

function replace(before,after){
 if(html.split(before).length!==2)throw Error('Missing or ambiguous Bogdan integration point: '+before);
 html=html.replace(before,()=>after);
}

const locomotion=fs.readFileSync(path.join(root,'assets/characters/students/student-locomotion.js'),'utf8').trim().replace(/\r\n/g,'\n');
const solver=/(?:let decodedStudentWalk=null;|const decodedStudentWalk=new WeakMap\(\);)\nfunction createStudentLocomotion\([\s\S]*?\n(?=const classroomTrafficByScene)/;
if(!solver.test(html))throw Error('Missing classroom locomotion runtime');
html=html.replace(solver,()=>locomotion+'\n');

const marker=/\/\/ BEGIN BOGDAN_108\n[\s\S]*?\n\/\/ END BOGDAN_108/;
if(marker.test(html))html=html.replace(marker,()=>block);
else replace('function buildCollegeEntranceInterior(){',block+'\n\nfunction buildCollegeEntranceInterior(){');

if(!html.includes('bogdan108=buildBogdanRoutine(')){
 replace('vlad108,student108Seats,classroom108Crossing','vlad108,bogdan108,student108Seats,classroom108Crossing');
 replace('{id:VLAD.id,...VLAD.seat}','{id:VLAD.id,...VLAD.seat},\n    {id:BOGDAN.id,...BOGDAN.seat}');
 replace('alanSeat,denisSeat,vladSeat]=seats;','alanSeat,denisSeat,vladSeat,bogdanSeat]=seats;');
 const vlad='   vlad108=buildVladRoutine(studentAnchor,vladSeat.chair,classroom108Crossing,door108X,door108Z);';
 replace(vlad,vlad+'\n   bogdan108=buildBogdanRoutine(studentAnchor,bogdanSeat.chair,classroom108Crossing,door108X,door108Z);');
 replace('denis108,vlad108])student.root.userData','denis108,vlad108,bogdan108])student.root.userData');
 replace('denis108,vlad108,elena110,nvp110','denis108,vlad108,bogdan108,elena110,nvp110');
 replace('vlad108,student108Seats,teacher110','vlad108,bogdan108,student108Seats,teacher110');
}
new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
fs.writeFileSync(main,html.replace(/\n/g,newline));
