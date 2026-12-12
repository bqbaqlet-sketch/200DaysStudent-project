import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const folder=path.join(root,'assets/characters/subject-teachers');
const file=path.join(root,fs.readdirSync(root).find(name=>name!=='index.html'&&name.endsWith('.html')));
const source=fs.readFileSync(file,'utf8'),nl=source.includes('\r\n')?'\r\n':'\n';
const begin='// BEGIN SUBJECT_TEACHERS_110',end='// END SUBJECT_TEACHERS_110';
const model=id=>'const '+id+'Asset='+fs.readFileSync(path.join(folder,id+'.json'),'utf8').trim()+';';
const code=[begin,model('lyubov'),model('polina'),fs.readFileSync(path.join(folder,'routines.js'),'utf8').trim(),end].join('\n').replace(/\r?\n/g,nl);
const anchor='// END ELENA_110';
let html;
if(source.includes(begin)){
 const a=source.indexOf(begin),b=source.indexOf(end,a);
 if(b<a||a!==source.lastIndexOf(begin))throw Error('Invalid teacher section');
 html=source.slice(0,a)+code+source.slice(b+end.length);
}else{
 if(!source.includes(anchor))throw Error('Missing staff room routine');
 html=source.replace(anchor,()=>anchor+nl+nl+code);
}
new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
if(html!==source)fs.writeFileSync(file,html);
console.log('Room 110 | Lyubov and Polina | '+(html===source?'up to date':'updated'));
