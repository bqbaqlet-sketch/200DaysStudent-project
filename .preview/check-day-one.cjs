// Exercise real actions, both bus rides and progression. Skip audio playback and walking between stations.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');

const {JSDOM}=require('jsdom'),realThree=require('three');
const file=fs.readdirSync('.').find(f => f !== 'index.html' && f.endsWith('.html')),html=fs.readFileSync(file,'utf8');
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
new vm.Script(script);
const dom=new JSDOM(html.replace(/<script[\s\S]*?<\/script>/g,''),{runScripts:'outside-only',pretendToBeVisual:true});
const w=dom.window,d=w.document,context=dom.getInternalVMContext();let clock=1000;
require('./mock-media.cjs')(w);
Object.defineProperty(w.performance,'now',{value:()=>clock});
Object.defineProperty(d.documentElement,'clientWidth',{value:1280});
Object.defineProperty(d.documentElement,'clientHeight',{value:800});
w.requestAnimationFrame=()=>0;
const ctx=new Proxy({createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},
 {get:(target,key)=>target[key]||(()=>{})});
w.HTMLCanvasElement.prototype.getContext=()=>ctx;
w.HTMLCanvasElement.prototype.getBoundingClientRect=()=>({left:0,top:0,width:1280,height:800});
class Renderer{
 constructor(){this.domElement=d.createElement('canvas');this.info={render:{calls:0,triangles:0}}}
 setPixelRatio(){} setSize(width,height){this.domElement.width=width;this.domElement.height=height}
 render(scene,camera){scene.updateMatrixWorld(true);camera.updateMatrixWorld(true)}
}

w.THREE={...realThree,WebGLRenderer:Renderer};w.AudioContext=require('./mock-audio-context.cjs');
const evaluate=code=>vm.runInContext(code,context);
evaluate(script);
Object.defineProperty(w.HTMLMediaElement.prototype,'ended',{configurable:true,get(){return true}});
const run=evaluate;
const tick=()=>{clock+=320;run("firstDay.frame(performance.now())")};
const advance=()=>run('mainMenu.updateStory()');
const verify=step=>{
 assert.equal(run('mainMenu.story.step'),step);
};
const finish=()=>{for(let i=0;i<160&&run('firstDay.busy')&&d.querySelector('.question').hidden;i++)tick();};
const go=(loc)=>{run("switchLocation('"+loc+"',{fresh:true,exitingCollege:true,fromApartment:true});activeWorld.scene.updateMatrixWorld(true)");advance()};
const position=(x,z,yaw=0,pitch=0)=>run('C.position.set('+x+',1.7,'+z+');feetY=0;yaw='+yaw+';pitch='+pitch+';C.rotation.set(pitch,yaw,0);C.updateMatrixWorld(true)');
const act=action=>{
 const real=run('getInteractionTarget()?.action');
 assert.equal(real,action);
 run('completeInteraction(getInteractionTarget())');
};
const pick=n=>{const buttons=d.querySelectorAll('#firstDay .answers button');assert(!d.querySelector('#firstDay .question').hidden);buttons[n].click();};
run("mainMenu.start('story')");
d.getElementById('beginChapter').click();
verify('dream');
for(let i=0;i<12;i++){clock+=350;d.querySelector('#firstDay .dream').click();}
finish();advance();verify('shower');

assert(!run('hit(C.position.x,C.position.z)'));
position(-2.84,1.63,0,-.8);
act('shower');pick(1);verify('shower');act('shower');pick(0);finish();advance();verify('dress');
assert.equal(run('gameTime.get().minuteOfDay'),520);
act('shower');pick(0);finish();advance();verify('dress');
assert.equal(run('gameTime.get().minuteOfDay'),525);
run("playerClothing.equipped='uniform';playerAvatar.setOutfit('uniform');playerClothing.slots[0]='casual'");
advance();verify('bag');run('playerInventory.equipBackpack()');advance();verify('essentials');
run("playerInventory.collect('intercomKey');playerInventory.collect('watch')");advance();verify('money');
position(0,2.91);act('exitApartment');finish();verify('leave');assert.equal(run('gameCash.balance'),500);
go('entrance4');verify('stairs');go('home');verify('bus');
run(`
function ride(seconds){
 for(let t=0;t<seconds-1e-8;){
 const dt=Math.min(.05,seconds-t);t+=dt;clockElapsedMs+=dt*1000;busTransit.update(dt);mainMenu.updateStory();
 }publishGameClock();updateInteraction(performance.now());
}
gameTime.set(1,8,52);
const homeBus=busTransit.fleet.get('home');
C.position.copy(homeBus.root.localToWorld(new THREE.Vector3(-2.05,1.7-homeBus.root.position.y,BUS_DOORS[1])));
feetY=0;
busTransit.act(getInteractionTarget());ride(.8);
ride(busTransit.rider.arrival+1.3-busTransit.timing.service);
busTransit.act(getInteractionTarget());ride(3);
`);
advance();verify('college');run('gameTime.set(1,9,42)');
assert(run("firstDay.handle({action:'enterCollege2'})"));
go('college1');
position(21.6,-3.45);advance();

run("openDoorChoices();knockAtDoor()");finish();
assert.equal(run('firstDay.step'),'enter');
position(21.6,-5.96);advance();finish();advance();
assert.equal(run('firstDay.step'),'seat');
position(16.08,-7.91);act('daySeat');finish();advance();act('meetBogdan');finish();advance();

assert.equal(run('firstDay.step'),'restroom');
assert(!run('hit(C.position.x,C.position.z)'));
assert.equal(run('playerNeeds.readings.toilet'),0);
position(-22.61,1.81);act('useNeedsStation');advance();
assert.equal(run('firstDay.step'),'cafeteria');
assert.equal(run('playerNeeds.readings.thirst+playerNeeds.readings.hunger'),0);
go('college');go('college2');
position(7.07,-8.10);advance();advance();finish();pick(0);finish();

assert.equal(run('firstDay.step'),'counter');
assert.equal(run('mainMenu.story.misha'),'helped');
assert.equal(run('gameCash.balance'),350);
position(8.52,-7.99,Math.PI);act('buyFood');
for(const id of ['bun','water'])d.querySelector('[data-food-item="'+id+'"]').click();
run('foodShop.close()');advance();

assert.equal(run('firstDay.step'),'eat');
run("for(const item of ['food-bun','food-water'])playerInventory.use(playerInventory.slots.indexOf(item))");advance();

verify('return');assert(run('playerNeeds.save()'));
go('college');
run(`
gameTime.set(1,11,23);
const collegeBus=busTransit.fleet.get('college');
C.position.copy(collegeBus.root.localToWorld(new THREE.Vector3(-2.05,1.7-collegeBus.root.position.y,BUS_DOORS[1])));
feetY=0;
busTransit.act(getInteractionTarget());ride(.8);
ride(busTransit.rider.arrival+1.3-busTransit.timing.service);
busTransit.act(getInteractionTarget());ride(3);
`);
assert.equal(run('currentLocation'),'home');
assert.equal(run('gameCash.balance'),50);
go('entrance4');go('apartment');finish();verify('casual');
run("playerClothing.equipped='casual';playerAvatar.setOutfit('casual')");advance();
assert.equal(run('firstDay.step'),'stroll');
go('entrance4');go('home');position(14.8,8);advance();

run(`
for(let i=0;i<18;i++)gameMoney.update(.05);
const bill=gameMoney.nearestDrop(activeWorld).position;
C.position.set(bill.x,bill.y+1.7,bill.z+1);
feetY=bill.y-.012;
C.lookAt(bill);
yaw=C.rotation.y;pitch=C.rotation.x;C.updateMatrixWorld(true);
`);
act('pickupMoney');verify('shops');
assert.equal(run('gameCash.balance'),150);
position(84,-12);advance();position(46,31.95);advance();
go('entrance4');go('apartment');advance();
position(4.57,2.25);act('diningSit');
run('for(let i=0;i<340;i++)activeWorld.dining.update(.05)');
act('diningExit');run('for(let i=0;i<30;i++)activeWorld.dining.update(.05)');advance();

verify('phone');
position(-3.64,-4.97,.76,-.63);act('sleepOnSofa');
assert.equal(run('gameTime.get().day'),1);
run('gamePhone.open()');tick();pick(0);pick(0);
run("gamePhone.show('alarm')");d.querySelector('#phoneAlarmToggle').click();run('gamePhone.close()');advance();

position(-3.64,-4.97,.76,-.63);
act('sleepOnSofa');advance();
assert.equal(run('firstDay.step'),'complete');
assert.equal(run('gameTime.get().day'),2);
assert.equal(run('gameTime.get().minuteOfDay'),420);
w.close();
console.log('PASS day one through the alarm on day two');
