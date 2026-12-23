const assert=require('node:assert/strict');
module.exports=function checkDayFour({w,d,run,tick,advance,verify,act,finish,go,position,pick,elapse,load,checkpoint}){
  const old=structuredClone(checkpoint());
  old.story.chapter=3;old.story.step='complete';old.story.completed=true;
  const proto=w.HTMLMediaElement.prototype,play=proto.play,clips=[];
  proto.play=function(){
    const match=this.src.match(/day-four\/(\w+)\.mp3/);
    if(match)clips.push(match[1]);
    return play.call(this);
  };
  const q=s=>d.querySelector(s);
  load(old);verify('dream4');
  assert(q('.dream .page').textContent.includes('истинной любви'));
  for(let i=0;i<10;i++){elapse(1320);q('#firstDay .dream').click();}
  assert(q('.dream .page').textContent.includes('Ты мне'));
  assert.equal(clips.at(-1),'01');
  elapse(1180);tick();finish();advance();verify('shower4');
  assert(!run('gamePhone.alarm.snapshot().enabled'));
  assert(run("firstDay.handle({action:'exitApartment'})"));
  position(-2.84,1.63,0,-.8);act('shower');pick(0);finish();advance();verify('dress4');
  run("playerClothing.equipped='uniform';playerAvatar.setOutfit('uniform');playerClothing.slots[0]='casual'");
  advance();verify('bag4');run('playerInventory.equipBackpack()');advance();verify('leave4');
  const start=run('gameCash.balance');pick(0);advance();
  assert.equal(run('gameCash.balance'),start+400);
  position(0,2.91);act('exitApartment');advance();go('home');verify('supplies4');
  assert(!run("firstDay.canBoard('home')"));
  const store=checkpoint();
  const poor=structuredClone(store);poor.cash=289;load(poor);advance();verify('commute4');
  assert(run("firstDay.canBoard('home')"));
  function open(){
    run(`{
     const c=activeWorld.groceryStore.checkout;
     C.position.set(c.counter[0],1.7,c.counter[2]+(c.yaw===0?.8:-.8));feetY=0;
     yaw=c.yaw===0?0:Math.PI;pitch=0;C.rotation.set(pitch,yaw,0);C.updateMatrixWorld(true);
    }`);
    act('buyFood');
    assert(q('[data-stationery="school-book"]'));
  }
  open();q('[data-food-item=pizza]').click();
  assert.equal(run('gameCash.balance'),289);
  run('foodShop.close()');load(store);advance();verify('supplies4');
  open();
  const book=()=>q('[data-stationery="school-book"]').click();
  book();book();run('foodShop.close()');advance();
  const partial=checkpoint();load(partial);advance();open();book();book();book();
  q('[data-stationery="school-pen"]').click();run('foodShop.close()');advance();
  verify('commute4');
  assert.equal(run('gameCash.balance'),start+210);
  assert.equal(run("playerInventory.backpackContents.filter(id=>id==='school-book').length"),4);
  assert(run("playerInventory.backpackContents.includes('school-pen')&&firstDay.canBoard('home')"));
  assert(run("playerInventory.move(playerInventory.slots.indexOf('school-pen'),playerInventory.slots.indexOf(null))"));
  advance();verify('supplies4');open();
  const pack=q('[data-stationery="school-pen"]');
  assert.equal(pack.textContent,'В рюкзак');pack.click();run('foodShop.close()');advance();
  verify('commute4');
  assert.equal(run('gameCash.balance'),start+210);
  run(`{
    gameTime.set(4,7,13);
    const bus=busTransit.fleet.get('home');
    for(let i=0;i<180&&!(bus.doors>.95&&bus.phase<6);i++)ride(.5);
    C.position.copy(bus.root.localToWorld(new THREE.Vector3(-2.05,1.7-bus.root.position.y,BUS_DOORS[1])));
    yaw=pitch=0;C.rotation.set(0,0,0);feetY=0;
    busTransit.act(getInteractionTarget());ride(.8);
    ride(busTransit.rider.arrival+1.3-busTransit.timing.service);busTransit.act(getInteractionTarget());ride(3);
  }`);
  advance();verify('toDesign4');assert.equal(run('gameCash.balance'),start+110);
  go('college1');
  run('playerNeeds.afterFrame()');
  assert.equal(checkpoint().location,'college1');
  const before=checkpoint();before.story.choices.bogdanGrades={day:3,answer:'help',effect:'positive'};
  function enter(data,minute){
    load(data);run('gameTime.set(4,'+Math.floor(minute/60)+','+minute%60+')');
    clips.length=0;position(21.6,-5.96);advance();verify('design4');finish();
    verify('tools4');
    assert.deepEqual(clips,[minute>=480?'02':'03','04','05','06','07','phone','08']);
    assert(run("activeWorld.scene.getObjectByName('algorithms-screen').visible"));
    assert.equal(run("activeWorld.scene.getObjectByName('design-notebooks').children.length"),18);
    assert.equal(run("activeWorld.scene.getObjectByName('design-notebooks').children.filter(d=>d.children[1].visible).length"),17);
    assert(run("playerBackpack.onChair()&&playerBackpack.visible&&playerInventory.backpackEquipped"));
    assert(run("playerBackpack.parent.getWorldPosition(new THREE.Vector3()).distanceTo(firstDay.avatarPose.position)<.04"));
    assert(!run('activeWorld.teacher110.root.visible'));
  }
  function take(kind){
    assert(run('inventoryUI.open()'));
    const select=q('#inventorySlots [data-take=true]');if(select)select.click();
    const button=q('[data-supply='+kind+']');assert(button);button.click();tick();
    assert(!run('inventoryUI.opened'));
  }
  function choice(){
    verify('chooseNotes4');
    assert.equal(d.querySelectorAll('#firstDay .answers button').length,2);
    assert(q('#firstDay .question').textContent.includes('10 минут'));
    const clock=run('clockElapsedMs');
    elapse(18000);tick();assert.equal(run('clockElapsedMs'),clock);
  }
  function checkNotes(progress){
    // Sample the two wrists and the actual nib in world space during copying.
    for(let i=0;i<14;i++)tick();
    verify('copy4');
    const checked=run(`(()=>{
      playerAvatar.update();
      const world=activeWorld, V=THREE.Vector3, desks=world.scene.getObjectByName('design-notebooks');
      const students=[world.student108,world.sanya108,world.alexey108,world.misha108,world.frontStudent108,
        world.kira108,world.ksyusha108,world.sonya108,world.valya108,world.masha108,world.eva108,
        world.boris108,world.andrey108,world.alan108,world.denis108,world.vlad108,world.bogdan108,playerAvatar];
      let writing=0;
      for(const [index,{model}] of students.entries()){
        const grip=model.names.handL.getObjectByName('pen-grip');
        if(!grip.visible)continue;
        const pen=desks.children[index].getObjectByName('blue-ballpoint');
        const tip=pen.getWorldPosition(new V());
        if(!pen.visible||grip.localToWorld(new V(.101,-.038,.086)).distanceTo(tip)>.002)return -1;
        for(const elbow of [model.names.elbowL,model.names.elbowR]){
          const p=model.root.worldToLocal(elbow.getWorldPosition(new V()));
          if(Math.abs(p.x)>.245||p.y<.8)return -2;
        }
        writing++;
      }
      return writing;
    })()`);
    assert.equal(checked,progress===1?17:18);
    finish();advance();verify('returned4');
    assert(run('playerBackpack.onChair()&&!playerAvatar.model.names.handL.getObjectByName("pen-grip").visible'));
    assert.equal(run('mainMenu.story.notes4.progress'),progress);
    assert.equal(run('mainMenu.story.notes4.minutes'),5);
    assert(run('activeWorld.teacher110.root.visible&&firstDay.seated'));
    assert.equal(run('gameTime.get().minuteOfDay-mainMenu.story.designStart'),5);
  }
  enter(before,479);
  assert(!run('mainMenu.story.late4'));
  take('book');const withBook=checkpoint();assert(withBook.story.bookOut4);
  load(withBook);tick();take('pen');choice();
  const notes=checkpoint();pick(1);checkNotes(1);assert(!clips.includes('09'));
  const ended=checkpoint();load(ended);advance();verify('returned4');
  load(notes);pick(0);checkNotes(.5);assert.equal(run('mainMenu.story.notes4.from'),'board');
  const refused=structuredClone(before);
  refused.story.choices.bogdanGrades={day:3,answer:'refuse',effect:'negative'};
  refused.inventory.backpack.fill(null);
  enter(refused,480);
  assert(run('mainMenu.story.late4'));
  assert(run("playerInventory.has('class-book')&&playerInventory.has('class-pen')"));
  take('book');take('pen');choice();pick(1);finish();verify('refusal4');
  assert.equal(clips.at(-1),'09');
  assert.equal(d.querySelectorAll('#firstDay .answers button').length,1);
  pick(0);checkNotes(.5);
  assert(run('mainMenu.story.bogdanRefused4'));
  const full=structuredClone(refused);full.inventory.backpack.fill('food-bread');
  enter(full,502);take('book');take('pen');choice();pick(0);checkNotes(.5);
  assert.equal(run("playerInventory.backpackContents.filter(id=>id==='food-bread').length"),15);
  proto.play=play;
  console.log('PASS day 4 dream, budget, store, inventory, writing, conditional refusal, both outcomes and resume');
  require('./check-continuation.cjs')({w,d,run,tick,advance,verify,act,finish,go,position,pick,elapse,load,checkpoint});
};
