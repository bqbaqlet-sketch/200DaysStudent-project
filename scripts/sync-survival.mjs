import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const file=path.join(root,fs.readdirSync(root).find(name=>name!=='index.html'&&name.endsWith('.html')));
const original=fs.readFileSync(file,'utf8'),nl=original.includes('\r\n')?'\r\n':'\n';
const read=name=>fs.readFileSync(path.join(root,name),'utf8').trim();
const normalize=code=>code.replace(/\r?\n/g,nl);
let html=original;
function replace(before,after){
 before=normalize(before);after=normalize(after);
 if(html.includes(after))return;
 if(html.split(before).length!==2)throw Error('Missing or ambiguous needs hook: '+before.slice(0,100));
 html=html.replace(before,()=>after);
}
function refresh(begin,end,source,includeEnd=false){
 const a=html.indexOf(begin),b=html.indexOf(end,a);
 if(a<0||b<=a)throw Error('Missing block '+begin);
 html=html.slice(0,a)+normalize(source)+nl+html.slice(b+(includeEnd?end.length+nl.length:0));
}
function embed(begin,end,source,anchor){
 const block=[begin,source,end].join('\n');
 if(html.includes(begin))refresh(begin,end,block,true);
 else replace(anchor,block+'\n'+anchor);
}
embed('/* BEGIN NEEDS_STYLE */','/* END NEEDS_STYLE */',read('assets/survival/player-needs.css'),'</style>');
embed('// BEGIN NEEDS_RUNTIME','// END NEEDS_RUNTIME',[
 read('assets/survival/needs.js'),read('assets/survival/player-needs.js')
].join('\n'),'// BEGIN MAIN_MENU_RUNTIME');
refresh('<!-- BEGIN MAIN_MENU_UI -->','<!-- END MAIN_MENU_UI -->',read('assets/menu/main-menu.html'),true);
refresh('function createGameFrontEnd(){','frontEnd=createGameFrontEnd();',read('assets/menu/main-menu.js'));
const irina=read('assets/characters/irina/irina-runtime.js');
refresh('const irinaAttendance=(()=>{','window.irinaAttendance=',irina.slice(irina.indexOf('const irinaAttendance=(()=>{'),irina.indexOf('window.irinaAttendance=')).trimEnd());
if(!html.includes('window.playerNeeds=createPlayerNeeds();'))replace('frontEnd=createGameFrontEnd();window.mainMenu=frontEnd;',
 'frontEnd=createGameFrontEnd();window.mainMenu=frontEnd;\nwindow.playerNeeds=createPlayerNeeds();');
if(!html.includes('window.playerNeeds?.advance(clockElapsedMs,next)'))replace(' if(clockFrame!==null)clockElapsedMs+=Math.max(0,frameTime-clockFrame);',
 ' if(clockFrame!==null){\n  const next=clockElapsedMs+Math.max(0,frameTime-clockFrame);\n  clockElapsedMs=window.playerNeeds?.advance(clockElapsedMs,next)??next;\n }');
replace(' set(day,hour,minute=0){',' set(day,hour,minute=0,{survival=false}={}){');
replace('  clockElapsedMs=elapsed;clockFrame=null;',
 '  clockElapsedMs=(survival?window.playerNeeds?.advance(clockElapsedMs,elapsed):null)??elapsed;clockFrame=null;');
replace('  publishGameClock();activeWorld.updateCharacters?.(null,true);busTransit?.update(0,true);applyGameLighting(activeWorld);',
 '  publishGameClock();activeWorld.updateCharacters?.(null,true);busTransit?.update(0,true);applyGameLighting(activeWorld);\n  window.playerNeeds?.showDefeat();');
replace('function getInteractionTarget(){','function getInteractionTarget(){\n if(window.playerNeeds?.stopped)return null;');
replace(' const transportTarget=busTransit?.target();if(transportTarget)return transportTarget;',
 ' const transportTarget=busTransit?.target();if(transportTarget)return transportTarget;\n const needsStation=window.playerNeeds?.stationTarget();if(needsStation)return needsStation;');
replace('function completeInteraction(target){',
 "function completeInteraction(target){\n if(window.playerNeeds?.stopped)return;\n if(target.action==='useNeedsStation'){cancelInteraction();window.playerNeeds?.useStation(target);updateInteraction(performance.now());return;}");
replace('function canChangeLocation(id,options){',
 "function canChangeLocation(id,options){\n if(options.restarting)return id!==currentLocation&&Object.hasOwn(locations,id);\n if(window.playerNeeds?.stopped)return false;");
replace(' function resetControls(){positive=negative=0;pulseUntil=0;}',
 ' function resetControls(){positive=negative=0;pulseUntil=0;}\n function resetRider(){if(rider)rider.unit.brake=false;rider=null;resetControls();updateUI();}');
replace('blocks,pause,resume,resetControls,','blocks,pause,resume,resetControls,resetRider,');
replace('  if(document.hidden||sceneLoading.active){clockFrame=null;return;}',
 '  if(document.hidden||sceneLoading.active||window.playerNeeds?.stopped){clockFrame=null;return;}');
replace('  advanceGameClock(t);irinaAttendance.observe(clockElapsedMs);busTransit.update(dt,false,true);',
 '  advanceGameClock(t);if(window.playerNeeds?.stopped){window.playerNeeds.showDefeat();return;}\n  irinaAttendance.observe(clockElapsedMs);busTransit.update(dt,false,true);');
replace(" function isPlaying(){return focused&&!document.hidden&&sw>=sh&&frontEnd?.phase==='game'&&!timeControls.opened",
 " function isPlaying(){return focused&&!document.hidden&&sw>=sh&&frontEnd?.phase==='game'&&!window.playerNeeds?.stopped&&!timeControls.opened");
replace(" function allowed(){return focused&&!document.hidden&&sw>=sh&&frontEnd?.phase==='game'&&!renderingRecovery.blocked",
 " function allowed(){return focused&&!document.hidden&&sw>=sh&&frontEnd?.phase==='game'&&!window.playerNeeds?.stopped&&!renderingRecovery.blocked");
replace(' if((zt+=dt)>.4){zt=0;hud.textContent=zone(C.position.x,C.position.z)}}',
 ' window.playerNeeds?.afterFrame();\n if((zt+=dt)>.4){zt=0;hud.textContent=zone(C.position.x,C.position.z)}}');
replace(' const livingRoom=createApartmentLivingRoom(scene,floorScale,p,colliders);',
 " const livingRoom=createApartmentLivingRoom(scene,floorScale,p,colliders);\n addNeedsStation(scene,'water',1.42*floorScale,0,1.02*floorScale);\n addNeedsStation(scene,'toilet',-1.08*floorScale,0,1.86*floorScale);");
replace('     add(toilet,porcelain,0,0,.476,.209,1,.256);',
 "     const access=new THREE.Vector3(0,0,1.13).applyMatrix4(pose);\n     addNeedsStation(scene,'toilet',-access.x,access.y,access.z);\n     add(toilet,porcelain,0,0,.476,.209,1,.256);");
replace('   const wcX=-4.025,wcZ=z1+.478;',
 "   const wcX=-4.025,wcZ=z1+.478;\n   addNeedsStation(scene,'toilet',wcX,0,wcZ+.76);");
new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
if(html!==original){
 const temp=file+'.needs.tmp';fs.writeFileSync(temp,html);
 for(let attempt=0;;attempt++){
  try{fs.renameSync(temp,file);break;}
  catch(error){if(attempt===12)throw error;Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,200);}
 }
}
