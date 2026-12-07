import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),file=path.join(root,fs.readdirSync(root).find(n=>n!=='index.html'&&n.endsWith('.html')));
const original=fs.readFileSync(file,'utf8'),nl=original.includes('\r\n')?'\r\n':'\n',normalize=s=>s.replace(/\r?\n/g,nl),read=p=>fs.readFileSync(path.join(root,p),'utf8').trim();let html=original;
function replace(from,to){from=normalize(from);to=normalize(to);if(html.includes(to))return;if(html.split(from).length!==2)throw Error('Missing or ambiguous children hook: '+from.slice(0,100));html=html.replace(from,()=>to);}
function embed(begin,end,body,anchor){const block=normalize([begin,body,end].join('\n')),a=html.indexOf(begin);if(a<0){replace(anchor,block+nl+anchor);return;}const b=html.indexOf(end,a);if(b<a)throw Error('Missing '+end);html=html.slice(0,a)+block+html.slice(b+end.length);}
// Update only the playground controller and entrance leaves: preserve unrelated
// seasonal, shop and world modifications in the large standalone build.
const playground=normalize(read('.preview/playground-runtime.js')),start='function createHomePlayground(ctx){';
const a=html.indexOf(start),b=html.indexOf('function buildHomeLocation(){',a),sourceStart=playground.indexOf(start);
if(a<0||b<a||sourceStart<0)throw Error('Missing home functions');
const heading=playground.slice(0,sourceStart);
let headingStart=a;
while(heading && html.slice(0,headingStart).endsWith(heading))headingStart-=heading.length;
html=html.slice(0,headingStart)+playground+nl+html.slice(b);
replace(' let clothingSeller=null,clothingShop=null;',' let clothingSeller=null,clothingShop=null;const entranceDoors=[];');
const home=read('.preview/home-location.js'),doorStart=home.indexOf('  const entranceLeaf='),doorEnd=home.indexOf('  colliders.push([cx-1.15',doorStart);
const oldStart=html.indexOf('  box(cx-.98,.14,.37'),oldEnd=html.indexOf('  colliders.push([cx-1.15',oldStart);
if(!html.includes('const entranceLeaf=')){if(oldStart<0||doorStart<0)throw Error('Missing entrance leaf');html=html.slice(0,oldStart)+normalize(home.slice(doorStart,doorEnd))+html.slice(oldEnd);}
const obsolete=normalize('  colliders.push([cx-1.15,.12,cx+1.15,.52]);\n  box(cx-.96,.16,.42,cx-.41,2.43,.45,p.metal);\n  box(cx-.02,.15,.42,cx+.02,2.45,.47,p.shadow);\n  box(cx+.65,1.01,.46,cx+.7,1.4,.53,p.gray);');
html=html.replace(obsolete,normalize('  colliders.push([cx-1.15,.12,cx+1.15,.52]);'));
replace(' playground.setWorld(world);scene.userData.interactivePlayground=', ' world.entranceDoors=entranceDoors;playground.setWorld(world);scene.userData.interactivePlayground=');
embed('// BEGIN YARD_CHILDREN','// END YARD_CHILDREN',[
 'const yardChildAssets='+read('assets/characters/yard-children/children-assets.json')+';',
 read('assets/characters/yard-children/child-models.js'),read('assets/characters/yard-children/swing-hands.js'),read('assets/characters/yard-children/child-activities.js'),read('assets/characters/yard-children/children-runtime.js')
].join('\n'),'// BEGIN TIKK_CURRENCY');
replace(' installPedestrians(activeWorld,id);',' installPedestrians(activeWorld,id);\n window.yardChildren?.attach(activeWorld,id);');
// Walking children use existing outdoor/snow/water footsteps. Seated animation
// motion must not produce walking sounds or retain an old movement accumulator.
const audioPath=path.join(root,'assets/audio/game-audio.js');let audio=fs.readFileSync(audioPath,'utf8');
audio=audio.replace('people.push(...(world.pedestrians?.actors||[]));','people.push(...(world.pedestrians?.actors||[]),...(world.yardChildren?.actors||[]));');
audio=audio.replace('const root=actor?.root??actor?.model?.root;if(!root?.visible)continue;','const root=actor?.root??actor?.model?.root;if(!root?.visible||actor?.stepActive===false){if(root)actors.delete(root);continue;}');
fs.writeFileSync(audioPath,audio);
const ab='// BEGIN GAME_AUDIO_RUNTIME',ae='// END GAME_AUDIO_RUNTIME';if(html.includes(ab))embed(ab,ae,audio,'');else{
 const start=html.indexOf('function getPlayerStepSurfaceBase('),end=html.indexOf('gameAudio=createGameAudio()',start);if(start<0||end<0)throw Error('Missing audio');html=html.slice(0,start)+normalize(audio.trim())+nl+html.slice(end);
}
for(const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))if(m[1].trim())new vm.Script(m[1]);
if(html!==original)fs.writeFileSync(file,html);
const index=path.join(root,'index.html');fs.writeFileSync(index,fs.readFileSync(index,'utf8').replace(/\?v=\d{8}-[a-z-]+/g,'?v=20261207-swing-grip'));
console.log('Synchronized five yard children, apartment doors, individual activities and winter snowman.');
