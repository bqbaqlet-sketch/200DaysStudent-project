import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),file=path.join(root,fs.readdirSync(root).find(name=>name!=='index.html'&&name.endsWith('.html')));
let html=fs.readFileSync(file,'utf8');const newline=html.includes('\r\n')?'\r\n':'\n',normalize=text=>text.replace(/\r?\n/g,newline);
function hook(from,to,label){from=normalize(from);to=normalize(to);if(html.includes(to))return;if(html.split(from).length!==2)throw Error('Missing or ambiguous family hook: '+label);html=html.replace(from,to);}
const begin='// BEGIN APARTMENT_DINING_GEOMETRY',end='// END APARTMENT_DINING_GEOMETRY',geometry=normalize(fs.readFileSync(path.join(root,'.preview/apartment-kitchen-dining.js'),'utf8').trim())+newline;
if(html.includes(begin)){const first=html.indexOf(begin),last=html.indexOf(end,first);if(last<first)throw Error('Missing dining geometry end');html=html.slice(0,first)+geometry+html.slice(last+end.length).replace(/^\r?\n/,'');}
else{const first=html.indexOf(' startDetail(3.15,1.94);'),last=html.indexOf(' const kitchenMat=',first);if(first<0||last<first)throw Error('Missing original kitchen');html=html.slice(0,first)+geometry+html.slice(last);}
hook(' const mom=buildApartmentMom(scene,floorScale,bathroomDoor,television);',' const mom=buildApartmentMom(scene,floorScale,bathroomDoor,television);\n const dining=createApartmentDining(scene,floorScale,kitchenChairs,colliders,groundAt);','dining controller');
hook('mom.update(clockElapsedMs,player??{x:C.position.x,z:C.position.z,feet:feetY},sync);','mom.update(clockElapsedMs,player??{x:C.position.x,z:C.position.z,feet:feetY},sync);\n  if(sync)dining.update(0);','serving on seek');
hook('areas,bathroomDoor,bathroomMirror,wardrobe,mom,updateCharacters,interactionObjects:[entryDoor,bathroomLeaf,...wardrobeLeaves.map(leaf=>leaf.leaf)]','areas,bathroomDoor,bathroomMirror,wardrobe,mom,dining,kitchenChairs,updateCharacters,interactionObjects:[entryDoor,bathroomLeaf,kitchenChairs.player,...wardrobeLeaves.map(leaf=>leaf.leaf)]','public dining');
hook('update(dt,player){updateCharacters(player);bathroomDoor.update(dt,player);wardrobe.update(dt)},','update(dt,player){updateCharacters(player);bathroomDoor.update(dt,player);wardrobe.update(dt);dining.update(dt)},','dining frame');
hook('pauseMedia:()=>mom.television.pause(),','pauseMedia:(options)=>{mom.television.pause();momFamily.pause(options);},','home sound pause');
hook(' if(activeWorld.playground?.occupied)return activeWorld.playground.target();',' if(activeWorld.dining?.occupied)return activeWorld.dining.target();\n if(activeWorld.playground?.occupied)return activeWorld.playground.target();','occupied interaction');
hook("  const candidates=[],door=activeWorld.bathroomDoor,exit=activeWorld.exitDoor;","  const diningTarget=activeWorld.dining?.target();if(diningTarget)return diningTarget;\n  const candidates=[],door=activeWorld.bathroomDoor,exit=activeWorld.exitDoor;",'chair interaction');
hook("if(distance<1.45)candidates.push({id:door.id,allowed:!door.occupied,action:door.occupied?'restrictedDoor':'bathroomDoor',","if(distance<1.45)candidates.push({id:door.id,allowed:true,action:door.occupied?'bathroomBusy':'bathroomDoor',",'occupied bathroom');
hook(' gameAudio?.interact(target);'," gameAudio?.interact(target);\n if(target.action==='bathroomBusy'){momFamily.bathroomAttempt();return;}\n if(target.action==='diningSit'||target.action==='diningExit'){cancelInteraction();activeWorld.dining?.act(target.action);updateInteraction(performance.now());return;}",'new actions');
hook("seatIcon=target.action==='busSeat'||target.action==='playUse';","seatIcon=target.action==='busSeat'||target.action==='playUse'||target.action==='diningSit';",'chair icon');
const tapFrom="['exitApartment','bathroomDoor','wardrobe']",tapTo="['exitApartment','bathroomDoor','bathroomBusy','wardrobe','diningSit','diningExit']";
if(!html.includes(tapTo)){if(html.split(tapFrom).length!==3)throw Error('Expected two touch-door hooks');html=html.split(tapFrom).join(tapTo);}
hook('doorRay.intersectObjects(activeWorld.interactionObjects||[])[0]','doorRay.intersectObjects(activeWorld.interactionObjects||[],true)[0]','chair raycast');
hook(" if(activeWorld.playground?.occupied){showNotice('Сначала сойдите с оборудования — E или кнопка');return false;}"," if(activeWorld.dining?.occupied){showNotice('Сначала встаньте из-за стола — E или кнопка');return false;}\n if(activeWorld.playground?.occupied){showNotice('Сначала сойдите с оборудования — E или кнопка');return false;}",'seated transition block');
if(!html.includes('momFamily.leave(clockElapsedMs,activeWorld.mom);'))hook(' updateDirectorEjection(performance.now(),true);activeWorld.pauseMedia?.();'," if(currentLocation==='apartment')momFamily.leave(clockElapsedMs,activeWorld.mom);\n updateDirectorEjection(performance.now(),true);activeWorld.pauseMedia?.({nextLocation:id});",'farewell');
hook(' gameAudio?.update(dt);',' gameAudio?.update(dt);momFamily.tick();','global speech lifecycle');
hook("  if(activeWorld.playground?.occupied){/* Положение игрока задаёт сиденье или дорожка горки. */}","  if(activeWorld.dining?.occupied){/* Положение игрока задаёт кухонный стул. */}\n  else if(activeWorld.playground?.occupied){/* Положение игрока задаёт сиденье или дорожка горки. */}",'seated movement');
// Keep editable sources in sync with the embedded hooks.
const menuFile=path.join(root,'assets/menu/main-menu.js');let menu=fs.readFileSync(menuFile,'utf8');
if(!menu.includes('momFamily.reset();'))menu=menu.replace('  irinaAttendance.reset();','  irinaAttendance.reset();\n  momFamily.reset();');
if(!menu.includes('gameAudio?.pause();momFamily.pause();'))menu=menu.replaceAll('gameAudio?.pause();','gameAudio?.pause();momFamily.pause();');
menu=menu.replace("&&!activeWorld.playground?.occupied){","&&!activeWorld.playground?.occupied&&!activeWorld.dining?.occupied){");
fs.writeFileSync(menuFile,menu.replace(/\r\n/g,'\n'));
const audioFile=path.join(root,'assets/audio/game-audio.js');let audio=fs.readFileSync(audioFile,'utf8');audio=audio.replace("['busSeat','playUse','playExit']","['busSeat','playUse','playExit','diningSit','diningExit']");fs.writeFileSync(audioFile,audio);
html=html.replace("['busSeat','playUse','playExit']","['busSeat','playUse','playExit','diningSit','diningExit']");
const timeFile=path.join(root,'assets/time-controls/time-controls.js');let time=fs.readFileSync(timeFile,'utf8').replace(/\r\n/g,'\n');
const timeFrom=" function open(){\n  if(gameMode!=='tester')return;",timeTo=" function open(){\n  if(gameMode!=='tester')return;\n  if(activeWorld.dining?.occupied){showNotice('Сначала встаньте из-за стола');return;}";
if(!time.includes("showNotice('Сначала встаньте из-за стола')"))time=time.replace(timeFrom,timeTo);fs.writeFileSync(timeFile,time);
hook(timeFrom,timeTo,'time controls');
new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);fs.writeFileSync(file,html);console.log('Updated kitchen seats, dining interactions, family speech and scene lifecycle');
