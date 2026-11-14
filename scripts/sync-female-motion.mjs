import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),file=path.join(root,fs.readdirSync(root).find(f=>f!=='index.html'&&f.endsWith('.html')));
let html=fs.readFileSync(file,'utf8');const nl=html.includes('\r\n')?'\r\n':'\n';
function embed(begin,end,source,anchor){
 const block=[begin,source.trim(),end,''].join('\n').replace(/\r?\n/g,nl);
 if(html.includes(begin)){const a=html.indexOf(begin),b=html.indexOf(end,a);if(b<a)throw Error('Missing '+end);html=html.slice(0,a)+block+html.slice(b+end.length).replace(/^\r?\n/,'');}
 else{if(html.split(anchor).length!==2)throw Error('Ambiguous motion anchor');html=html.replace(anchor,block+nl+anchor);}
}
embed('// BEGIN FEMALE_MOTION','// END FEMALE_MOTION',fs.readFileSync(path.join(root,'assets/characters/shared/female-motion.js'),'utf8'),'function buildClassroomCharacter(');
const larisa=fs.readFileSync(path.join(root,'assets/characters/larisa/larisa-runtime.js'),'utf8');
if(!html.includes('// BEGIN LARISA_ROUTINE')){const a=html.indexOf('function buildDirector110Routine('),b=html.indexOf('// BEGIN NVP_TEACHER',a);if(a<0||b<a)throw Error('Missing Larisa routine');html=html.slice(0,a)+'// BEGIN LARISA_ROUTINE'+nl+larisa.trim().replace(/\r?\n/g,nl)+nl+'// END LARISA_ROUTINE'+nl+nl+html.slice(b);}
else embed('// BEGIN LARISA_ROUTINE','// END LARISA_ROUTINE',larisa,'// BEGIN NVP_TEACHER');
new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);fs.writeFileSync(file,html);
// Their own editable runtimes remain authoritative for subsequent preparation.
await import('./sync-kira.mjs');await import('./sync-irina.mjs');await import('./prepare-mom.mjs');
console.log('Updated female motion for Kira, Ksyusha, mom, Irina and Larisa');
