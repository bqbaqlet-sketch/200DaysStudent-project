import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const main=path.join(root,fs.readdirSync(root).find(name=>name!=='index.html'&&name.endsWith('.html')));
const original=fs.readFileSync(main,'utf8'),newline=original.includes('\r\n')?'\r\n':'\n';
const read=name=>fs.readFileSync(path.join(root,'assets/shop',name),'utf8').trim();
const normalize=text=>text.replace(/\r?\n/g,newline);
let html=original;
function replace(before,after){
 before=normalize(before);after=normalize(after);
 if(html.includes(after))return;
 if(html.split(before).length!==2)throw Error('Missing or ambiguous shop hook: '+before.split(newline)[0]);
 html=html.replace(before,()=>after);
}
function embed(begin,end,content,anchor){
 const first=html.indexOf(begin),block=normalize([begin,content,end].join('\n'));
 if(first<0){replace(anchor,block+newline+anchor);return;}
 const last=html.indexOf(end,first);
 if(last<0)throw Error('Missing shop block end');
 html=html.slice(0,first)+block+html.slice(last+end.length);
}
embed('/* BEGIN CLOTHING_SHOP_STYLE */','/* END CLOTHING_SHOP_STYLE */',read('clothing-shop.css'),'</style>');
const previews={cityRhythm:'data:image/webp;base64,'+fs.readFileSync(path.join(root,'assets/shop/city-rhythm.webp')).toString('base64')};
embed('// BEGIN CLOTHING_SHOP','// END CLOTHING_SHOP',
 ['const CLOTHING_PREVIEWS='+JSON.stringify(previews)+';',read('clothing-shop.js')].join('\n'),
 'const gameCalendar=createGameCalendar();');
replace(
 'function getInteractionTarget(){',
 'function getInteractionTarget(){\n if(clothingStore.opened)return null;',
);
replace(
 ' const playTarget=activeWorld.playground?.target();if(playTarget)return playTarget;',
 ' const playTarget=activeWorld.playground?.target();if(playTarget)return playTarget;\n const shopTarget=clothingStore.target();if(shopTarget)return shopTarget;',
);
replace(
 " gameAudio?.interact(target);\n if(target.action==='bathroomBusy')",
 " if(target.action==='buyClothes'){cancelInteraction();clothingStore.open();return;}\n gameAudio?.interact(target);\n if(target.action==='bathroomBusy')",
);
replace(
 " if(currentLocation==='apartment')momFamily.leave(clockElapsedMs,activeWorld.mom);",
 " clothingStore.close();\n if(currentLocation==='apartment')momFamily.leave(clockElapsedMs,activeWorld.mom);",
);
replace(
 ' if(gameCalendar.opened){playerSprint.update(0,false,false);clockFrame=null;R.render(activeWorld.scene,C);return;}',
 ' if(clothingStore.opened){playerSprint.update(0,false,false);clockFrame=null;R.render(activeWorld.scene,C);return;}\n if(gameCalendar.opened){playerSprint.update(0,false,false);clockFrame=null;R.render(activeWorld.scene,C);return;}',
);
replace(` wardrobe.hangers=hangers;wardrobe.garments=new Map();
 wardrobe.refreshClothes=function(){
  if(!this.garments.has(playerClothing.stored)){const garment=createWardrobeGarment(playerClothing.stored);this.garments.set(playerClothing.stored,garment);hangers[1].add(garment);}
  for(const [outfit,garment] of this.garments)garment.visible=outfit===playerClothing.stored;
  this.activeGarment=this.garments.get(playerClothing.stored);
 };`,` wardrobe.hangers=hangers;wardrobe.garments=new Map();
 const clothingHangers=[hangers[1],hangers[3],hangers[0],hangers[2]];
 wardrobe.refreshClothes=function(){
  for(const garment of this.garments.values())garment.parent?.remove(garment);
  this.hangingGarments=playerClothing.slots.map((outfit,slot)=>{
   if(!this.garments.has(outfit))this.garments.set(outfit,createWardrobeGarment(outfit));
   const garment=this.garments.get(outfit);
   clothingHangers[slot].add(garment);
   return garment;
  });
  this.activeGarment=this.hangingGarments[0];
 };`);
replace(`  const hit=clothingRay.intersectObjects([this.activeGarment,...wardrobeLeaves.map(leaf=>leaf.leaf)])[0];
  if(!hit||hit.object!==this.activeGarment)return null;
  return {id:'wardrobe-outfit',allowed:true,action:'outfit',outfit:playerClothing.stored,caption:'Переодеться',
   hint:PLAYER_OUTFITS[playerClothing.stored]+' · Удерживайте E или одежду'};`,`  const hit=clothingRay.intersectObjects([...this.hangingGarments,...wardrobeLeaves.map(leaf=>leaf.leaf)])[0];
  const slot=this.hangingGarments.indexOf(hit?.object);
  if(slot<0)return null;
  const outfit=playerClothing.slots[slot];
  return {id:'wardrobe-outfit-'+slot,allowed:true,action:'outfit',outfit,slot,caption:'Переодеться',
   hint:PLAYER_OUTFITS[outfit]+' · Удерживайте E или одежду'};`);
replace(`  }else if(target.action==='outfit'&&currentLocation==='apartment'&&target.outfit===playerClothing.stored){
   [playerClothing.equipped,playerClothing.stored]=[playerClothing.stored,playerClothing.equipped];
   playerAvatar.setOutfit(playerClothing.equipped);activeWorld.wardrobe.refreshClothes();
   showNotice(playerClothing.equipped==='uniform'?'Вы надели форму':'Вы надели повседневную одежду',1800);updateInteraction(performance.now());`,`  }else if(target.action==='outfit'&&currentLocation==='apartment'&&target.outfit===playerClothing.slots[target.slot]){
   playerAvatar.setOutfit(target.outfit);
   playerClothing.slots[target.slot]=playerClothing.equipped;
   playerClothing.equipped=target.outfit;
   activeWorld.wardrobe.refreshClothes();
   showNotice('Надето · '+PLAYER_OUTFITS[target.outfit],1800);updateInteraction(performance.now());`);
new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
if(html!==original)fs.writeFileSync(main,html);
console.log('Clothing shop synchronized');
