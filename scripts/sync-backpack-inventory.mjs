import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import {synchronizePhone} from './lib/embed-phone.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const file=path.join(root,fs.readdirSync(root).find(name=>name!=='index.html'&&name.endsWith('.html')));
const original=fs.readFileSync(file,'utf8'),nl=original.includes('\r\n')?'\r\n':'\n',normalize=value=>value.replace(/\r?\n/g,nl);
const read=name=>fs.readFileSync(path.join(root,name),'utf8').trim();let html=original;
function replace(before,after){
 before=normalize(before);after=normalize(after);if(html.includes(after))return;
 if(html.split(before).length!==2)throw Error('Missing or ambiguous inventory hook: '+before.slice(0,100));html=html.replace(before,()=>after);
}
function embed(begin,end,source,anchor){
 const block=normalize([begin,source,end].join('\n')),first=html.indexOf(begin);
 if(first<0){replace(anchor,block+nl+anchor);return;}
 const last=html.indexOf(end,first);if(last<first)throw Error('Missing '+end);html=html.slice(0,first)+block+html.slice(last+end.length);
}
embed('/* BEGIN INVENTORY_UI_STYLE */','/* END INVENTORY_UI_STYLE */',read('assets/apartment/inventory-ui.css'),'</style>');
// The clothing-shop controller is nested in the historical essentials block.
// Preserve it while replacing the inventory and furniture source around it.
const shopBegin=html.indexOf('// BEGIN CLOTHING_SHOP'),shopEnd=html.indexOf('// END CLOTHING_SHOP',shopBegin);
if(shopBegin<0||shopEnd<shopBegin)throw Error('Missing clothing shop runtime');
const shop=html.slice(shopBegin,shopEnd+'// END CLOTHING_SHOP'.length);
const inventorySource=read('assets/apartment/inventory-calendar.js').replace('const gameCalendar=createGameCalendar();',shop+'\nconst gameCalendar=createGameCalendar();');
embed('// BEGIN APARTMENT_ESSENTIALS','// END APARTMENT_ESSENTIALS',[
 inventorySource,read('assets/apartment/living-room.js')
].join('\n'),'function buildApartmentInterior(){');
embed('// BEGIN BACKPACK_INVENTORY','// END BACKPACK_INVENTORY',[
 'const backpackAsset='+read('assets/items/backpack/backpack-asset.json')+';',
 read('assets/items/backpack/backpack-runtime.js'),
 read('assets/apartment/inventory-ui.js'),
 'installPlayerBackpack();',
 'const inventoryUI=createInventoryInterface();window.inventoryUI=inventoryUI;'
].join('\n'),'// BEGIN MAIN_MENU_RUNTIME');
replace(" if(clothingStore.opened)return null;"," if(window.inventoryUI?.opened)return null;\n if(clothingStore.opened)return null;");
const livingActions=" if(['livingCabinet','pickupItem','readCalendar','equipBackpack','sleepOnSofa'].includes(target.action))";
if(!html.includes(livingActions)){
 const backpackActions=" if(['livingCabinet','pickupItem','readCalendar','equipBackpack'].includes(target.action))";
 replace(html.includes(backpackActions)?backpackActions:" if(['livingCabinet','pickupItem','readCalendar'].includes(target.action))",livingActions);
}
const inventoryIcon="const iconType=target.action==='equipBackpack'?'backpack':['pickupItem','pickupMoney'].includes(target.action)?'pickup':target.action==='readCalendar'?'calendar':String(seatIcon);";
html=html.replace("const iconType=target.action==='equipBackpack'?'backpack':target.action==='pickupItem'?'pickup':target.action==='readCalendar'?'calendar':String(seatIcon);",inventoryIcon);
replace("const iconType=target.action==='pickupItem'?'pickup':target.action==='readCalendar'?'calendar':String(seatIcon);",inventoryIcon);
replace("icon.innerHTML=iconType==='pickup'?",
 "icon.innerHTML=iconType==='backpack'?'<path d=\"M10 10V8a6 6 0 0 1 12 0v2M8 10h16l3 5v14H5V15zM9 21h14v8M9 15h14\"/>':iconType==='pickup'?");
replace(" if(clothingStore.opened){playerSprint.update(0,false,false);clockFrame=null;R.render(activeWorld.scene,C);return;}",
 " if(window.inventoryUI?.opened){playerSprint.update(0,false,false);clockFrame=null;R.render(activeWorld.scene,C);return;}\n if(clothingStore.opened){playerSprint.update(0,false,false);clockFrame=null;R.render(activeWorld.scene,C);return;}");
replace(' currentLocation=id;activeWorld=locations[id];busTransit?.attach(activeWorld,id);',
 ' currentLocation=id;activeWorld=locations[id];busTransit?.attach(activeWorld,id);window.inventoryUI?.close();window.inventoryUI?.refresh();');
const first=html.indexOf('function createGameFrontEnd(){'),last=html.indexOf('frontEnd=createGameFrontEnd();',first);
if(first<0||last<first)throw Error('Missing main menu runtime');html=html.slice(0,first)+normalize(read('assets/menu/main-menu.js'))+nl+html.slice(last);
if(fs.existsSync(path.join(root,'assets/phone/phone-runtime.js')))html=synchronizePhone(html,root,nl);
for(const match of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))if(match[1].trim())new vm.Script(match[1]);
if(html!==original){
 const temporary=file+'.inventory.tmp';fs.writeFileSync(temporary,html);
 for(let attempt=0;;attempt++){try{fs.renameSync(temporary,file);break;}catch(error){if(attempt===10)throw error;Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,150);}}
}
console.log('Synchronized 5/20-slot inventory, compact toolbar and Pepe backpack.');
