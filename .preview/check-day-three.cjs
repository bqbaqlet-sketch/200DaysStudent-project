const assert=require('node:assert/strict');
module.exports=async function checkDayThree({w,d,run,tick,advance,verify,act,finish,go,position,pick,elapse}){
  const key='200daysstudent.checkpoint.v1';
  const checkpoint=()=>JSON.parse(w.localStorage.getItem(key));
  function awake(){
    verify('dream3');
    assert(d.querySelector('.dream .page').textContent.includes('Опять тот же сон'));
    for(let i=0;i<6;i++){elapse(1250);d.querySelector('#firstDay .dream').click();}
    finish();advance();verify('shower3');
    assert.equal(run('gamePhone.alarm.snapshot().enabled'),false);
    assert(!run("firstDay.handle({action:'exitApartment'})"));
  }
  function enter(minute){
    go('college1');
    run('gameTime.set(3,8,'+minute+')');
    position(21.6,-5.96);advance();finish();
  }
  function answer(text){
    pick(1);
    const input=d.querySelector('#firstDay .question input');
    assert(input);
    input.value=text;input.dispatchEvent(new w.Event('input'));
    input.dispatchEvent(new w.KeyboardEvent('keydown',{bubbles:true,code:'Enter',key:'Enter'}));
    finish();
  }
  function choose(i){
    assert(d.querySelector('#storyQuestion').textContent.includes('Богдан'));
    const now=run('clockElapsedMs');
    elapse(90000);tick();
    assert.equal(run('clockElapsedMs'),now);
    pick(i);
    verify('algorithms');
    assert.equal(checkpoint().story.choices.bogdanGrades.effect,i?'negative':'positive');
    if(i===1){load(checkpoint());verify('algorithms');}
    for(let n=0;n<12&&d.querySelector('.remember').hidden;n++)tick();
    assert(!d.querySelector('.remember').hidden);
    finish();advance();verify('restroom3');
    assert.equal(run('playerNeeds.readings.toilet'),0);
    assert(run('mainMenu.story.electionAnnounced && mainMenu.story.algorithmsHomework'));
    assert(run("activeWorld.scene.getObjectByName('algorithms-screen').visible"));
    assert(run("activeWorld.scene.getObjectByName('algorithms-screen').getWorldPosition(new THREE.Vector3()).x>23"));
  }
  function load(data){
    w.thirdSave=data;
    run("mainMenu.start('story',false,window.thirdSave)");
  }
  awake();
  assert.equal(run('mainMenu.story.score'),80);
  assert.equal(run('mainMenu.story.choices.mishaLunch.effect'),'positive');
  assert.equal(run('gameCash.balance'),0);
  position(-2.84,1.63,0,-.8);
  act('shower');pick(0);finish();advance();verify('dress3');
  run("playerClothing.equipped='uniform';playerAvatar.setOutfit('uniform');playerClothing.slots[0]='casual'");
  advance();verify('bag3');
  run('playerInventory.equipBackpack()');advance();verify('leave3');
  position(0,2.91);act('exitApartment');advance();verify('commute3');
  go('home');
  run(`
    for(let i=0;i<18;i++)gameMoney.update(.05);
    const morningBill=gameMoney.nearestDrop(activeWorld).position;
    C.position.set(morningBill.x,morningBill.y+1.7,morningBill.z+1);
    feetY=morningBill.y-.012;C.lookAt(morningBill);yaw=C.rotation.y;pitch=C.rotation.x;C.updateMatrixWorld(true);
  `);
  act('pickupMoney');advance();assert.equal(run('gameCash.balance'),100);
  run(`
    gameTime.set(3,7,13);
    const morningBus=busTransit.fleet.get('home');
    for(let i=0;i<180&&!(morningBus.doors>.95&&morningBus.phase<6);i++)ride(.5);
    C.position.copy(morningBus.root.localToWorld(new THREE.Vector3(-2.05,1.7-morningBus.root.position.y,BUS_DOORS[1])));
    yaw=pitch=0;C.rotation.set(0,0,0);
    feetY=0;
    busTransit.act(getInteractionTarget());ride(.8);
    ride(busTransit.rider.arrival+1.3-busTransit.timing.service);
    busTransit.act(getInteractionTarget());ride(3);
  `);
  advance();verify('computing3');
  assert.equal(run('gameCash.balance'),0);
  assert(run('playerNeeds.save()'));
  const before=checkpoint();
  enter(0);
  assert.equal(run('mainMenu.story.late3'),false);
  choose(0);
  assert.equal(run('gameTime.get().minuteOfDay'),520);
  load(checkpoint());verify('restroom3');
  assert.equal(run('mainMenu.story.choices.bogdanGrades.answer'),'help');
  position(-22.61,1.81);act('useNeedsStation');advance();verify('return108');
  position(21.6,-5.96);advance();verify('back108');
  const newLesson=checkpoint();
  assert.equal(newLesson.story.step,'back108');
  assert.equal(run('gameTime.get().minuteOfDay'),530);
  const proto=w.HTMLMediaElement.prototype;
  const originalPlay=proto.play,ended=Object.getOwnPropertyDescriptor(proto,'ended');
  const clips=[];
  let question;
  proto.play=function(){
    const file=this.src.match(/english\/(.+)\.mp3/);
    if(file){
      clips.push(file[1]);
      if(file[1]==='26')question=this;
    }
    return originalPlay.call(this);
  };
  Object.defineProperty(proto,'ended',{configurable:true,get(){return this!==question;}});
  const button=()=>d.querySelector('button.stopBogdan');
  const seek=t=>{question.currentTime=t;tick();};
  const waitForQuestion=()=>{
    question=null;
    for(let i=0;i<150&&!question;i++)tick();
    assert(question,'The last question did not play');
    verify('englishQuestion');
  };
  for(let i=0;i<90&&run('mainMenu.story.step')==='back108';i++)tick();
  verify('englishNotes');
  const notes=checkpoint();
  assert.equal(notes.story.step,'englishNotes');
  waitForQuestion();
  assert.deepEqual(clips,Array.from({length:26},(_,i)=>String(i+1).padStart(2,'0')));
  const questionSave=checkpoint();
  assert.equal(questionSave.story.step,'englishQuestion');
  seek(1.01);assert(button().hidden);
  w.dispatchEvent(new w.KeyboardEvent('keydown',{code:'Space',key:' ',bubbles:true}));
  verify('englishQuestion');
  seek(1.02);assert(!button().hidden);
  assert(!button().closest('.gameDialogue').hidden);
  assert.equal(button().dataset.key,'1');
  assert.equal(button().closest('section').querySelector('.answerCountdown i').style.transform,'scaleX(1)');
  assert.equal(d.querySelector('#firstDay .subtitle span').textContent,'А у вас есть парень?');
  seek(3.019);button().click();
  assert(question.paused);
  verify('englishReply');
  assert.equal(checkpoint().story.choices.bogdanQuestion.answer,'stopped');
  assert.equal(checkpoint().story.choices.bogdanGrades.answer,'help');
  // In the player's forward-facing, unmirrored mesh the positive-X arm is on his left.
  tick();tick();
  const contact=run(`(()=>{
    playerAvatar.update(.02);
    const {names}=playerAvatar.model,head=activeWorld.bogdan108.model.names.head;
    const pos=bone=>bone.getWorldPosition(new THREE.Vector3());
    const left=head.worldToLocal(pos(names.handR));
    const facing=new THREE.Vector3(0,0,1).transformDirection(head.matrixWorld);
    const back=playerGripFrame(1).normal.transformDirection(names.handR.matrixWorld);
    return [left.x,left.y,left.z,pos(names.handL).y,back.dot(facing)];
  })()`);
  assert(Math.abs(contact[0]-.09)<.006&&Math.abs(contact[1]-.023)<.006&&Math.abs(contact[2]-.145)<.006,
    'Left wrist should stay beside the cheek with the palm over the mouth');
  assert(contact[3]<.8&&contact[4]>.99,'Right hand stays down and left palm faces Bogdan');
  finish();advance();verify('return3');
  assert.deepEqual(clips.slice(26),['27','29']);
  assert.equal(run('gameTime.get().minuteOfDay'),570);
  assert(!button()&&!d.querySelector('.stopping'));
  assert(run('!firstDay.busy&&!firstDay.seated&&mainMenu.story.englishHomework'));
  assert(!run("activeWorld.scene.getObjectByName('polina-marker')"));
  load(checkpoint());verify('return3');
  assert(run("activeWorld.scene.getObjectByName('algorithms-screen').visible"));
  run("gamePhone.open();gamePhone.show('smartclass')");
  d.querySelector('[data-school-tab=tasks]').click();
  assert(d.querySelector('.electronicDiary').textContent.includes('алгоритмы'));
  assert(d.querySelector('.electronicDiary').textContent.includes('Second Conditional'));
  run('gamePhone.close()');
  load(questionSave);waitForQuestion();
  seek(1.22);
  question.currentTime=3.02;button().click();
  verify('englishQuestion');tick();
  assert(button().hidden);
  question=null;
  tick();verify('englishReply');
  const missed=checkpoint();
  assert.equal(missed.story.choices.bogdanQuestion.answer,'asked');
  load(missed);finish();advance();verify('return3');
  assert.deepEqual(clips.slice(-2),['class-laugh','28']);
  assert(!d.querySelector('.stopBogdan'));
  const resumeAt=clips.length;
  load(notes);waitForQuestion();
  assert.deepEqual(clips.slice(resumeAt),Array.from({length:15},(_,i)=>String(i+12)));
  const oldSave=structuredClone(newLesson);
  oldSave.time=2*1440+578;
  load(oldSave);waitForQuestion();
  seek(1.25);
  w.dispatchEvent(new w.KeyboardEvent('keydown',{code:'Space',key:' ',bubbles:true}));
  assert.equal(checkpoint().story.choices.bogdanQuestion.answer,'stopped');
  finish();advance();verify('return3');
  assert.equal(run('gameTime.get().minuteOfDay'),578);
  proto.play=originalPlay;
  Object.defineProperty(proto,'ended',ended);
  const preserved=w.localStorage.getItem(key);
  run("mainMenu.start('story',false,null,'english')");
  assert(run("mainMenu.testingStory&&currentLocation==='college1'"));
  finish();advance();verify('return3');
  assert.equal(w.localStorage.getItem(key),preserved);
  console.log('PASS English lesson, 2-second choice, both outcomes, homework, checkpoints and preview');
  require('./check-evening.cjs')({w,d,run,tick,advance,verify,act,finish,go,position,pick,elapse,load,checkpoint,missed});
  load(before);enter(1);pick(0);finish();
  assert(run('mainMenu.story.toldTruth'));
  choose(1);
  load(before);enter(2);answer('Сергей Петров');
  assert.equal(run('mainMenu.story.toldTruth'),false);
  assert.equal(run('mainMenu.story.rollCallName'),'Сергей Петров');
  choose(0);
  load(before);enter(44);answer('Егор    Соколов');
  assert(run('mainMenu.story.toldTruth'));
  choose(0);
  assert.equal(run('gameTime.get().minuteOfDay'),524);
  const legacy=structuredClone(before.story.dayThreeStart);
  legacy.story.chapter=2;legacy.story.step='complete';legacy.story.completed=true;
  load(legacy);awake();
  for(const name of ['Голда',' кОч ','КОБИЛДЖОН','Кабелджон']){
    load(before);enter(5);answer(name);
    // The headless loader runs its enter callback immediately and resumes on a microtask.
    await Promise.resolve();
    verify('dream3');
    assert(!d.querySelector('.dream').hidden);
    assert.equal(run('gameTime.get().minuteOfDay'),before.story.dayThreeStart.time%1440);
    assert.equal(run('currentLocation'),'apartment');
    assert.equal(run('gameCash.balance'),0);
    assert.equal(run('playerInventory.backpackEquipped'),false);
  }
  console.log('PASS third morning, bus, roll call, both choices, classroom, restroom and old saves');
};
