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
const previews=Object.fromEntries(Object.entries({cityRhythm:'city-rhythm.webp',weekend:'weekend.webp',winter2021:'winter-2021.webp'}).map(([id,file])=>
 [id,'data:image/webp;base64,'+fs.readFileSync(path.join(root,'assets/shop',file)).toString('base64')]));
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
replace(`  part(-3.62,.15,1.713,-1.48,.23,1.724,steel);
  label('КАССА',mid-2.55,.72,shopFront-1.708,.76,.23,'#9d8370','#f8f0df');
  label('06:00–22:00',mid-2.55,.43,shopFront-1.707,.85,.18,'#9d8370','#f8f0df');
  part(-2.15,1.15,2.03,-1.78,1.18,2.27,steel);
  part(-2.01,1.18,2.10,-1.94,1.38,2.17,steel);
  part(-2.25,1.34,2.13,-1.70,1.68,2.18,steel);
  projection(.49,.27,-1.975,1.51,2.185,new THREE.MeshBasicMaterial({color:0x253b43}),0,Math.PI);
  part(-1.83,1.15,1.82,-1.62,1.22,1.99,steel);
  clothingShop={mid,front:shopFront,counter:{x:mid-2.55,z:shopFront-2.035,height:1.15},stand:[mid-2.55,.12,shopFront-2.93],
   doorway:[mid,shopFront],leaveRoute:[[mid-2.55,shopFront-3.03],[mid-.90,shopFront-3.03],[mid,shopFront-.60],[mid,shopFront+1.30],`,`  part(-3.62,.15,2.346,-1.48,.23,2.357,steel);
  label('КАССА',mid-2.55,.72,shopFront-2.362,.76,.23,'#9d8370','#f8f0df',Math.PI);
  label('06:00–22:00',mid-2.55,.43,shopFront-2.363,.85,.18,'#9d8370','#f8f0df',Math.PI);
  part(-2.15,1.15,1.80,-1.78,1.18,2.04,steel);
  part(-2.01,1.18,1.90,-1.94,1.38,1.97,steel);
  part(-2.25,1.34,1.89,-1.70,1.68,1.94,steel);
  projection(.49,.27,-1.975,1.51,1.885,new THREE.MeshBasicMaterial({color:0x253b43}));
  part(-1.83,1.15,2.08,-1.62,1.22,2.25,steel);
  const stand=[mid-2.55,.12,shopFront-1.085];
  clothingShop={mid,front:shopFront,counter:{x:mid-2.55,z:shopFront-2.035,height:1.15},
   stand,facing:Math.PI,checkout:[mid-2.55,.50,shopFront-2.93],
   doorway:[mid,shopFront],leaveRoute:[[stand[0],stand[2]],[stand[0],shopFront-1.40],[mid-.63,shopFront-1.40],[mid,shopFront-.95],[mid,shopFront+1.30],`);
replace(
 " if(!target){interactionUI.style.display='none';return}",
 " if(clothingStore.updateButton(target)||!target){interactionUI.style.display='none';return}",
);
replace(
 " if(currentLocation==='apartment')momFamily.leave(clockElapsedMs,activeWorld.mom);",
 " clothingStore.close();\n if(currentLocation==='apartment')momFamily.leave(clockElapsedMs,activeWorld.mom);",
);
replace(
 ' if(gameCalendar.opened){playerSprint.update(0,false,false);clockFrame=null;R.render(activeWorld.scene,C);return;}',
 ' if(clothingStore.opened){playerSprint.update(0,false,false);clockFrame=null;R.render(activeWorld.scene,C);return;}\n if(gameCalendar.opened){playerSprint.update(0,false,false);clockFrame=null;R.render(activeWorld.scene,C);return;}',
);
const singleOutfitWardrobe=` wardrobe.hangers=hangers;wardrobe.garments=new Map();
 wardrobe.refreshClothes=function(){
  if(!this.garments.has(playerClothing.stored)){const garment=createWardrobeGarment(playerClothing.stored);this.garments.set(playerClothing.stored,garment);hangers[1].add(garment);}
  for(const [outfit,garment] of this.garments)garment.visible=outfit===playerClothing.stored;
  this.activeGarment=this.garments.get(playerClothing.stored);
 };`;
const multiOutfitWardrobe=` wardrobe.hangers=hangers;wardrobe.garments=new Map();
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
 };`;
const previousHangerLayout=` const defaultHangerX=hangers.map(hanger=>hanger.position.x);
 wardrobe.refreshClothes=function(){
  const packed=playerClothing.slots.length>=3;
  const spacedX=[1.21,1.55,1.72,1.89];
  for(const [index,hanger] of hangers.entries()){
   hanger.position.x=packed?spacedX[index]:defaultHangerX[index];
   hanger.rotation.y=Math.PI+(packed&&index===2&&playerClothing.slots.length===3?Math.PI/2:.18);
  }`;
const hangerLayout=` const defaultHangerX=hangers.map(hanger=>hanger.position.x);
 wardrobe.refreshClothes=function(){
  const count=playerClothing.slots.length;
  const hangerX=count===4?[1.20,1.445,1.685,1.92]:count===3?[1.21,1.55,1.72,1.89]:defaultHangerX;
  for(const [index,hanger] of hangers.entries()){
   hanger.position.x=hangerX[index];
   const angle=count===4?.94:count===3&&index===2?Math.PI/2:.18;
   hanger.rotation.y=Math.PI+angle;
  }`;
if(html.includes(normalize(previousHangerLayout)))replace(previousHangerLayout,hangerLayout);
else replace(html.includes(normalize(multiOutfitWardrobe))?multiOutfitWardrobe:singleOutfitWardrobe,
 multiOutfitWardrobe.replace(' wardrobe.refreshClothes=function(){',hangerLayout));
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
