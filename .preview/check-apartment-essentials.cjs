const storyCheckpoint=require('./story-checkpoint.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),out=path.join(__dirname,'apartment-essentials-qa');fs.mkdirSync(out,{recursive:true});
const game=path.join(root,fs.readdirSync(root).find(name=>name!=='index.html'&&name.endsWith('.html')));
(async()=>{
 const browser=await chromium.launch({...require('./test-runtime.cjs').browserOptions(),headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox']});
 let currentPage;const errors=[],report={};
 try{
  async function setup(size,mobile=false){
   const page=await browser.newPage({viewport:size,isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});currentPage=page;
   page.on('pageerror',error=>errors.push(error.message));
   page.on('console',message=>{if(message.type()==='error'&&/WebGLProgram|shader error|SecurityError/.test(message.text()))errors.push(message.text());});
   await page.route('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',route=>route.fulfill({path:require.resolve('three/build/three.min.js'),contentType:'application/javascript'}));
   await page.addInitScript(()=>{requestAnimationFrame=()=>0;Element.prototype.requestFullscreen=()=>Promise.reject();});
   await page.goto(pathToFileURL(game).href,{waitUntil:'load',timeout:60000});
   await page.evaluate(storyCheckpoint);
   await page.evaluate(()=>{
    window.advanceFurniture=(seconds=.4)=>{for(let t=0;t<seconds;t+=.05)activeWorld.livingRoom.update(.05);updateInteraction(performance.now());};
    window.lookAtObject=object=>{
     activeWorld.scene.updateMatrixWorld(true);const point=object.getWorldPosition(new THREE.Vector3());
     C.position.set(point.x,1.7,-1.5);feetY=0;fly=0;C.lookAt(point);yaw=C.rotation.y;pitch=C.rotation.x;C.updateMatrixWorld();hud.textContent=zone(C.position.x,C.position.z);updateInteraction(performance.now());applyGameLighting(activeWorld);R.render(activeWorld.scene,C);
     return {target:getInteractionTarget(),clear:!hit(C.position.x,C.position.z,0)};
    };
    window.lookAtCabinet=index=>lookAtObject(activeWorld.livingRoom.cabinets[index].door);
    window.lookAtItem=id=>lookAtObject(activeWorld.livingRoom.items.find(item=>item.id===id).hitbox);
    window.lookAtCalendar=()=>{
     const living=activeWorld.livingRoom;activeWorld.scene.updateMatrixWorld(true);const point=living.calendarRoot.getWorldPosition(new THREE.Vector3());
     C.position.set(-3.8,1.7,-5.4);feetY=0;C.lookAt(point);yaw=C.rotation.y;pitch=C.rotation.x;C.updateMatrixWorld();updateInteraction(performance.now());applyGameLighting(activeWorld);R.render(activeWorld.scene,C);
     return getInteractionTarget();
    };
    window.drawLiving=()=>{C.position.set(-1.8,1.7,-3.7);C.lookAt(-4.7,.72,-4.5);yaw=C.rotation.y;pitch=C.rotation.x;C.updateMatrixWorld();hud.textContent=zone(C.position.x,C.position.z);updateInteraction(performance.now());applyGameLighting(activeWorld);R.render(activeWorld.scene,C);};
   });
   return page;
  }
  const page=await setup({width:1280,height:800});
  assert(await page.locator('#gameClock').isHidden());assert.equal(await page.locator('#clockTime').textContent(),'');
  report.initial=await page.evaluate(()=>({date:gameDate(),calendar:activeWorld.livingRoom.calendarState,items:playerInventory.items,cabinets:activeWorld.livingRoom.cabinets.length}));
  assert.equal(report.initial.date.label,'1 сентября 2025');assert.equal(report.initial.date.weekday,1);assert.equal(report.initial.cabinets,3);assert.deepEqual(report.initial.items,[]);
  await page.evaluate(()=>{const door=activeWorld.exitDoor;C.position.set(door.x,1.7,door.z-.5);feetY=0;updateInteraction(performance.now());});
  assert.equal(await page.evaluate(()=>getInteractionTarget()?.allowed),false);
  await page.keyboard.press('e');assert.match(await page.locator('#notice').innerText(),/ключ в тумбочке/);
  assert.equal(await page.evaluate(()=>switchLocation('entrance4',{fromApartment:true})),false);
  assert.equal(await page.evaluate(()=>currentLocation),'apartment');
  await page.evaluate(()=>drawLiving());await page.screenshot({path:path.join(out,'living-room-calendar.png')});
  const calendarTarget=await page.evaluate(()=>lookAtCalendar());assert.equal(calendarTarget?.action,'readCalendar');
  await page.keyboard.press('e');assert(await page.locator('#calendarPanel').isVisible());
  assert.equal(await page.locator('#calendarGrid .today').textContent(),'1');assert.equal(await page.locator('#calendarGrid .past').count(),0);
  assert(!(await page.locator('#calendarSheet').innerText()).includes('06:55'));
  const paused=await page.evaluate(()=>{const time=clockElapsedMs,position=C.position.toArray();keys.KeyW=1;loop(last+60000);return {clock:clockElapsedMs===time,position:C.position.toArray().every((v,i)=>v===position[i])};});assert(paused.clock&&paused.position);
  await page.screenshot({path:path.join(out,'calendar-september-first.png')});await page.keyboard.press('Escape');assert.equal(await page.evaluate(()=>mainMenu.phase),'game');
  console.log('Calendar: September 1, readable without a watch, pauses and closes correctly.');
  for(const index of [0,1,2]){
   const result=await page.evaluate(index=>lookAtCabinet(index),index);assert(result.clear);assert.equal(result.target?.action,'livingCabinet');assert.equal(result.target.cabinet,index);
   if(index===1)await page.locator('#interact').click();else await page.keyboard.press('e');
   const animation=await page.evaluate(index=>{activeWorld.livingRoom.update(.1);const mid=activeWorld.livingRoom.cabinets[index].open;advanceFurniture(.4);return {mid,end:activeWorld.livingRoom.cabinets[index].open};},index);
   assert(animation.mid>0&&animation.mid<1);assert.equal(animation.end,1);
   if(index<2){
    const id=index===0?'intercomKey':'watch',target=await page.evaluate(id=>lookAtItem(id).target,id);assert.equal(target?.item,id);
    await page.screenshot({path:path.join(out,index===0?'key-in-cabinet.png':'watch-in-cabinet.png')});
    if(index===0)await page.keyboard.press('e');else await page.locator('#interact').click();
    assert.equal(await page.evaluate(id=>playerInventory.has(id),id),true);
    assert.equal(await page.evaluate(id=>activeWorld.livingRoom.items.find(item=>item.id===id).root.visible,id),false);
    assert.equal(await page.evaluate(id=>playerInventory.collect(id),id),false);
    if(index===0)assert(await page.locator('#gameClock').isHidden());else assert(await page.locator('#gameClock').isVisible());
   }
  }
  report.pickup=await page.evaluate(()=>({items:playerInventory.items,time:document.getElementById('clockTime').textContent,cabinets:activeWorld.livingRoom.cabinets.map(c=>c.open)}));
  assert.equal(report.pickup.time,'06:55');
  const finishSleep=()=>page.evaluate(()=>{
   let now=performance.now();
   for(let i=0;i<9&&firstDay.busy;i++)firstDay.frame(now+=5000);
  });
  report.sleep=await page.evaluate(()=>{
   window.lookAtSofa=()=>{C.position.set(-3.05,1.7,-4.04);feetY=0;C.lookAt(-4.48,.5,-4.04);yaw=C.rotation.y;pitch=C.rotation.x;updateInteraction(performance.now());return getInteractionTarget();};
   gameTime.set(1,21,59);const early=lookAtSofa()?.action;
   gameTime.set(1,22,0);const ready=lookAtSofa()?.action;
   return {early:early??null,ready};
  });assert.equal(report.sleep.early,null);assert.equal(report.sleep.ready,'sleepOnSofa');
  await page.keyboard.press('e');
  await finishSleep();
  assert.deepEqual(await page.evaluate(()=>{const {day,hour,minute}=gameTime.get();return {day,hour,minute,key:playerInventory.has('intercomKey'),cash:gameCash.balance};}),{day:2,hour:6,minute:0,key:true,cash:500});
  await page.evaluate(()=>{gameTime.set(2,23,10);gamePhone.open();gamePhone.show("alarm");});
  await page.getByRole('button',{name:'07:30'}).click();
  await page.getByRole('button',{name:'Мягкий'}).click();
  await page.getByRole('switch',{name:'Будильник'}).click();
  await page.locator('#phoneClose').click();
  assert.match(await page.evaluate(()=>lookAtSofa()?.hint),/Спать до 07:30/);
  await page.keyboard.press('e');
  await finishSleep();
  assert.deepEqual(await page.evaluate(()=>{const {day,hour,minute}=gameTime.get();return {day,hour,minute,alarm:gamePhone.alarm.snapshot()};}),
   {day:3,hour:7,minute:30,alarm:{enabled:false,minute:450,tone:'gentle'}});
  await page.waitForFunction(()=>gameAudio.debug.stats.played['phone-alarm-gentle']===1,null,{polling:50,timeout:10000});
  const afterMidnight=await page.evaluate(()=>{
   const time=gameTime.set(3,1,15);
   gamePhone.alarm.restore({enabled:true,minute:360,tone:'classic'});
   return gamePhone.alarm.wakeTime(time);
  });
  assert.deepEqual(afterMidnight,{day:3,hour:6,minute:0,label:'06:00',tone:'classic'});
  console.log('Cabinets: three animated doors; key and watch collected through keyboard/action button.');
  // A middle-animation toggle reverses smoothly rather than snapping.
  report.reversal=await page.evaluate(()=>{
   lookAtCabinet(2);
   const c=activeWorld.livingRoom.cabinets[2];activeWorld.livingRoom.act({action:'livingCabinet',cabinet:2});activeWorld.livingRoom.update(.1);const mid=c.open;
   activeWorld.livingRoom.act({action:'livingCabinet',cabinet:2});activeWorld.livingRoom.update(.02);return {mid,reversed:c.open};
  });assert(report.reversal.mid>0&&report.reversal.mid<1);assert(report.reversal.reversed>report.reversal.mid);
  report.doorPhysics=await page.evaluate(()=>{
   const living=activeWorld.livingRoom,c=living.cabinets[2];advanceFurniture();
   c.hinge.updateWorldMatrix(true,true);const point=c.hinge.localToWorld(new THREE.Vector3(.43,0,-.02));
   const blocks=hit(point.x,point.z,0);c.target=0;const before=c.open;
   living.update(.1,{x:point.x,z:point.z,feet:0});const waits=c.open===before;advanceFurniture(.5);
   return {blocks,waits,closed:c.open===0};
  });assert(report.doorPhysics.blocks&&report.doorPhysics.waits&&report.doorPhysics.closed);
  report.calendar=[];
  for(const [day,label,current,crossed] of [[2,'2 сентября 2025',2,1],[30,'30 сентября 2025',30,29],[31,'1 октября 2025',1,0],[123,'1 января 2026',1,0]]){
   const state=await page.evaluate(day=>{gameTime.set(day,9,0);return activeWorld.livingRoom.calendarState;},day);
   assert.equal(state.label,label);assert.equal(state.current,current);assert.equal(state.crossed.length,crossed);report.calendar.push(state);
  }
  await page.evaluate(()=>{gameTime.set(2,9,0);lookAtCalendar();});await page.keyboard.press('e');
  assert.equal(await page.locator('#calendarGrid .today').textContent(),'2');assert.equal(await page.locator('#calendarGrid .past').count(),1);
  await page.screenshot({path:path.join(out,'calendar-september-second.png')});await page.keyboard.press('Escape');
  await page.evaluate(()=>{
   window.visitedLivingRoom=activeWorld.livingRoom;switchLocation('entrance4',{fromApartment:true});switchLocation('home',{exiting:true});
   C.position.set(14.8,1.7,2.5);feetY=0;completeInteraction(getInteractionTarget());
  });
  await page.waitForFunction(()=>currentLocation==='entrance4'&&!sceneLoading.active,null,{polling:50,timeout:60000});
  report.returnHome=await page.evaluate(()=>{
   switchLocation('apartment',{fresh:true});return {same:activeWorld.livingRoom===visitedLivingRoom,items:playerInventory.items,watch:document.getElementById('gameClock').style.display!=='none'};
  });assert(report.returnHome.same&&report.returnHome.watch);
  await page.evaluate(()=>{window.beforeRecovery={living:activeWorld.livingRoom,items:playerInventory.items,date:activeWorld.livingRoom.calendarState.label,position:C.position.toArray()};R.forceContextLoss();});
  await page.waitForFunction(()=>renderingRecovery.blocked,null,{polling:20});
  await page.waitForFunction(()=>!renderingRecovery.blocked,null,{polling:50,timeout:15000});
  report.graphicsRecovery=await page.evaluate(()=>({same:activeWorld.livingRoom===beforeRecovery.living,items:playerInventory.items,date:activeWorld.livingRoom.calendarState.label,position:C.position.toArray(),before:{items:beforeRecovery.items,date:beforeRecovery.date,position:beforeRecovery.position}}));
  assert(report.graphicsRecovery.same);assert.deepEqual(report.graphicsRecovery.items,report.graphicsRecovery.before.items);assert.equal(report.graphicsRecovery.date,report.graphicsRecovery.before.date);assert.deepEqual(report.graphicsRecovery.position,report.graphicsRecovery.before.position);
  report.noKey=await page.evaluate(()=>{
   playerInventory.reset();switchLocation('entrance4',{fromApartment:true});switchLocation('home',{exiting:true});C.position.set(14.8,1.7,2.5);feetY=0;
   const allowed=getInteractionTarget().allowed;beginInteraction('key');const normal=currentLocation;completeInteraction({action:'enter',entry:4,allowed:true});const direct=currentLocation;
   const switched=switchLocation('entrance4',{fresh:true});return {allowed,normal,direct,switched,location:currentLocation};
  });assert.deepEqual(report.noKey,{allowed:false,normal:'home',direct:'home',switched:false,location:'home'});
  await page.evaluate(storyCheckpoint);
  assert.deepEqual(await page.evaluate(()=>playerInventory.items),[]);assert(await page.locator('#gameClock').isHidden());
  assert.deepEqual(await page.evaluate(()=>activeWorld.livingRoom.cabinets.map(c=>c.open)),[0,0,0]);
  await page.evaluate(()=>mainMenu.start('tester'));
  assert.deepEqual((await page.evaluate(()=>playerInventory.items)).sort(),['intercomKey','watch']);assert(await page.locator('#gameClock').isVisible());
  report.testerHasDebugItems=true;
  console.log('Progression: date/month/year rollover, persistent inventory and key-gated return; new game resets items.');
  await page.close();
  report.mobile=[];
  for(const size of [{width:844,height:390},{width:568,height:320}]){
   const touch=await setup(size,true);currentPage=touch;const cdp=await touch.context().newCDPSession(touch);
   await touch.evaluate(()=>lookAtCabinet(0));const x=size.width/2,y=size.height/2;
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:5}]});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+45,y:y-5,id:5}]});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   assert.equal(await touch.evaluate(()=>activeWorld.livingRoom.cabinets[0].target),0,'Swiping over a door must not open it');
   await touch.evaluate(()=>lookAtCabinet(0));await touch.touchscreen.tap(x,y);await touch.evaluate(()=>advanceFurniture());
   assert.equal(await touch.evaluate(()=>activeWorld.livingRoom.cabinets[0].open),1);
   await touch.evaluate(()=>lookAtItem('intercomKey'));await touch.touchscreen.tap(x,y);assert.equal(await touch.evaluate(()=>playerInventory.has('intercomKey')),true);
   assert(await touch.locator('#gameClock').isHidden());
   await touch.evaluate(()=>lookAtCabinet(1));await touch.locator('#interact').tap();await touch.evaluate(()=>advanceFurniture());
   await touch.evaluate(()=>lookAtItem('watch'));await touch.locator('#interact').tap();assert(await touch.locator('#gameClock').isVisible());
   await touch.evaluate(()=>{gameTime.set(2,8,0);lookAtCalendar();});await touch.touchscreen.tap(x,y);
   assert(await touch.locator('#calendarPanel').isVisible());
   const fit=await touch.locator('#calendarSheet').evaluate(element=>{const r=element.getBoundingClientRect(),close=document.getElementById('calendarClose').getBoundingClientRect();return {inside:r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight,close:close.width>=44&&close.height>=44};});assert(fit.inside&&fit.close);
   assert.equal(await touch.locator('#calendarGrid .today').textContent(),'2');assert.equal(await touch.locator('#calendarGrid .past').count(),1);
   await touch.screenshot({path:path.join(out,`calendar-${size.width}.png`)});await touch.locator('#calendarClose').tap();
   await touch.evaluate(()=>drawLiving());await touch.screenshot({path:path.join(out,`living-${size.width}.png`)});
   report.mobile.push({size,fit,swipeIgnored:true,directTap:true,key:true,watch:true});await touch.close();console.log('Mobile '+size.width+'x'+size.height+': taps, swipe cancellation, pickups and calendar passed.');
  }
  assert.deepEqual(errors,[]);report.errors=errors;fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({date:report.initial.date.label,items:report.pickup.items,returnHome:report.returnHome.entered,noKey:report.noKey,calendarMonths:report.calendar.map(c=>c.label),mobile:report.mobile,errors},null,2));
 }catch(error){
  if(currentPage&&!currentPage.isClosed()){await currentPage.screenshot({path:path.join(out,'failure.png')}).catch(()=>{});report.failure=await currentPage.evaluate(()=>({message:document.getElementById('notice')?.textContent,location:currentLocation,clock:gameTime.get(),items:playerInventory.items,target:getInteractionTarget()})).catch(()=>null);}
  fs.writeFileSync(path.join(out,'failure.json'),JSON.stringify({error:error.message,report,errors},null,2));throw error;
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
