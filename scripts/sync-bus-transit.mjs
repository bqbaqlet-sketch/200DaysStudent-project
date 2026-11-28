import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const file=path.join(root,fs.readdirSync(root).find(name=>name!=='index.html'&&name.endsWith('.html')));
const original=fs.readFileSync(file,'utf8');
const newline=original.includes('\r\n')?'\r\n':'\n';
const begin='// BEGIN BUS_TRANSIT',end='// END BUS_TRANSIT';
const start=original.includes(begin)?original.indexOf(begin):original.indexOf('// МАЗ-203: общий рейс');
const finish=original.includes(end)?original.indexOf(end)+end.length:original.indexOf('const COLLEGE_MAIN_ENTRANCE=',start);
if(start<0||finish<=start)throw Error('Missing bus transit block');
const runtime=fs.readFileSync(path.join(root,'assets/world/bus-transit.js'),'utf8').trimEnd();
const block=[begin,runtime,end].join('\n').replace(/\r?\n/g,newline);
const html=original.slice(0,start)+block+newline+newline+original.slice(finish).replace(/^(\r?\n)+/,'');
new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
if(html!==original)fs.writeFileSync(file,html);
await import('./prepare-world-audio.mjs');
