import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const entry = fs.readdirSync(root).find(name => name !== 'index.html' && name.endsWith('.html'));
const main = path.join(root, entry);
const html = fs.readFileSync(main, 'utf8');
const newline = html.includes('\r\n') ? '\r\n' : '\n';
const source = fs.readFileSync(path.join(root, 'assets/characters/player/sprint.js'), 'utf8').trim();
const marker = /\/\/ BEGIN PLAYER_SPRINT_RUNTIME\r?\n[\s\S]*?\r?\n\/\/ END PLAYER_SPRINT_RUNTIME/;
if (!marker.test(html)) throw new Error('Missing player sprint runtime block');

const block = ['// BEGIN PLAYER_SPRINT_RUNTIME', source, '// END PLAYER_SPRINT_RUNTIME']
 .join('\n').replace(/\r?\n/g, newline);
const updated = html.replace(marker, () => block);
new vm.Script(updated.match(/<script>([\s\S]*?)<\/script>/)[1]);
if (updated !== html) fs.writeFileSync(main, updated);
