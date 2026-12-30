const assert=require('node:assert/strict');
module.exports=function({w,d,run,tick,advance,verify,act,go,position,elapse,load}){
 const q=s=>d.querySelector(s),state=()=>run('mainMenu.story');
 const reach=step=>{for(let i=0;i<360&&state().step!==step;i++)tick();verify(step);console.log(step);};
 function write(txt){
   const input=q('.copybook5 input');
   for(const ch of txt){input.value=ch==='\n'?' ':ch;input.dispatchEvent(new w.Event('input'));}
 }
 const restore=()=>load(JSON.parse(run("JSON.stringify(playerNeeds.capture())")));
 const snapshot=()=>JSON.parse(run("JSON.stringify(playerNeeds.capture())"));
 const entry=snapshot();entry.story.step='seated5';load(entry);advance();
 elapse(3000);advance();verify('greeting5');
 reach('tools5');tick();
 for(let i=0;i<2;i++){
  run('inventoryUI.open();{const a=firstDay.second.stationery;a.take(playerInventory.items.find(a.matches)??null);}');tick();
 }
 reach('heading5');tick();elapse(190000);tick();verify('heading5');
 write('Ю');assert(!state().headingWritten5);
 write(run('fridayTopic'));reach('notes5');tick();
 write('Бинарный ');const notes=snapshot();elapse(32000);tick();restore();tick();verify('notes5');assert(state().noteSeconds5<149);
 write(run("fridayNotes.slice(9)"));reach('poll5');tick();
 assert.equal(state().notesPercent5,100);
 assert.deepEqual([...state().ballot5.slips].map(pair=>pair[0]).sort(),[...run("classNames4.filter(n=>n!=='Егор')"),'Ульяна'].sort());
 assert.equal(d.querySelectorAll('.leader5 button').length,19);
 q('.leader5 button').click();assert.equal(state().ballot5.mine,'Алексей');
 elapse(50000);tick();verify('poll5');restore();assert.equal(state().ballot5.mine,'Алексей');
 assert(!q('.leader5 button'));elapse(10000);tick();verify('dismissal5');
 assert.equal(state().ballot5.winner,'Ульяна');
 reach('return5');advance();go('college');go('home');go('apartment');verify('bedroom5');
 assert.equal(run("activeWorld.mom.state.activity"),'sleep');
 position(2.3,-3.7);advance();reach('trash5');position(2.68,1.05);advance();
 act('takeTrash5');verify('pack5');q('.packing5 main div button').click();restore();
 d.querySelectorAll('.packing5 main div button').forEach(b=>b.click());q('.packing5 .bag5').click();tick();
 verify('carry5');go('home');position(59.7,-22.57);advance();act('bin5');tick();tick();assert(run("activeWorld.scene.getObjectByName('bin-lid-59.76').rotation.x<-1"));reach('free5');
 const free=snapshot();
 assert(run(`Array.from({length:38},(_,i)=>-13-.2*i).every(z=>
   activeWorld.walkGroundAt(75.95,z,.12)!==null&&
   !activeWorld.colliders.some(([l,a,r,b,lo,hi])=>lo<1.75&&hi>.36&&75.95+.29>l&&75.95-.29<r&&z+.29>a&&z-.29<b))`),'Clear pharmacy entrance');
 assert.equal(run('mainMenu.story.ballot5.released'),undefined);
 assert(run("activeWorld.scene.getObjectByName('bin-lid-59.76').rotation.x===0"));
 assert(run("activeWorld.scene.getObjectByName('pharmacist').geometry.index.count>1200"));
 for(let i=0;i<70;i++){elapse(680);tick();}
 assert(run("firstDay.second.phone.caughtUp"));run("gamePhone.open();gamePhone.show('whatsapp')");
 assert(q('.secondGroup').textContent.includes('Ульяна'));run('gamePhone.close()');
 for(let i=5;i<=7;i++){
   if(i!==5){run('gameTime.set('+i+',8,25)');go('home');}
   position(75.95,-20.39);advance();
   const cash=run('gameCash.balance');act('pharmacy5');
   q('[data-item=family]').click();q('[data-item=family]').click();q('.shopPanel5 header button').click();tick();
   if(i===5)restore();
   assert.equal(run('gameCash.balance'),cash-120);go('apartment');position(2.72,-5.32);advance();
   act('give5');assert.equal(state().care5.streak,i-4);
 }
 assert(state().care5.cured);
 load(free);go('apartment');position(-3.48,-4.12);
 run('Object.assign(mainMenu.story.care5,{streak:1,given:3});');advance();assert.equal(state().care5.streak,0);
 for(const h of [7,11,13,18,20,21,23]){
   run('gameTime.set(5,'+h+',45)');advance();
   assert(['sleep','bathroom','walking'].includes(run('activeWorld.mom.state.activity')));
 }
 run('gameTime.set(5,10,7)');advance();
 assert.equal(run('activeWorld.mom.state.activity'),'bathroom');
 run('gameTime.set(5,16,10)');advance();act('waitEvening5');q('.answers button').click();tick();tick();tick();
 assert.equal(run('gameTime.get().hour'),22);
 run("activeWorld.livingRoom.act({action:'sleepOnSofa'})");reach('care5');assert(state().finishedDay5);
 assert.equal(run('gameTime.get().day'),6);restore();advance();verify('care5');
 load(free);run('gameTime.set(5,23,59);clockElapsedMs+=REAL_MS_PER_GAME_MINUTE-1');advance();reach('care5');
 assert.equal(run("currentLocation"),'apartment');assert.equal(run('gameTime.get().day'),6);
 load(notes);elapse(180100);tick();verify('curator5');
 assert(state().notesPercent5>0&&state().notesPercent5<100);reach('poll5');elapse(61000);tick();verify('dismissal5');
 assert.equal(state().ballot5.mine,null);assert.equal(state().ballot5.winner,'Ульяна');
 console.log('Friday: complete');
};
