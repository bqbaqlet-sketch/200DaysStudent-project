import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {optimizeLoaders} from './lib/optimize-loaders.mjs';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const file=path.join(root,fs.readdirSync(root).find(name=>name.endsWith('.html')&&name!=='index.html'));
let html=fs.readFileSync(file,'utf8');
const nl=html.includes('\r\n')?'\r\n':'\n';
function embed(start,end,files) {
  const first=html.indexOf(start),last=html.indexOf(end,first);
  if(first<0||last<first)throw Error('Missing story markers: '+start);
  const code=files.map(name=>fs.readFileSync(path.join(root,'assets/story',name),'utf8').trim());
  html=html.slice(0,first)+[start,...code,end].join('\n').replace(/\r?\n/g,nl)+html.slice(last+end.length);
}
embed('/* BEGIN FIRST_DAY */','/* END FIRST_DAY */',['day-one.css','second.css','third.css','evening.css','fourth.css','choices.css','fifth.css','college-five.css','friday.css']);
embed('// BEGIN FIRST_DAY','// END FIRST_DAY',[
  'dialogue.js','guide.js','actors.js','choices.js','scenes.js','second-lines.js','schoolwork.js',
  'second-phone.js','second-class.js','second-sport.js','day-two.js',
  'third-lines.js','third-board.js','english-lines.js','english-board.js','english-gesture.js','english-class.js',
  'recess.js','kitchen.js','dishwashing.js','evening.js','third-class.js','day-three.js',
  'fourth-lines.js','design-board.js','writing-hands.js','notebooks.js','design-class.js',
  'continuation-lines.js','review-four.js','quiz-four.js','home-four.js','day-four.js',
  'attendance.js','lock-108.js','college-lines.js','chairs-108.js','college-five.js',
  'pharmacist-asset.js','pharmacy.js','friday-lesson.js','friday-class.js','friday-props.js','friday-home.js','day-five.js','day-one.js'
]);
embed('/* BEGIN NEEDS_STYLE */','/* END NEEDS_STYLE */',['../survival/player-needs.css']);
embed('/* BEGIN SEASON_WEATHER_STYLE */','/* END SEASON_WEATHER_STYLE */',['../weather/weather.css']);
embed('// BEGIN NEEDS_RUNTIME','// END NEEDS_RUNTIME',['../survival/needs.js','../survival/player-needs.js']);
// The chapter selector, checkpoint loader and audio hooks ship in the same HTML.
function refresh(start,end,name,includeEnd=false){
  const first=html.indexOf(start),last=html.indexOf(end,first);
  if(first<0||last<first)throw Error('Missing block: '+name);
  const source=fs.readFileSync(path.join(root,'assets',name),'utf8').trim().replace(/\r?\n/g,nl);
  html=html.slice(0,first)+source+(includeEnd?'':nl)+html.slice(last+(includeEnd?end.length:0));
}
refresh('<!-- BEGIN MAIN_MENU_UI -->','<!-- END MAIN_MENU_UI -->','menu/main-menu.html',true);
refresh('function createGameFrontEnd(){','frontEnd=createGameFrontEnd();','menu/main-menu.js');
refresh('function createSeasonAudio(){','function createSeasonVisuals(','weather/season-audio.js');
refresh('function createGameWeather(){','const gameWeather=createGameWeather();','weather/weather-runtime.js');
refresh('const PLAYER_CHARACTER=Object.freeze(','// END PLAYER_CHARACTER','characters/player/player-runtime.js');
refresh('function buildDirector110Routine(','// END LARISA_ROUTINE','characters/larisa/larisa-runtime.js');
refresh('function createApartmentDining(','const apartmentMomSchedule=','characters/mom/mom-dining.js');
refresh('function createApartmentLivingRoom(','// END APARTMENT_ESSENTIALS','apartment/living-room.js');
refresh('let backpackGraphics=null;','function createInventoryInterface(){','items/backpack/backpack-runtime.js');
// Keep Egor's chair as a movable group, like the other occupied desks in room 108.
html=html.replace('z+side*.285,seat?.id);',"z+side*.285,besideBogdan?'egor-108':seat?.id);");
if(!html.includes("besideBogdan?'egor-108'"))throw Error('Missing chair beside Bogdan');
refresh('const apartmentMomSchedule=[','// END APARTMENT_MOM','characters/mom/mom-runtime.js');
refresh('function createMomFamily(){','const momFamily=createMomFamily();window.momFamily=momFamily;','characters/mom/mom-family.js',true);
refresh('const CLOTHING_SELLER=Object.freeze(','// END CLOTHING_SELLER','characters/clothing-seller/seller-runtime.js');
roomEdit("kind:'pharmacy'}","kind:'pharmacy',interior:'Аптека'}");
roomEdit('buildClothingShop(marketShops[2]);','buildClothingShop(marketShops[2]);'+nl+
 ' const updatePharmacy5=buildPharmacy5({scene,box,mat,label,walkSurfaces});');
roomEdit('playground.update(dt);ensureClothingSeller()', 'playground.update(dt);updatePharmacy5(clockElapsedMs,player);ensureClothingSeller()');
roomEdit('playground.resume();ensureClothingSeller()', 'playground.resume();updatePharmacy5(clockElapsedMs,player);ensureClothingSeller()');
roomEdit('return {attach,update,move,target,act,blocks,audibleBus,get aboard()',
  'return {attach,update,move,target,act,blocks,audibleBus,finishDay(){if(!rider)return;rider=null;fadeAmount=0;fade.style.opacity="0";fade.style.visibility="hidden";setPassengerUI(false);resetInput();},get aboard()');
roomEdit([
 'box(x-w,.248,z-d,x+w,1.151,z+d,body,true);',
 '  box(x-w-.037,1.097,z-d-.028,x+w+.037,1.162,z+d+.028,dumpsterLid);',
 '  box(x-w+.016,1.158,z-d+.017,x+w-.016,1.202,z+d-.017,dumpsterLid);',
 '  for(const a of [-.31,-.155,0,.155,.31])box(x+a-.011,1.201,z-d+.078,x+a+.011,1.224,z+d-.075,metalTrim);'
].join(nl),[
 'box(x-w,.248,z-d,x+w,.297,z+d,body,true);',
 '  for(const s of [-1,1]){',
 '   box(x-w,.295,z+s*(d-.018)-.018,x+w,1.117,z+s*(d-.018)+.018,body,true);',
 '   box(x+s*(w-.018)-.018,.295,z-d,x+s*(w-.018)+.018,1.117,z+d,body,true);',
 '  }',
 '  hingeLid5(scene,x,z,w,d,dumpsterLid,metalTrim);'
].join(nl));
roomEdit('  rod([x-.34,1.181,z+d+.05],[x+.34,1.181,z+d+.05],.019,metalTrim);','  // The handle follows the lid in hingeLid5.');
// Room 108 is authored in the HTML. Keep empty chairs movable too, and expose
// the existing shadow and home position instead of building duplicate props.
function roomEdit(original,replacement){
  if(html.includes(replacement))return;
  if(!html.includes(original))throw Error('Room 108 anchor missing: '+original);
  html=html.replace(original,replacement);
}
roomEdit("besideBogdan?'egor-108':seat?.id);","besideBogdan?'egor-108':seat?.id??'spare-'+x+'-'+z+'-'+side);");
roomEdit('if(seat)seat.chair=chair;', 'chair.userData.desk108={x,z,side,home:chair.position.x};if(seat)seat.chair=chair;');
roomEdit('return {update,root,model,chair,arrivalMinute,sequence,seated,','return {update,root,model,chair,shadow,arrivalMinute,sequence,seated,');
roomEdit('if(sync){classroom108Crossing.reset();room110Interaction.crossing.reset()}',
  'if(sync){classroom108Crossing.reset();room110Interaction.crossing.reset()}'+nl+
  '  if(window.firstDay?.second?.owns108)return;');
roomEdit('const scheduled=(clockMs%dayMs-arrivalMinute*REAL_MS_PER_GAME_MINUTE)/1000;',
  "const scheduled=root.userData.sick108?-1:(clockMs%dayMs-arrivalMinute*REAL_MS_PER_GAME_MINUTE)/1000;");
roomEdit('for(const actor of arrivals)actor.update(clockElapsedMs,player,sync);',
  'if(student108Seats.registerDay!==gameTime.get().day){'+nl+
  '   student108Seats.registerDay=gameTime.get().day;const sick=sickStudents108(student108Seats.registerDay);'+nl+
  '   for(const a of [...arrivals,kira108,eva108,alan108,boris108])if(a.chair?.userData.desk108)a.root.userData.sick108=sick.includes(a.name);'+nl+
  '  }'+nl+'  for(const actor of arrivals)actor.update(clockElapsedMs,player,sync);');
refresh('const CAMPUS_CROWD_LAYOUT={','// END CAMPUS_CROWD','characters/campus-crowd/crowd-runtime.js');
refresh('const KIRA=Object.freeze(','// END KIRA_108','characters/kira/kira-runtime.js');
refresh('const EVA=Object.freeze(','// END EVA_108','characters/eva/eva-runtime.js');
refresh('function gateStudentArrivalAfter(','// END STUDENT_ARRIVAL_DEPENDENCY','characters/shared/student-arrival-dependency.js');
// The standard door chooser can toggle a leaf without passing through completeInteraction.
roomEdit('for(const candidate of activeWorld.interactiveClassroomDoors??[]){',
  'for(const candidate of activeWorld.interactiveClassroomDoors??[]){'+nl+
  "  if(candidate.number==='108'&&window.firstDay?.second?.owns108)continue;");
refresh('function createInventoryInterface(){','installPlayerBackpack();','apartment/inventory-ui.js');
refresh('const FOOD_MENU=[','const foodShop=createFoodShop();','shop/food-shop.js');
const inventory=fs.readFileSync(path.join(root,'assets/apartment/inventory-calendar.js'),'utf8');
const begin='function createPlayerInventory(){',end='function gameDate(';
if(![html,inventory].every(s=>s.includes(begin)&&s.indexOf(end,s.indexOf(begin))>0))throw Error('Missing inventory block');
html=html.slice(0,html.indexOf(begin))+inventory.slice(inventory.indexOf(begin),inventory.indexOf(end)).replace(/\r?\n/g,nl)+html.slice(html.indexOf(end,html.indexOf(begin)));
// NPCs outside scripted scenes share the notice element with interaction hints.
html=html.replace('function showNotice(text,duration=2500){notice.textContent=text;',
  "function showNotice(text,duration=2500,spoken=false){notice.classList.toggle('spokenLine',spoken);notice.textContent=text;")
  .replace(/showNotice\((line|voice)\.text,/g,'showSpokenLine($1.text,');
// Replace the old flat imitation once. The inset and its props are built at world scale.
if(!html.includes('const kitchenSink=buildKitchenSink(')){
  const start=html.indexOf(' // Мойка — металлический борт');
  const end=html.indexOf(' box(2.28,.875',start);
  if(start<0||end<start)throw Error('Missing original kitchen counter');
  html=html.slice(0,start)+html.slice(end);
  html=html.replace('box(x,.06,.07,x+.48,.82,.55,p.gray,true);box(x,.82,.06,x+.49,.87,.57,p.counter);',
    'box(x,.06,.07,x+.48,i<2?.665:.82,.55,p.gray,true);if(i>=2)box(x,.82,.06,x+.49,.87,.57,p.counter);')
    .replace(' const dining=createApartmentDining(', ' const kitchenSink=buildKitchenSink(scene,floorScale,p.counter);'+nl+' const dining=createApartmentDining(')
    .replace('wardrobe,mom,dining,livingRoom,kitchenChairs','wardrobe,mom,dining,kitchenSink,livingRoom,kitchenChairs');
}
// endDetail keeps furniture at its original size around the scaled floor anchor.
if(!html.includes('scene.userData={laundryBed:')){
  const apartment='scene.userData={floor:2,entrance:4,door:APARTMENT_DOOR.id';
  if(!html.includes(apartment))throw Error('Apartment metadata missing');
  html=html.replace(apartment,'scene.userData={laundryBed:{left:3.15*(floorScale-1)+1.73,foot:bedZ*floorScale+2.38,top:.70},floor:2,entrance:4,door:APARTMENT_DOOR.id');
}
html=optimizeLoaders(html);
new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
fs.writeFileSync(file,html);
