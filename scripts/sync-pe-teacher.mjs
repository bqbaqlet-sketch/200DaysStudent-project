import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const file=path.join(root,fs.readdirSync(root).find(name=>name!=='index.html'&&name.endsWith('.html')));
const folder=path.join(root,'assets/characters/pe-teacher');
const original=fs.readFileSync(file,'utf8'),nl=original.includes('\r\n')?'\r\n':'\n';
const begin='// BEGIN PE_TEACHER',end='// END PE_TEACHER';
function replaceOnce(source,anchor,replacement){
 if(source.split(anchor).length!==2)throw Error('Expected a unique '+anchor);
 return source.replace(anchor,()=>replacement);
}
let html=original;
const block=[begin,'const peTeacherAsset='+fs.readFileSync(path.join(folder,'pe-teacher-asset.json'),'utf8').trim()+';',
 fs.readFileSync(path.join(folder,'pe-teacher-runtime.js'),'utf8').trim(),end].join('\n').replace(/\r?\n/g,nl);
const first=html.indexOf(begin);
if(first>=0){
 const last=html.indexOf(end,first);
 if(last<first)throw Error('Missing PE teacher block end');
 html=html.slice(0,first)+block+html.slice(last+end.length);
}else{
 const anchor='// END MEDVEDEV_SCHEDULE';
 html=replaceOnce(html,anchor,anchor+nl+block);
}
const install=[
 'const peTeacher=createPeTeacherRoutine(locations.college);',
 'locations.college.peTeacher=peTeacher;',
 '{',
 ' const world=locations.college,previous=world.updateCharacters,hitBeforeCoach=world.dynamicHit;',
 ' world.updateCharacters=function(player=null,sync=false){',
 '  const subject=player??{x:C.position.x,z:C.position.z,feet:feetY};',
 '  peTeacher.update(clockElapsedMs,subject,sync);return previous.call(world,subject,sync);',
 ' };',
 ' world.dynamicHit=(x,z,feet)=>hitBeforeCoach?.(x,z,feet)||peTeacher.blocks(x,z,feet);',
 '}',
 'peTeacher.update(clockElapsedMs,null,true);',
].join(nl);
const at=html.indexOf(end)+end.length;
const following=html.slice(at);
if(following.startsWith(nl+'const peTeacher=createPeTeacherRoutine(')){
 const next=following.indexOf(nl+'busTransit=createBusTransit();');
 if(next<0)throw Error('Missing end of PE teacher bootstrap');
 html=html.slice(0,at)+nl+install+following.slice(next);
}else html=html.slice(0,at)+nl+install+following;
new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
if(html!==original)fs.writeFileSync(file,html);
console.log('PE teacher model and schedule synchronized');
