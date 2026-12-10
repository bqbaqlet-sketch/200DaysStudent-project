import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const file=path.join(root,fs.readdirSync(root).find(name=>name!=='index.html'&&name.endsWith('.html')));
const original=fs.readFileSync(file,'utf8'),nl=original.includes('\r\n')?'\r\n':'\n';
const read=name=>fs.readFileSync(path.join(root,name),'utf8').trim();
const normalize=value=>value.replace(/\r?\n/g,nl);
let html=original;
function replace(before,after){
 before=normalize(before);after=normalize(after);
 if(html.includes(after))return;
 if(html.split(before).length!==2)throw Error('Missing or ambiguous food shop hook: '+before.slice(0,90));
 html=html.replace(before,()=>after);
}
function embed(begin,end,source,anchor){
 const block=normalize([begin,source,end].join('\n')),first=html.indexOf(begin);
 if(first<0){replace(anchor,block+nl+anchor);return;}
 const last=html.indexOf(end,first);
 if(last<0)throw Error('Missing '+end);
 html=html.slice(0,first)+block+html.slice(last+end.length);
}

const sellers=Object.fromEntries(['cafeteria','kiosk'].map(id=>[id,JSON.parse(read('assets/characters/food-sellers/'+id+'.json'))]));
embed('/* BEGIN FOOD_SHOP_STYLE */','/* END FOOD_SHOP_STYLE */',read('assets/shop/food-shop.css'),'</style>');
embed('// BEGIN FOOD_SHOP','// END FOOD_SHOP',[
 'const foodSellerAssets='+JSON.stringify(sellers)+';',read('assets/shop/food-shop.js'),
 'const foodShop=createFoodShop();window.foodShop=foodShop;',
 "installFoodSeller(locations.college,'college');locations.college.updateCharacters(null,true);"
].join('\n'),'// BEGIN MAIN_MENU_RUNTIME');
replace(' if(window.gamePhone?.opened)return null;',
 ' if(window.foodShop?.opened)return null;\n if(window.gamePhone?.opened)return null;');
replace(' const shopTarget=clothingStore.target();if(shopTarget)return shopTarget;',
 ' const foodTarget=window.foodShop?.target();if(foodTarget)return foodTarget;\n const shopTarget=clothingStore.target();if(shopTarget)return shopTarget;');
replace(" if(target.action==='buyClothes'){cancelInteraction();clothingStore.open();return;}",
 " if(target.action==='buyFood'){cancelInteraction();foodShop.open();return;}\n if(target.action==='buyClothes'){cancelInteraction();clothingStore.open();return;}");
replace(' clothingStore.close();window.gamePhone?.close();',' window.foodShop?.close();clothingStore.close();window.gamePhone?.close();');
replace(' installCampusCrowd(activeWorld,id);',' installFoodSeller(activeWorld,id);\n installCampusCrowd(activeWorld,id);');
replace(' if(window.gamePhone?.opened){playerSprint.update(0,false,false);clockFrame=null;gamePhone.render(t);return;}',
 ' if(window.foodShop?.opened){playerSprint.update(0,false,false);clockFrame=null;R.render(activeWorld.scene,C);return;}\n if(window.gamePhone?.opened){playerSprint.update(0,false,false);clockFrame=null;gamePhone.render(t);return;}');
replace(' const baseColor=texture(maps.color),surface=compact?null:texture(maps.surface);\n const material=new THREE.MeshStandardMaterial({map:baseColor,normalMap:compact?null:texture(maps.normal),\n  normalScale:new THREE.Vector2(.8,.8),roughnessMap:surface,metalnessMap:surface,roughness:compact?.85:1,metalness:compact?0:1,',
 ' const baseColor=texture(maps.color),surface=compact||!maps.surface?null:texture(maps.surface);\n const material=new THREE.MeshStandardMaterial({map:baseColor,normalMap:compact||!maps.normal?null:texture(maps.normal),\n  normalScale:new THREE.Vector2(.8,.8),roughnessMap:surface,metalnessMap:surface,roughness:surface?1:.85,metalness:surface?1:0,');
new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
if(html!==original){
 const temp=file+'.food.tmp';fs.writeFileSync(temp,html);
 for(let attempt=0;;attempt++){
  try{fs.renameSync(temp,file);break;}
  catch(error){if(attempt===12)throw error;Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,200);}
 }
}
