const assert=require('node:assert/strict');
module.exports=function eveningCheck({w,d,run,tick,advance,verify,act,finish,go,position,pick,elapse,load,checkpoint,missed}){
  const voice=[];
  const proto=w.HTMLMediaElement.prototype,play=proto.play;
  proto.play=function(){
    const match=this.src.match(/evening\/(\d+)\.mp3/);
    if(match)voice.push(+match[1]);
    return play.call(this);
  };
  run("mainMenu.start('story',false,null,'evening')");
  for(let i=0;i<34;i++){
    tick();
    const chatter=d.querySelector('#firstDay .recessTalk').textContent;
    assert(!/директор|Лариса/i.test(chatter));
  }
  finish();advance();verify('return3');
  assert.deepEqual(voice.splice(0),[1]);
  load(missed);finish();advance();verify('return3');
  assert(run('mainMenu.story.mathCancelled&&firstDay.canBoard("college")'));
  assert.deepEqual(voice,[1]);
  run("showSpokenLine('Тест',400)");
  assert(d.querySelector('#notice.spokenLine'));
  run("showNotice('Тест')");
  assert(!d.querySelector('#notice.spokenLine'));
  assert(!d.querySelector('#firstDay .recessTalk').textContent.includes('директор'));
  for(const [hour,expected] of [[8,true],[9,false],[10,false],[12,true]]){
    run('activeWorld.director110.update((2880+'+hour+'*60+8)*REAL_MS_PER_GAME_MINUTE,true)');
    assert.equal(run("activeWorld.director110.root.getObjectByName('director-110-attendance-sheet').visible"),expected);
  }
  const dismissal=checkpoint();
  go('college');advance();
  if(run('gameCash.balance<BUS_ROUTE.fare')){
    run(`
      for(let i=0;i<18;i++)gameMoney.update(.05);
      const eveningBill=gameMoney.nearestDrop(activeWorld).position;
      C.position.set(eveningBill.x,eveningBill.y+1.7,eveningBill.z+1);
      feetY=eveningBill.y-.012;C.lookAt(eveningBill);yaw=C.rotation.y;pitch=C.rotation.x;C.updateMatrixWorld(true);
    `);
    act('pickupMoney');advance();
  }
  assert(run('gameCash.balance>=BUS_ROUTE.fare'));
  run(`
    gameTime.set(3,10,28);
    const bus3=busTransit.fleet.get('college');
    for(let i=0;i<155&&!(bus3.doors>.95&&bus3.phase<6);i++)ride(.5);
    C.position.copy(bus3.root.localToWorld(new THREE.Vector3(-2.05,1.7-bus3.root.position.y,BUS_DOORS[1])));
    feetY=0;busTransit.act(getInteractionTarget());ride(.8);
    ride(busTransit.rider.arrival+1.3-busTransit.timing.service);
    busTransit.act(getInteractionTarget());ride(3);
  `);
  assert.equal(run('currentLocation'),'home');
  go('entrance4');go('apartment');advance();
  if(run('playerInventory.backpackEquipped')){
    verify('unpack3');position(-3.2,-1.6);act('putBag');advance();
  }
  if(run("playerClothing.equipped!=='casual'")){
    verify('casual3');
    run("playerClothing.equipped='casual';playerAvatar.setOutfit('casual')");advance();
  }
  finish();advance();verify('dinner3');
  const saved=checkpoint();
  assert.equal(saved.story.step,'dinner3');
  function eat(){
    position(4.57,2.25);act('diningSit');
    run('for(let i=0;i<310;i++)activeWorld.update(.05,null)');
    advance();finish();
    assert(run('activeWorld.dining.occupied&&activeWorld.mom.activity==="eat"&&firstDay.busy'));
    const time=run('clockElapsedMs');
    elapse(180000);tick();assert.equal(run('clockElapsedMs'),time);
    assert(d.querySelector('#storyQuestion').textContent.includes('Помыть посуду'));
  }
  function readGroup(asked){
    verify('chat3');
    run("gamePhone.open();gamePhone.show('whatsapp')");
    for(let i=0;i<173;i++)tick();
    const text=d.querySelector('.secondGroup').textContent;
    assert(text.includes('3 сентября')&&text.includes('Любовь заболела')&&text.includes('Голосуйте за меня'));
    assert.equal(text.includes('есть парень'),asked);
    run('gamePhone.close()');advance();verify('alarm3');
    assert(run('firstDay.handle({action:"sleepOnSofa"})'));
  }
  eat();pick(1);verify('reply3');finish();advance();
  assert.deepEqual(voice,[1,2,4,5]);
  assert.equal(run('mainMenu.story.reputation'),saved.story.reputation-1);
  assert(!run('activeWorld.dining.occupied||activeWorld.kitchenSink.flow.visible'));
  assert.equal(d.querySelector('.familyMemory').textContent,'Мама это запомнила');
  readGroup(true);
  const alt=structuredClone(saved);alt.story.choices.bogdanQuestion.answer='stopped';
  load(alt);eat();pick(0);finish();verify('dishes3');
  assert.deepEqual(voice.slice(-2),[2,3]);
  assert(run('firstDay.testing&&!hit(C.position.x,C.position.z)'));
  const key=()=>w.dispatchEvent(new w.KeyboardEvent('keydown',{bubbles:true,code:'KeyE'}));
  for(let i=0;i<4;i++){
    assert.equal(d.querySelector('.washGame h2').textContent,(i<2?'Тарелка ':'Ложка ')+(i%2+1));
    assert(d.querySelector('.rinse').disabled);
    key();
    for(let j=0;j<(i<2?7:6);j++)key();
    assert.equal(d.querySelector('.washGame').dataset.mode,'rinse');
    key();for(let j=0;j<4;j++)tick();
    assert.equal(run('mainMenu.story.washed3'),i+1);
    if(i===1){
      const partial=checkpoint();assert.equal(partial.story.washed3,2);
      load(partial);finish();verify('dishes3');
    }
  }
  for(let i=0;i<10;i++)tick();
  finish();advance();
  assert.equal(run('mainMenu.story.reputation'),saved.story.reputation+1);
  assert(!d.querySelector('.washGame'));
  readGroup(false);
  run("gamePhone.open();gamePhone.show('alarm')");d.querySelector('#phoneAlarmToggle').click();
  run('gamePhone.close()');advance();verify('sleep3');
  position(-3.64,-4.97,.76,-.63);act('sleepOnSofa');finish();advance();verify('dream4');
  assert.equal(run('gameTime.get().day'),4);
  assert.equal(checkpoint().story.step,'dream4');
  load(checkpoint());advance();verify('dream4');
  assert(run('firstDay.active'));
  assert.equal(dismissal.story.step,'return3');
  proto.play=play;
  console.log('PASS Wednesday dismissal, fare, bus, dinner, both choices, dishes resume, group, alarm and day 4');
  require('./check-day-four.cjs')({w,d,run,tick,advance,verify,act,finish,go,position,pick,elapse,load,checkpoint});
};
