import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import {buildCharacterDialogue} from './character-dialogue.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),folder=path.join(root,'assets/characters/irina');
const file=path.join(root,fs.readdirSync(root).find(name=>name!=='index.html'&&name.endsWith('.html')));
let html=fs.readFileSync(file,'utf8');const newline=html.includes('\r\n')?'\r\n':'\n';
const begin='// BEGIN IRINA_DUTY',end='// END IRINA_DUTY';
const block=[begin,'const irinaAsset='+fs.readFileSync(path.join(folder,'irina-asset.json'),'utf8').trim()+';','const irinaDialogue='+JSON.stringify(buildCharacterDialogue(root,'irina'))+';',fs.readFileSync(path.join(folder,'irina-runtime.js'),'utf8').trim(),end,''].join('\n').replace(/\r?\n/g,newline);
if(html.includes(begin)){const first=html.indexOf(begin),last=html.indexOf(end,first);if(last<first)throw Error('Missing Irina block end');html=html.slice(0,first)+block+html.slice(last+end.length).replace(/^\r?\n/,'');}
else{const anchor='function buildCollegeEntranceInterior(){';if(html.split(anchor).length!==2)throw Error('Expected one college builder');html=html.replace(anchor,block+newline+anchor);}
function hook(from,to,label){if(html.includes(to))return;if(html.split(from).length!==2)throw Error('Missing or ambiguous Irina hook: '+label);html=html.replace(from,to);}
hook('guardChair(4.61,4.08);guardChair(4.61,5.05);','guardChair(4.61,4.08);guardChair(4.61,5.05);'+newline+' const irina=buildIrinaDuty(scene);','workstation');
hook('director110.update(clockElapsedMs,sync);','director110.update(clockElapsedMs,sync);'+newline+'  irina.update(clockElapsedMs,player,sync);','NPC update');
hook('room212,interactiveClassroomDoors,student108','room212,interactiveClassroomDoors,irina,student108','public controller');
hook('updateLocalLights,updateCharacters,','updateLocalLights,updateCharacters,pauseMedia:()=>irina.pauseDialogue(),','pause media');
hook('dynamicHit:(x,z,feet)=>room110Interaction.chairHit(x,z,feet)||','dynamicHit:(x,z,feet)=>irina.blocks(x,z,feet)||room110Interaction.chairHit(x,z,feet)||','body collision');
hook(' activeWorld.updateCharacters?.(null,true);',' if(isCollegeInterior(id))irinaAttendance.arrive(clockElapsedMs);'+newline+' activeWorld.updateCharacters?.(null,true);','first entrance');
hook('advanceGameClock(t);busTransit.update(dt);','advanceGameClock(t);irinaAttendance.observe(clockElapsedMs);busTransit.update(dt);','overnight attendance');
// The editable menu source owns new-game resets; embed the same hook without
// regenerating unrelated menu, localization or sound blocks.
const menuFile=path.join(root,'assets/menu/main-menu.js');let menu=fs.readFileSync(menuFile,'utf8');
const from="  playerClothing.equipped='casual';playerClothing.stored='uniform';playerAvatar.setOutfit('casual');";
const to='  irinaAttendance.reset();'+newline+from;
if(!menu.includes('irinaAttendance.reset();')){if(menu.split(from).length!==2)throw Error('Missing menu reset hook');menu=menu.replace(from,to);}
if(!html.includes('  irinaAttendance.reset();'))hook(from,to,'new playthrough reset');
new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
fs.writeFileSync(file,html);fs.writeFileSync(menuFile,menu.replace(/\r\n/g,'\n'));console.log('Updated Irina, daily attendance, entrance detection and new-game reset');
