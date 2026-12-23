const assert=require('node:assert/strict');
// Uses the state produced by check-day-one.cjs, including money, choices and alarm.
module.exports=async function checkDayTwo({w,d,run,tick,advance,verify,act,finish,go,position,pick,elapse}){
 for(let i=0;i<11;i++){elapse(1250);d.querySelector('#firstDay .dream').click();}
 finish();advance();verify('wash');
 assert(!run('gamePhone.alarm.snapshot().enabled'));
 assert.equal(run('activeWorld.mom.state.action'),'cook');
 position(-2.60,1.88,Math.PI/2,-.45);act('washFace');pick(0);finish();advance();
 verify('dress2');assert.equal(run('gameTime.get().minuteOfDay'),423);
 run("playerClothing.equipped='uniform';playerAvatar.setOutfit('uniform');playerClothing.slots[0]='casual'");
 advance();verify('bag2');run('playerInventory.equipBackpack()');advance();verify('door2');
 position(0,2.91);act('exitApartment');finish();advance();verify('breakfast');
 assert.equal(run('gameCash.balance'),150);
 assert.equal(run('activeWorld.mom.state.action'),'eat');
 position(4.57,2.25);act('diningSit');
 run('for(let i=0;i<90;i++)activeWorld.dining.update(.05)');advance();finish();
 assert(run('mainMenu.story.reminded'));
 run('for(let i=0;i<260;i++)activeWorld.dining.update(.05)');
 act('diningExit');run('for(let i=0;i<30;i++)activeWorld.dining.update(.05)');advance();
 verify('commute');
 go('entrance4');go('home');
 run(`
 gameTime.set(2,7,20);for(let i=0;i<150&&!(homeBus.doors>.95&&homeBus.phase<6);i++)ride(.5);
 C.position.copy(homeBus.root.localToWorld(new THREE.Vector3(-2.05,1.7-homeBus.root.position.y,BUS_DOORS[1])));
 feetY=0;
 busTransit.act(getInteractionTarget());ride(.8);
 ride(busTransit.rider.arrival+1.3-busTransit.timing.service);
 busTransit.act(getInteractionTarget());ride(3);
 `);
 advance();verify('toMath');go('college1');advance();

 position(16.08,-7.91);act('classSeat');finish();finish();advance();verify('recess');
 assert.equal(run('gameTime.get().minuteOfDay'),520);
 position(16.3,1.12);run('gameTime.set(2,8,50)');advance();verify('recess');
 position(16.08,-7.91);advance();
 for(let i=0;i<240&&!run('firstDay.testing');i++)tick();
 verify('test');
 assert.equal(d.querySelector('#computingPaper time').textContent,'15:00');

 let paper=d.querySelector('#computingPaper');
 elapse(60000);run('firstDay.frame(performance.now())');
 assert.equal(paper.querySelector('time').textContent,'14:00');
 for(let i=0;i<25;i++){
  if(i&&i%5===0)paper.querySelector('[data-page="'+i/5+'"]').click();
  const key=run('computingQuestions['+i+'][2]');
  if(i<20)paper.querySelector('input[name=q'+i+'][value="'+key+'"]').click();
 }
 assert(run('playerNeeds.save()'));
 const saved=JSON.parse(w.localStorage.getItem('200daysstudent.checkpoint.v1'));
 assert.equal(saved.story.testSeconds,840);
 assert.equal(saved.story.sheet,4);
 w.restorePoint=saved;run("mainMenu.start('story',false,window.restorePoint)");
 paper=d.querySelector('#computingPaper');
 assert.equal(paper.querySelector('time').textContent,'14:00');
 assert.equal(paper.querySelector('#answerCount').textContent,'20 из 25');
 const showSubmit=()=>paper.querySelector('[data-submit]').click();
 showSubmit();
 assert(paper.querySelector('.submitPaper.gameDialogue .dialoguePrompt').textContent.includes('Сдать работу'));
 assert.equal(paper.querySelectorAll('.dialogueButtons button').length,2);
 const key=code=>paper.querySelector('.submitPaper').dispatchEvent(new w.KeyboardEvent('keydown',{code,bubbles:true}));
 key('ArrowLeft');assert(d.activeElement.hasAttribute('data-done'));
 key('ArrowRight');assert(d.activeElement.hasAttribute('data-back'));
 key('Escape');assert(!paper.querySelector('.submitPaper'));
 assert.equal(paper.querySelector('#answerCount').textContent,'20 из 25');
 showSubmit();key('Digit1');assert(!paper.querySelector('.submitPaper'));
 showSubmit();paper.querySelector('[data-done]').click();
 finish();advance();
 assert.equal(run('mainMenu.story.score'),80);verify('field');assert.equal(run('gameTime.get().minuteOfDay'),570);
 go('college');position(-33.9,21);advance();finish();advance();verify('laps');
 // The four waypoints lie inside the fence and off the goal frames.
 for(const [x,z] of [[-32,11],[-22,11],[-22,31],[-32,31]]){
  assert(!run('hit('+x+','+z+',0)'));
 }
 act('autoRun');
 for(let i=0;i<3300&&run("firstDay.step==='laps'&&!firstDay.busy");i++){elapse(145);advance();}
 assert(run('firstDay.busy'));finish();advance();verify('bread');assert.equal(run('mainMenu.story.laps'),10);
 position(55,47.2);advance();
 run(`for(let i=0;i<18;i++)gameMoney.update(.05);
 const busBill=gameMoney.nearestDrop(activeWorld).position;
 C.position.set(busBill.x,busBill.y+1.7,busBill.z+1);
 feetY=busBill.y-.012;C.lookAt(busBill);yaw=C.rotation.y;pitch=C.rotation.x;C.updateMatrixWorld(true);`);
 act('pickupMoney');assert.equal(run('gameCash.balance'),150);
 position(66.65,39.55);act('buyFood');d.querySelector('[data-food-item="bread"]').click();run('foodShop.close()');advance();verify('returnHome');
 assert.equal(run('gameCash.balance'),100);
 run(`
 gameTime.set(2,10,28);const returnBus=busTransit.fleet.get('college');
 for(let i=0;i<150&&!(returnBus.doors>.95&&returnBus.phase<6);i++)ride(.5);
 C.position.copy(returnBus.root.localToWorld(new THREE.Vector3(-2.05,1.7-returnBus.root.position.y,BUS_DOORS[1])));
 feetY=0;
 busTransit.act(getInteractionTarget());ride(.8);
 ride(busTransit.rider.arrival+1.3-busTransit.timing.service);
 busTransit.act(getInteractionTarget());ride(3);
 `);
 assert.equal(run('currentLocation'),'home');
 go('entrance4');go('apartment');finish();advance();verify('casual2');
 assert(!run("playerInventory.has('food-bread')"));
 run("playerClothing.equipped='casual';playerAvatar.setOutfit('casual')");advance();verify('unpack');
 assert(run('mainMenu.story.group'));run('playerInventory.unequipBackpack()');advance();verify('cleanUp');
 position(-2.84,1.63,0,-.8);act('shower');pick(0);finish();advance();verify('chat');
 run("gamePhone.open();gamePhone.show('whatsapp')");
 for(let i=0;i<100;i++)tick();
 verify('grade');assert(d.querySelectorAll('.groupRow').length>=8);
 run("gamePhone.show('smartclass')");
 assert(d.querySelector('.electronicDiary').textContent.includes('Математика'));
 d.querySelector('[data-school-tab=grades]').click();
 assert(d.querySelector('.electronicDiary').textContent.includes('80 / 100'));
 verify('alarm2');
 run('gamePhone.close()');advance();
 position(-3.64,-4.97,.76,-.63);act('sleepOnSofa');assert(!run('firstDay.busy'));
 run("gamePhone.open();gamePhone.show('alarm')");d.querySelector('#phoneAlarmToggle').click();run('gamePhone.close()');advance();verify('night');
 position(-3.64,-4.97,.76,-.63);act('sleepOnSofa');finish();advance();verify('dream3');
 assert.equal(run('gameTime.get().day'),3);
 await require('./check-day-three.cjs')({w,d,run,tick,advance,verify,act,finish,go,position,pick,elapse});
 // A second attempt from the same checkpoint tests automatic collection on timeout.
 run("mainMenu.start('story',false,window.restorePoint)");
 elapse(839000);run('firstDay.frame(performance.now())');
 assert.equal(d.querySelector('#computingPaper time').textContent,'00:01');
 elapse(1000);run('firstDay.frame(performance.now())');finish();advance();verify('field');
 assert.equal(run('mainMenu.story.score'),80);
 assert.deepEqual([...run('[0,50,51,69,70,89,90,100].map(schoolGrade)')],[2,2,3,3,4,4,5,5]);
 console.log('PASS day two, checkpoint, early hand-in and timeout');
 const originalCheckpoint=w.localStorage.getItem('200daysstudent.checkpoint.v1');
 assert(originalCheckpoint);
 for(const [day,dream,step] of [[1,'dream','shower'],[2,'tanya','wash'],[3,'dream3','shower3']]){
  run("mainMenu.start('tester');mainMenu.pause()");
  const test=d.querySelector('#testStory');
  assert(!test.hidden);test.click();
  assert(!d.querySelector('[data-menu-panel=testStory]').hidden);
  assert(d.querySelector('[data-story-test="'+day+'"]'));
  run("mainMenu.start('story',false,null,"+day+")");
  verify(dream);
  assert(run("mainMenu.testingStory"));
  for(let i=0;i<12;i++){elapse(1250);d.querySelector('#firstDay .dream').click();}
  finish();advance();verify(step);
  assert.equal(run('gameTime.get().day'),day);
  assert(run('playerNeeds.save()'));
  assert.equal(w.localStorage.getItem('200daysstudent.checkpoint.v1'),originalCheckpoint);
 }
 console.log('PASS all three day previews preserve the main checkpoint');
};
