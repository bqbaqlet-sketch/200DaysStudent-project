import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const file=path.join(root,fs.readdirSync(root).find(name=>name!=='index.html'&&name.endsWith('.html')));
const folder=path.join(root,'assets/characters/campus-crowd');
const original=fs.readFileSync(file,'utf8'),nl=original.includes('\r\n')?'\r\n':'\n';
const begin='// BEGIN CAMPUS_CROWD',end='// END CAMPUS_CROWD';
const {talk}=JSON.parse(fs.readFileSync(path.join(folder,'crowd-motion.json'),'utf8'));
const block=[begin,'const campusCrowdAssets='+fs.readFileSync(path.join(folder,'crowd-assets.json'),'utf8').trim()+';',
 'const campusCrowdMotion='+JSON.stringify({talk})+';',
 fs.readFileSync(path.join(folder,'crowd-runtime.js'),'utf8').trim(),end].join('\n').replace(/\r?\n/g,nl);
let html=original;
function add(anchor,extra){
 const insertion=anchor+nl+extra;
 if(html.includes(insertion))return;
 if(html.split(anchor).length!==2)throw Error('Expected one instance of '+anchor);
 html=html.replace(anchor,()=>insertion);
}
if(html.includes(begin)){
 const first=html.indexOf(begin),last=html.indexOf(end,first);
 if(last<0)throw Error('Campus crowd block is incomplete');
 html=html.slice(0,first)+block+html.slice(last+end.length);
}else add("const isCollegeInterior=id=>id==='college1'||id==='college2';",block);
if(!html.includes(' installCampusCrowd(activeWorld,id);')){
 add(' currentLocation=id;activeWorld=locations[id];busTransit?.attach(activeWorld,id);',' installCampusCrowd(activeWorld,id);');
}
add('installCollegeCollision(locations.college);',"installCampusCrowd(locations.college,'college');");
new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
if(html!==original)fs.writeFileSync(file,html);
console.log('Campus crowd synchronized');
