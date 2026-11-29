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
if(html.includes('pauseMedia:()=>irina.pauseDialogue(),'))html=html.replace('pauseMedia:()=>irina.pauseDialogue(),','pauseMedia:options=>irina.pauseDialogue(options),');
hook('updateLocalLights,updateCharacters,','updateLocalLights,updateCharacters,pauseMedia:options=>irina.pauseDialogue(options),','pause media');
hook('dynamicHit:(x,z,feet)=>room110Interaction.chairHit(x,z,feet)||','dynamicHit:(x,z,feet)=>irina.blocks(x,z,feet)||room110Interaction.chairHit(x,z,feet)||','body collision');
hook(' activeWorld.updateCharacters?.(null,true);',' if(isCollegeInterior(id))irinaAttendance.arrive(clockElapsedMs);'+newline+' activeWorld.updateCharacters?.(null,true);','first entrance');
hook('advanceGameClock(t);busTransit.update(dt);','advanceGameClock(t);irinaAttendance.observe(clockElapsedMs);busTransit.update(dt);','overnight attendance');
if(!html.includes('if(window.collegeAdmission?.pending)return null;'))hook('function getInteractionTarget(){','function getInteractionTarget(){'+newline+' if(window.collegeAdmission?.pending)return null;','dismissal interaction lock');
for(const [number,name]of [[1,'college-1-main-entrance'],[2,'college-2-main-entrance']]){
 const before="return {id:'"+name+"',allowed:true,action:'enterCollege"+number+"'};";
 const after="return {id:'"+name+"',allowed:!irinaAttendance.blocked(),action:'enterCollege"+number+"',caption:irinaAttendance.blocked()?'Закрыто':'Войти',restriction:irinaAttendance.blocked()?irinaAttendance.restriction():null,hint:irinaAttendance.blocked()?irinaAttendance.restriction():'Удерживайте E или кнопку'};";
 hook(before,after,'daily entrance restriction '+number);
}
const switchHeader="function switchLocation(id=currentLocation==='college'?'home':currentLocation==='apartment'?'entrance4':currentLocation==='entrance4'?'home':'college',options={}){";
hook(switchHeader,switchHeader+newline+" if(isCollegeInterior(id)&&irinaAttendance.blocked()){showNotice(irinaAttendance.restriction(),5000);return false;}",'authoritative admission gate');
hook(' clothingStore.close();window.gamePhone?.close();',' collegeAdmission.leave(id);'+newline+' clothingStore.close();window.gamePhone?.close();','cancel pending dismissal on scene change');
hook("  switchLocation(second?'college2':'college1',{fresh:true});","  if(!switchLocation(second?'college2':'college1',{fresh:true}))return;",'preserve denied entry message');
hook(' advanceGameClock(t);irinaAttendance.observe(clockElapsedMs);busTransit.update(dt);',' if(collegeAdmission.hold(t))return;'+newline+' advanceGameClock(t);irinaAttendance.observe(clockElapsedMs);busTransit.update(dt);','active dismissal frame');
hook(' if(activeWorld.update)activeWorld.update(dt,{x:C.position.x,z:C.position.z,feet:feetY});',' if(activeWorld.update)activeWorld.update(dt,{x:C.position.x,z:C.position.z,feet:feetY});'+newline+' if(collegeAdmission.hold(t))return;','dismissal starts before movement');
hook(" const collegeEnterLabel=target.action==='enterCollege2'?"," const collegeEnterLabel=target.restriction|| (target.action==='enterCollege2'?",'accessible restricted entrance');
hook("'Войти в первый корпус · Удерживайте E или кнопку';","'Войти в первый корпус · Удерживайте E или кнопку');",'accessible restricted entrance end');
// The editable menu source owns new-game resets; embed the same hook without
// regenerating unrelated menu, localization or sound blocks.
const menuFile=path.join(root,'assets/menu/main-menu.js');let menu=fs.readFileSync(menuFile,'utf8');
const from="  playerClothing.equipped='casual';playerClothing.stored='uniform';playerAvatar.setOutfit('casual');";
const to='  irinaAttendance.reset();'+newline+from;
if(!menu.includes('irinaAttendance.reset();')){if(menu.split(from).length!==2)throw Error('Missing menu reset hook');menu=menu.replace(from,to);}
if(!html.includes('  irinaAttendance.reset();'))hook(from,to,'new playthrough reset');
const menuBegin=html.indexOf('function createGameFrontEnd(){'),menuEnd=html.indexOf('frontEnd=createGameFrontEnd();',menuBegin);
if(menuBegin<0||menuEnd<menuBegin)throw Error('Missing editable menu runtime');
html=html.slice(0,menuBegin)+menu.trim().replace(/\r?\n/g,newline)+newline+html.slice(menuEnd);
new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
fs.writeFileSync(file,html);fs.writeFileSync(menuFile,menu.replace(/\r\n/g,'\n'));console.log('Updated Irina, daily attendance, entrance detection and new-game reset');
