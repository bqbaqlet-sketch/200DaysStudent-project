import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const file=path.join(root,fs.readdirSync(root).find(name=>name.endsWith('.html')&&name!=='index.html'));
let html=fs.readFileSync(file,'utf8');
const nl=html.includes('\r\n')?'\r\n':'\n';
function embed(start,end,files) {
  const first=html.indexOf(start),last=html.indexOf(end,first);
  if(first<0||last<first)throw Error('Missing story markers: '+start);
  const code=files.map(name=>fs.readFileSync(path.join(root,'assets/story',name),'utf8').trim());
  html=html.slice(0,first)+[start,...code,end].join('\n').replace(/\r?\n/g,nl)+html.slice(last+end.length);
}
embed('/* BEGIN FIRST_DAY */','/* END FIRST_DAY */',['day-one.css','second.css']);
embed('// BEGIN FIRST_DAY','// END FIRST_DAY',['dialogue.js','guide.js','actors.js','scenes.js','second-lines.js','schoolwork.js','second-phone.js','second-class.js','second-sport.js','day-two.js','day-one.js']);
new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
fs.writeFileSync(file,html);
