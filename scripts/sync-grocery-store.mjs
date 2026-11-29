import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const game=fs.readdirSync(root).find(name=>name!=='index.html'&&name.endsWith('.html'));
const file=path.join(root,game),original=fs.readFileSync(file,'utf8');
const newline=original.includes('\r\n')?'\r\n':'\n',normalize=text=>text.replace(/\r?\n/g,newline);
const read=name=>fs.readFileSync(path.join(root,name),'utf8').trim();
let html=original;
function replace(before,after){
 before=normalize(before);after=normalize(after);if(html.includes(after))return;
 if(html.split(before).length!==2)throw Error('Missing or ambiguous grocery hook: '+before.slice(0,100));
 html=html.replace(before,()=>after);
}
function embed(name,source,anchor){
 const begin='// BEGIN '+name,end='// END '+name,block=normalize([begin,source,end].join('\n'));
 const first=html.indexOf(begin);
 if(first<0){replace(anchor,block+newline+anchor);return;}
 const last=html.indexOf(end,first);if(last<first)throw Error('Missing '+end);
 html=html.slice(0,first)+block+html.slice(last+end.length);
}
replace('let collegeAsphaltCanvas;','let collegeAsphaltCanvas;\nlet collegeGroceryStore;');
embed('COLLEGE_ROAD_SURFACE',read('assets/world/college-road.js'),'// ---- Благоустройство свободных участков:');
replace(' asphalt:collegeAsphaltCanvas,',' asphalt:makeCollegeRoadTexture(),');
replace('map:tex(PV[k],(x2-x1)/sz,(z2-z1)/sz),color}',"map:tex(PV[k],(x2-x1)/sz,(z2-z1)/sz),color,emissive:k==='asphalt'?0x080a0b:0x000000}");
replace('p.position.set((x1+x2)/2,y,(z1+z2)/2);S.add(p);',"p.position.set((x1+x2)/2,y,(z1+z2)/2);p.name=k==='asphalt'?'college-street-asphalt':'college-paving';S.add(p);");
const facadeBegin=' // Фасад магазина с закрытой двустворчатой дверью и витринами.';
const facadeEnd=' // Два одинаковых павильона обращены открытой стороной к дороге.';
if(!html.includes('// BEGIN GROCERY_STORE_FACADE')){
 const first=html.indexOf(facadeBegin),last=html.indexOf(facadeEnd,first);
 if(first<0||last<first)throw Error('Missing grocery facade boundaries');
 html=html.slice(0,first)+normalize('// BEGIN GROCERY_STORE_FACADE\n collegeGroceryStore=buildGroceryStore();\n// END GROCERY_STORE_FACADE\n')+html.slice(last);
}
embed('GROCERY_STORE_GEOMETRY',read('assets/world/grocery-store.js'),'// Торговые точки за оградой и остановки по обе стороны дороги.');
embed('GROCERY_STORE_RUNTIME',[
 'const grocerySellerAsset='+read('assets/characters/grocery-seller/seller-asset.json')+';',
 read('assets/characters/grocery-seller/seller-runtime.js'),
 'installGroceryStoreRuntime(locations.college,collegeGroceryStore);'
].join('\n'),'// BEGIN MAIN_MENU_RUNTIME');
replace(" if(currentLocation==='college')return'Колледж · '+collegeZone(x,z);",
 " if(currentLocation==='college'&&collegeGroceryStore?.inside(x,z)&&feetY<3)return'Продуктовый магазин · 24/7';\n if(currentLocation==='college')return'Колледж · '+collegeZone(x,z);");
for(const match of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))if(match[1].trim())new vm.Script(match[1]);
if(html!==original){
 const backup=path.join(root,'.backups/before-grocery-20261129');fs.mkdirSync(backup,{recursive:true});
 if(!fs.existsSync(path.join(backup,game)))fs.writeFileSync(path.join(backup,game),original);
 // Replace atomically so a browser or OneDrive cannot observe a partial HTML.
 const temporary=file+'.grocery.tmp';fs.writeFileSync(temporary,html);
 for(let attempt=0;;attempt++){
  try{fs.renameSync(temporary,file);break;}
  catch(error){if(attempt>=10)throw error;Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,150);}
 }
}
console.log('Synchronized 24/7 grocery store, supplied seller and lighter college road.');
