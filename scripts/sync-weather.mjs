import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import {synchronizePhone} from './lib/embed-phone.mjs';
import {synchronizeOutdoorSurfaces} from './lib/embed-outdoor-surfaces.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),file=path.join(root,fs.readdirSync(root).find(name=>name!=='index.html'&&name.endsWith('.html')));
const original=fs.readFileSync(file,'utf8'),nl=original.includes('\r\n')?'\r\n':'\n',normalize=value=>value.replace(/\r?\n/g,nl);
const read=name=>fs.readFileSync(path.join(root,name),'utf8').trim();let html=synchronizeOutdoorSurfaces(original,root,nl);
function replace(from,to){from=normalize(from);to=normalize(to);if(html.includes(to))return;if(html.split(from).length!==2)throw Error('Missing or ambiguous seasonal hook: '+from.slice(0,100));html=html.replace(from,()=>to);}
function embed(begin,end,content,anchor){const block=normalize([begin,content,end].join('\n')),a=html.indexOf(begin);if(a<0){replace(anchor,block+nl+anchor);return;}const b=html.indexOf(end,a);if(b<a)throw Error('Missing '+end);html=html.slice(0,a)+block+html.slice(b+end.length);}
embed('/* BEGIN SEASON_WEATHER_STYLE */','/* END SEASON_WEATHER_STYLE */',read('assets/weather/weather.css'),'</style>');
embed('// BEGIN SEASON_WEATHER','// END SEASON_WEATHER',[
 read('assets/weather/season-model.js'),read('assets/weather/season-audio.js'),read('assets/weather/season-visuals.js'),read('assets/weather/weather-runtime.js'),
 'const gameWeather=createGameWeather();window.gameWeather=gameWeather;'
].join('\n'),'// BEGIN MAIN_MENU_RUNTIME');
// Keep prepared sound and character data; replace only their editable runtimes.
const audioA=html.indexOf('function getPlayerStepSurface'),audioB=html.indexOf('gameAudio=createGameAudio();',audioA);
if(audioA<0||audioB<audioA)throw Error('Missing audio controller');html=html.slice(0,audioA)+normalize(read('assets/audio/game-audio.js'))+nl+html.slice(audioB);
const playerA=html.indexOf('const PLAYER_CHARACTER ='),playerAlt=html.indexOf('const PLAYER_CHARACTER='),playerEnd=html.indexOf('// END PLAYER_CHARACTER');
const playerStart=playerA>=0?playerA:playerAlt;
// The asset data ends before the runtime's PLAYER_CHARACTER declaration.
if(playerStart<0||playerEnd<playerStart)throw Error('Missing player runtime');
html=html.slice(0,playerStart)+normalize(read('assets/characters/player/player-runtime.js'))+nl+html.slice(playerEnd);
const menuA=html.indexOf('function createGameFrontEnd(){'),menuB=html.indexOf('frontEnd=createGameFrontEnd();',menuA);
if(menuA<0||menuB<menuA)throw Error('Missing main menu');html=html.slice(0,menuA)+normalize(read('assets/menu/main-menu.js'))+nl+html.slice(menuB);
const ui=read('assets/menu/main-menu.html'),uiA=html.indexOf('<!-- BEGIN MAIN_MENU_UI -->'),uiB=html.indexOf('<!-- END MAIN_MENU_UI -->',uiA);
if(uiA<0||uiB<uiA)throw Error('Missing menu UI');html=html.slice(0,uiA)+normalize(ui)+html.slice(uiB+'<!-- END MAIN_MENU_UI -->'.length);
const css=read('assets/menu/main-menu.css'),cssA=html.indexOf('/* BEGIN MAIN_MENU_STYLE */'),cssB=html.indexOf('/* END MAIN_MENU_STYLE */',cssA);
if(cssA<0||cssB<cssA)throw Error('Missing menu CSS');html=html.slice(0,cssA)+normalize(css)+html.slice(cssB+'/* END MAIN_MENU_STYLE */'.length);
replace(" const world={name:'Дом',scene,colliders,contains,walkGroundAt,stepSurfaces,streetZone,streetLamps,playground,clothingShop,",
 " const world={name:'Дом',scene,colliders,contains,walkGroundAt,stepSurfaces,streetZone,streetLamps,playground,clothingShop,\n  seasonalMaterials:{ground:[p.grass,p.asphalt,p.path,p.soil,play.sand],grass:[p.grass],deciduous:[p.leaf,p.leaf2,p.leaf3]},");
replace('  a.forEach(([x,z,s],i)=>{p.set(x,.2+s*(lf?.4:1.3),z);','  im.userData.seasonalFlowers=true;\n  a.forEach(([x,z,s],i)=>{p.set(x,.2+s*(lf?.4:1.3),z);');
if(!html.includes('if(window.gameWeather?.falling||window.gameWeather?.ending)return null;'))replace('function getInteractionTarget(){','function getInteractionTarget(){\n if(window.gameWeather?.falling||window.gameWeather?.ending)return null;');
replace(' clothingStore.close();window.gamePhone?.close();',' window.gameWeather?.cancelMotion();\n clothingStore.close();window.gamePhone?.close();');
replace('last=t;\n  if(renderingRecovery.blocked)', 'last=t;\n window.gameWeather?.preFrame(dt);\n if(window.gameWeather?.ending){resetInput();clockFrame=null;R.render(activeWorld.scene,C);return;}\n  if(renderingRecovery.blocked)');
replace(' advanceGameClock(t);irinaAttendance.observe(clockElapsedMs);busTransit.update(dt);',' window.gameWeather?.restoreView();\n advanceGameClock(t);irinaAttendance.observe(clockElapsedMs);busTransit.update(dt);');
replace(' const sp=(fly?14:sprintRequested?sprintSpeed:walkSpeed)*dt,k=fly?Math.cos(pitch):1,dx=',
 ' let sp=(fly?14:sprintRequested?sprintSpeed:walkSpeed)*dt,k=fly?Math.cos(pitch):1,dx=');
replace('  if(activeWorld.dining?.occupied){/* Положение игрока задаёт кухонный стул. */}',
 ' const seasonalMotion=window.gameWeather?.move(dt,dx,dz,sprintRequested);if(seasonalMotion){dx=seasonalMotion.x;dz=seasonalMotion.y;}\n  if(activeWorld.dining?.occupied){/* Положение игрока задаёт кухонный стул. */}');
replace(' C.rotation.set(pitch,yaw,0);applyGameLighting(activeWorld);R.render(activeWorld.scene,C);',
 ' C.rotation.set(pitch,yaw,0);applyGameLighting(activeWorld);window.gameWeather?.present();R.render(activeWorld.scene,C);');
html=html.replace(normalize(' window.gameWeather?.tint(activeWorld);\n// ---- Игрок и управление'),'// ---- Игрок и управление');
replace("  state.stars.visible=state.moon.visible=state.pools.visible=dark>.01;\n }\n}",
 "  state.stars.visible=state.moon.visible=state.pools.visible=dark>.01;\n }\n window.gameWeather?.tint(world);\n}");
html=synchronizePhone(html,root,nl);
for(const match of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))if(match[1].trim())new vm.Script(match[1]);
if(original!==html){const temp=file+'.weather.tmp';fs.writeFileSync(temp,html);fs.renameSync(temp,file);}
console.log('Synchronized seasonal weather, snow, rain, ice, footsteps, forecast and music.');
