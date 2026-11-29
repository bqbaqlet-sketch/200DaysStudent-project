import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
if(fs.existsSync(path.join(root,'assets/apartment/inventory-ui.js'))){
 // Keep the nested clothing shop and the backpack when updating this room.
 await import('./sync-backpack-inventory.mjs');
}else{
const file=path.join(root,fs.readdirSync(root).find(name=>name!=='index.html'&&name.endsWith('.html')));
let html=fs.readFileSync(file,'utf8');const nl=html.includes('\r\n')?'\r\n':'\n',normalize=value=>value.replace(/\r?\n/g,nl);
function hook(from,to){from=normalize(from);to=normalize(to);if(html.includes(to))return;if(html.split(from).length!==2)throw Error('Missing or ambiguous essentials hook: '+from.slice(0,100));html=html.replace(from,to);}
const begin='// BEGIN APARTMENT_ESSENTIALS',end='// END APARTMENT_ESSENTIALS';
const source=normalize([begin,...['inventory-calendar.js','living-room.js'].map(name=>fs.readFileSync(path.join(root,'assets/apartment',name),'utf8').trim()),end,''].join('\n'));
if(html.includes(begin)){
 const first=html.indexOf(begin),last=html.indexOf(end,first);if(last<first)throw Error('Missing essentials end marker');
 html=html.slice(0,first)+source+html.slice(last+end.length).replace(/^\r?\n/,'');
}else hook('function buildApartmentInterior(){',source+'function buildApartmentInterior(){');
const oldStand=" box(-2.84,.08,-.62,-1.35,.65,-.17,p.beige,true);\n for(let x=-2.81;x< -1.36;x+=.49){box(x,.14,-.64,x+.46,.62,-.625,p.trim);rod([x+.34,.4,-.66],[x+.41,.4,-.66],.01,p.steel)}";
hook(oldStand,' // The three TV cabinet compartments are built as hollow, interactive furniture below.');
hook(' const dining=createApartmentDining(scene,floorScale,kitchenChairs,colliders,groundAt);',' const dining=createApartmentDining(scene,floorScale,kitchenChairs,colliders,groundAt);\n const livingRoom=createApartmentLivingRoom(scene,floorScale,p,colliders);');
hook('areas,bathroomDoor,bathroomMirror,wardrobe,mom,dining,kitchenChairs,updateCharacters','areas,bathroomDoor,bathroomMirror,wardrobe,mom,dining,livingRoom,kitchenChairs,updateCharacters');
hook('wardrobe.update(dt);dining.update(dt)},','wardrobe.update(dt);dining.update(dt);livingRoom.update(dt)},');
hook('dynamicHit:(x,z,feet)=>bathroomDoor.blocksEntrance(x,z,feet)||bathroomDoor.intersects(x,z,feet),','dynamicHit:(x,z,feet)=>bathroomDoor.blocksEntrance(x,z,feet)||bathroomDoor.intersects(x,z,feet)||livingRoom.blocks(x,z,feet),');
hook("if(fly||document.hidden||document.getElementById('start').style.display!=='none'||sh>sw)return null;","if(fly||gameCalendar.opened||document.hidden||document.getElementById('start').style.display!=='none'||sh>sw)return null;");
hook('  const diningTarget=activeWorld.dining?.target();if(diningTarget)return diningTarget;','  const livingTarget=activeWorld.livingRoom?.target();if(livingTarget)return livingTarget;\n  const diningTarget=activeWorld.dining?.target();if(diningTarget)return diningTarget;');
hook("allowed:i===3,action:'enter'","allowed:i===3&&playerInventory.has('intercomKey'),action:'enter'");
hook('function completeInteraction(target){',"function completeInteraction(target){\n if(target.action==='enter'&&(!target.allowed||!playerInventory.has('intercomKey'))){showNotice('Нужен домофонный ключ. Он лежит в тумбочке под телевизором.',3500);return;}\n if(['livingCabinet','pickupItem','readCalendar'].includes(target.action)){cancelInteraction();activeWorld.livingRoom?.act(target);updateInteraction(performance.now());return;}");
hook(" if(activeWorld.dining?.occupied){showNotice('Сначала встаньте из-за стола — E или кнопка');return false;}"," if(id==='entrance4'&&currentLocation==='home'&&!playerInventory.has('intercomKey')){showNotice('Без домофонного ключа дверь подъезда закрыта.',3000);return false;}\n if(activeWorld.dining?.occupied){showNotice('Сначала встаньте из-за стола — E или кнопка');return false;}");
hook("switchLocation('entrance4',{fresh:true});showNotice('Подъезд 4 · Первый этаж',1800);","if(switchLocation('entrance4',{fresh:true}))showNotice('Подъезд 4 · Первый этаж',1800);");
hook("switchLocation('entrance4',{fromApartment:true});showNotice('Подъезд 4 · Второй этаж',1800);","switchLocation('entrance4',{fromApartment:true});showNotice(playerInventory.has('intercomKey')?'Подъезд 4 · Второй этаж':'Ключ остался дома. Без него не вернуться в подъезд с улицы.',3000);");
hook(" clockTime.textContent=display;clockTime.dateTime=display;"," playerInventory.updateClock();gameCalendar.refreshDate();locations.apartment?.livingRoom?.updateCalendar();");
hook("  if(renderingRecovery.blocked){clockFrame=null;return;}","  if(renderingRecovery.blocked){clockFrame=null;return;}\n if(gameCalendar.opened){clockFrame=null;R.render(activeWorld.scene,C);return;}");
hook("clothingPointer=null;playgroundPointer=null;activeWorld.playground?.resetControls();","clothingPointer=null;playgroundPointer=null;livingRoomPointer=null;activeWorld.playground?.resetControls();");
const iconFrom=" if(icon.dataset.seat!==String(seatIcon)){icon.dataset.seat=String(seatIcon);icon.innerHTML=seatIcon?'<path d=\"M9 15V5h14v10M7 15h18v6H7zM9 21v7m14-7v7\"/>':defaultInteractionIcon}";
const iconTo=" const iconType=target.action==='pickupItem'?'pickup':target.action==='readCalendar'?'calendar':String(seatIcon);\n if(icon.dataset.seat!==iconType){icon.dataset.seat=iconType;icon.innerHTML=iconType==='pickup'?'<path d=\"M10 17V9a2 2 0 0 1 4 0v7-11a2 2 0 0 1 4 0v11-8a2 2 0 0 1 4 0v9-5a2 2 0 0 1 4 0v9c0 5-3 8-8 8h-3c-3 0-5-2-7-5l-4-5a2 2 0 0 1 3-3l3 3\"/>':iconType==='calendar'?'<path d=\"M6 7h20v21H6zM6 13h20M11 4v6m10-6v6\"/><circle cx=\"16\" cy=\"20\" r=\"4\"/>':seatIcon?'<path d=\"M9 15V5h14v10M7 15h18v6H7zM9 21v7m14-7v7\"/>':defaultInteractionIcon}";
hook(iconFrom,iconTo);
const menuFile=path.join(root,'assets/menu/main-menu.js');let menu=fs.readFileSync(menuFile,'utf8').replace(/\r\n/g,'\n');
menu=menu.replace('playerInventory.reset();','playerInventory.reset(mode);');
if(!menu.includes('playerInventory.reset(mode);'))menu=menu.replace('  momFamily.reset();','  momFamily.reset();\n  playerInventory.reset(mode);');
if(!menu.includes('function pause(){\n  gameCalendar.close();'))menu=menu.replace('function pause(){','function pause(){\n  gameCalendar.close();');
if(!menu.includes('function returnToMenu(){\n  gameCalendar.close();'))menu=menu.replace('function returnToMenu(){','function returnToMenu(){\n  gameCalendar.close();');
fs.writeFileSync(menuFile,menu);
// Only update the runtime section; keep existing menu background images intact.
const marker='function createGameFrontEnd(){',first=html.indexOf(marker),last=html.indexOf('frontEnd=createGameFrontEnd();',first);
if(first<0||last<first)throw Error('Main menu runtime missing');html=html.slice(0,first)+normalize(menu.trim())+nl+html.slice(last);
new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);fs.writeFileSync(file,html);
console.log('Updated apartment cabinets, calendar, key and watch.');
}
