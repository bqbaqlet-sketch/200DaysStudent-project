import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('..',import.meta.url));
const game = path.join(root, fs.readdirSync(root).find(name => name.endsWith('.html') && name !== 'index.html'));
const original = fs.readFileSync(game,'utf8');
const newline = original.includes('\r\n') ? '\r\n' : '\n';
const begin = '// BEGIN STREET_CARS', end = '// END STREET_CARS';
const first = original.indexOf(begin), last = original.indexOf(end,first);
if (first < 0 || last < 0 || original.indexOf(begin,first+1) >= 0 || original.indexOf(end,last+1) >= 0) {
 throw new Error('Expected exactly one street-car block in the game HTML');
}
const cars = ['car-models.js','car-traffic.js'].map(name => fs.readFileSync(path.join(root,'assets/vehicles/cars',name),'utf8').trim());
const block = [begin,...cars,end].join('\n').replace(/\r?\n/g,newline);
const html = original.slice(0,first) + block + original.slice(last+end.length);
new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
if (html !== original)fs.writeFileSync(game,html);
console.log('Synchronized street-car models and traffic.');
