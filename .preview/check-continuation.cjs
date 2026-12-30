// Run this after the fourth morning using the same play/save infrastructure.
const assert=require('node:assert/strict');
module.exports=function continuation({w,d,run,tick,advance,verify,act,finish,go,position,pick,elapse,load,checkpoint}){
 const clips=[],proto=w.HTMLMediaElement.prototype,play=proto.play;
 proto.play=function(){
   const match=this.src.match(/continuation\/([\w-]+)\.mp3/);
   if(match)clips.push(match[1]);
   return play.call(this);
 };
 const stages=()=>run('mainMenu.story');
 const q=sel=>d.querySelector(sel);
 const tickUntil=(step,limit=270)=>{
   for(let i=0;i<limit&&run('firstDay.step')!==step;i++)tick();
   verify(step);
 };
 const returned=structuredClone(checkpoint());
 assert.equal(returned.story.step,'returned4');
 advance();tickUntil('submit4',360);advance();
 assert.equal(stages().register4['Алексей'],90);
 assert.equal(stages().register4['Андрей'],65);
 assert.equal(stages().register4['Богдан'],80);
 assert(!run("activeWorld.interactiveClassroomDoors.find(d=>d.number==='108').open"));
 const saved=structuredClone(checkpoint());
 assert.equal(saved.story.step,'submit4');
 function handIn(progress,from,expected){
   const data=structuredClone(saved);
   data.story.notes4={progress,from,minutes:5};
   load(data);advance();
   assert(!run('firstDay.busy'));
   position(21.58,-9.12,-Math.PI/2,-.38);
   act('submitNotebook');
   finish();verify('hint4');
   assert.equal(stages().designScore4,expected);
   assert.equal(stages().register4['Егор'],expected);
   assert.equal(stages().vladScore4,90);
   assert(!q('#firstDay .question').hidden);
 }
 handIn(.5,'board',75);
 for(const id of ['10','13','14','15','16','17','18','19','20','21','22','23','24','25','26','27'])assert(clips.includes(id),id);
 const hint=structuredClone(checkpoint());
 assert.equal(hint.story.step,'hint4');
 elapse(9320);tick();verify('hint4');
 elapse(550);tick();verify('sanya4');
 assert.equal(stages().hint4,'timeout');finish();verify('answer4');
 assert(clips.includes('31')&&clips.includes('33-long'));
 function result(index,score,reply){
    clips.length=0;
    const key=['3','4','2'][index];
    w.dispatchEvent(new w.KeyboardEvent('keydown',{code:'Digit'+key,key}));
    assert.equal(stages().answer4,Number(key));
    finish();verify('return4');
    assert.equal(stages().computingScore4,score);
    assert(clips.includes(reply));assert.equal(clips.includes('40'),reply==='36');
    assert(run("!firstDay.seated&&firstDay.canBoard('college')&&playerBackpack.visible"));
 }
 result(2,65,'37');
 handIn(.19,'board',50);assert(clips.includes('12'));pick(1);finish();verify('answer4');
 assert(clips.includes('28b')&&clips.includes('30')&&clips.includes('31'));
 result(1,65,'36');
 load(hint);finish();verify('hint4');pick(2);finish();verify('answer4');
 assert.equal(stages().hint4,'quiet');assert(clips.includes('31'));
 handIn(1,'bogdan',90);assert(clips.includes('11'));pick(0);finish();verify('answer4');
 assert(clips.includes('28a')&&clips.includes('29')&&clips.includes('32')&&clips.includes('34b'));
 assert.equal(stages().sanyaScore4,80);
 const answer=structuredClone(checkpoint());load(answer);verify('answer4');
 result(0,90,'35');
 console.log('PASS notebook check, all scores, all Sanya hints, 10-second timeout, Egor answers and class saves');
 go('college');advance();
 if(run('gameCash.balance<BUS_ROUTE.fare')){
   run(`{
     for(let i=0;i<18;i++)gameMoney.update(.05);
     const bill=gameMoney.nearestDrop(activeWorld).position;
     C.position.set(bill.x,bill.y+1.7,bill.z+1);feetY=bill.y-.012;
     C.lookAt(bill);yaw=C.rotation.y;pitch=C.rotation.x;C.updateMatrixWorld(true);
   }`);
   act('pickupMoney');advance();
 }
 assert(run('gameCash.balance>=BUS_ROUTE.fare'));
 run(`{
   gameTime.set(4,10,28);
   const bus=busTransit.fleet.get('college');
   for(let i=0;i<155&&!(bus.doors>.95&&bus.phase<6);i++)ride(.5);
   C.position.copy(bus.root.localToWorld(new THREE.Vector3(-2.05,1.7-bus.root.position.y,BUS_DOORS[1])));
   feetY=0;busTransit.act(getInteractionTarget());ride(.8);
   ride(busTransit.rider.arrival+1.3-busTransit.timing.service);
   busTransit.act(getInteractionTarget());ride(3);
 }`);
 assert.equal(run('currentLocation'),'home');
 go('entrance4');go('apartment');advance();finish();advance();verify('unpack4');
 position(-3.2,-1.6);act('putBag');advance();verify('casual4');
 run("playerClothing.equipped='casual';playerClothing.slots[0]='uniform';playerAvatar.setOutfit('casual')");advance();verify('bath4');
 position(-2.86,1.2,0,-.51);act('shower');pick(0);finish();advance();verify('bedroom4');
 position(2.13,-2.33);advance();tick();verify('help4');
 assert(run(`(()=>{
   const scene=activeWorld.scene,bed=scene.userData.laundryBed;
   const pos=name=>scene.getObjectByName(name).getWorldPosition(new THREE.Vector3());
   const shirt=pos('shirt-in-hands'),bottom=pos('laundry-stack-0');
   return [shirt,bottom].every(p=>p.x>bed.left+.24&&p.x<bed.left+1.16&&
     p.z<bed.foot-.21&&p.z>bed.foot-1.23&&Math.abs(p.y-bed.top)<.021);
 })()`),'Both the shirt and the folded stack must sit on the duvet');
 finish();verify('help4');
 const help=structuredClone(checkpoint()),balance=run('gameCash.balance');
 assert.equal(help.story.step,'help4');
 pick(1);finish();advance();verify('news4');assert.equal(run('gameCash.balance'),balance);
 assert(clips.includes('45'));assert.equal(stages().reputation,help.story.reputation-1);
 load(help);finish();pick(0);tickUntil('fold4');
 assert.equal(run('gameCash.balance'),balance+1000);assert.equal(stages().reputation,help.story.reputation+1);
 for(let i=0;i<3;i++){
    const choose=n=>d.querySelectorAll('.foldGame button')[n].click();
    choose(1);assert.equal(stages().folds4,i*4);
    choose(0);choose(1);choose(2);choose(3+i);
    if(i===0){
       const partial=structuredClone(checkpoint());load(partial);verify('fold4');
       assert.equal(stages().folds4,4);assert.equal(run('gameCash.balance'),balance+1000);
    }
 }
 tickUntil('news4');
 assert(!q('.foldGame'));
 for(let i=0;i<95;i++)tick();
 assert.equal(stages().timc4,7);
 run("gamePhone.open();gamePhone.show('whatsapp')");
 assert(q('.secondGroup').textContent.includes('Айнура добавила'));
 q('.secondGroup nav button').click();assert(q('.secondGroup').textContent.includes('Кира добавила'));
 run("gamePhone.show('smartclass')");q('[data-school-tab=grades]').click();
 assert.equal(d.querySelectorAll('.electronicDiary .result').length,3);
 run("gamePhone.close()");advance();verify('sleep4');
 position(-3.64,-4.97,.76,-.63);act('sleepOnSofa');tickUntil('dream5');
 assert.equal(stages().finishedDay4,true);
 assert.equal(run('gameTime.get().day'),5);
 assert.equal(checkpoint().story.step,'dream5');load(checkpoint());advance();verify('dream5');
 proto.play=play;
 console.log('PASS day 4 bus home, shower, both clothing decisions, no duplicate payment, TIMC, diary, sleep and reload');
 require('./check-day-five.cjs')({w,d,run,tick,advance,verify,act,finish,go,position,pick,elapse,load,checkpoint});
};
