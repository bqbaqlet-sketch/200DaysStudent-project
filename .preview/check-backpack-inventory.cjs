const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const {browserOptions}=require('./test-runtime.cjs');
const root=path.resolve(__dirname,'..'),out=path.join(__dirname,'backpack-inventory-qa');fs.mkdirSync(out,{recursive:true});
const game=fs.readdirSync(root).find(f=>f!=='index.html'&&f.endsWith('.html'));
(async()=>{
 const browser=await chromium.launch({...browserOptions(),headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox']});
 let page;const errors=[],report={};
 try{
  page=await browser.newPage({viewport:{width:1280,height:800},hasTouch:true,deviceScaleFactor:1});
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/WebGLProgram|shader error/.test(m.text()))errors.push(m.text());});
  await page.route('**/three.min.js',r=>r.fulfill({path:require.resolve('three/build/three.min.js'),contentType:'application/javascript'}));
  await page.addInitScript(()=>{
   requestAnimationFrame=()=>0;Element.prototype.requestFullscreen=()=>Promise.reject();window.inventoryEvents=[];
   for(const type of ['pointerdown','pointerup','click','pointercancel'])addEventListener(type,event=>{
    const target=event.target.closest?.('button')?.id||event.target.id||event.target.nodeName;
    queueMicrotask(()=>{inventoryEvents.push({type,target,opened:window.inventoryUI?.opened,x:event.clientX,y:event.clientY});if(inventoryEvents.length>35)inventoryEvents.shift();});
   },true);
  });
  await page.goto(pathToFileURL(path.join(root,game)).href,{waitUntil:'load',timeout:60000});assert.deepEqual(errors,[],'Initialization errors');
  await page.evaluate(()=>mainMenu.start('story'));await page.locator('#beginChapter').click();
  await page.evaluate(async()=>{
   await backpackGraphics.material.map.image.decode();
   window.lookAtInventoryObject=object=>{
    activeWorld.scene.updateMatrixWorld(true);const p=object.getWorldPosition(new THREE.Vector3());C.position.set(p.x,1.7,-1.60);feetY=0;fly=0;C.lookAt(p);yaw=C.rotation.y;pitch=C.rotation.x;C.updateMatrixWorld();updateInteraction(performance.now());hud.textContent=zone(C.position.x,C.position.z);applyGameLighting(activeWorld);R.render(activeWorld.scene,C);return {target:getInteractionTarget()?.action,clear:!hit(C.position.x,C.position.z,0)};
   };
   window.lookAtBackpack=()=>lookAtInventoryObject(activeWorld.livingRoom.backpack.hitbox);
   window.advanceInventoryFurniture=()=>{for(let i=0;i<10;i++)activeWorld.livingRoom.update(.05);updateInteraction(performance.now());};
  });
  report.initial=await page.evaluate(()=>({capacity:playerInventory.capacity,items:playerInventory.items,equipped:playerInventory.backpackEquipped,shelf:activeWorld.livingRoom.backpack.shelf.getWorldPosition(new THREE.Vector3()).toArray(),backpack:activeWorld.livingRoom.backpack.root.visible}));
  assert.equal(report.initial.capacity,5);assert(report.initial.backpack&&!report.initial.equipped);assert(report.initial.shelf[1]>1.83);
  await page.evaluate(()=>lookAtBackpack());await page.screenshot({path:path.join(out,'backpack-above-tv.png')});
  await page.locator('#utilityHandle').click();assert.equal(await page.evaluate(()=>inventoryUI.expanded),true);
  await page.locator('#inventoryLauncher').click();assert.equal(await page.locator('.inventorySlot').count(),5);
  await page.screenshot({path:path.join(out,'inventory-five.png')});
  const frozen=await page.evaluate(()=>({clock:clockElapsedMs,position:C.position.toArray()}));
  await page.keyboard.down('w');await page.evaluate(()=>loop(last+3000));await page.keyboard.up('w');
  assert.deepEqual(await page.evaluate(()=>({clock:clockElapsedMs,position:C.position.toArray()})),frozen);
  await page.keyboard.press('Escape');assert(await page.locator('#inventoryPanel').isHidden());assert.equal(await page.evaluate(()=>mainMenu.phase),'game');
  for(const [id,cabinet]of [['intercomKey',0],['watch',1]]){
   await page.evaluate(i=>lookAtInventoryObject(activeWorld.livingRoom.cabinets[i].door),cabinet);await page.keyboard.press('e');await page.evaluate(()=>advanceInventoryFurniture());
   await page.evaluate(id=>lookAtInventoryObject(activeWorld.livingRoom.items.find(item=>item.id===id).hitbox),id);await page.keyboard.press('e');assert.equal(await page.evaluate(id=>playerInventory.has(id),id),true);
  }
  report.baseFull=await page.evaluate(()=>{
   for(let i=1;i<=4;i++)playerInventory.registerItem('test-notebook-'+i,{name:'Тетрадь '+i,icon:'item'});
   const first=[1,2,3].map(i=>playerInventory.collect('test-notebook-'+i)),overflow=playerInventory.collect('test-notebook-4');return {first,overflow,items:playerInventory.items};
  });assert(report.baseFull.first.every(Boolean));assert.equal(report.baseFull.overflow,false);assert.equal(report.baseFull.items.length,5);
  assert.equal((await page.evaluate(()=>lookAtBackpack())).target,'equipBackpack');await page.keyboard.press('e');
  assert.equal(await page.evaluate(()=>playerInventory.capacity),20);assert.equal(await page.evaluate(()=>activeWorld.livingRoom.backpack.root.visible),false);assert.equal(await page.evaluate(()=>playerBackpack.visible),true);
  await page.locator('#inventoryLauncher').click();assert.equal(await page.locator('.inventorySlot').count(),20);
  for(const [from,to]of [[0,5],[1,7]]){await page.locator('[data-inventory-slot="'+from+'"]').click();await page.locator('[data-inventory-slot="'+to+'"]').click();}
  assert.equal(await page.evaluate(()=>playerInventory.slots[0]),'intercomKey');assert.equal(await page.evaluate(()=>playerInventory.slots[7]),'watch');
  assert.equal(await page.evaluate(()=>playerInventory.move(7,0)),false,'A swap cannot store the key in the backpack');
  report.full=await page.evaluate(()=>{
   const added=[];for(let i=4;i<=19;i++){playerInventory.registerItem('test-notebook-'+i,{name:'Тетрадь '+i,icon:'item'});added.push(playerInventory.collect('test-notebook-'+i));}
   return {added,items:playerInventory.items,slots:playerInventory.slots,contents:playerInventory.backpackContents};
  });assert.equal(report.full.items.length,20);assert.equal(report.full.added.filter(Boolean).length,15);assert.equal(report.full.added.at(-1),false);
  await page.evaluate(()=>R.render(activeWorld.scene,C));await page.screenshot({path:path.join(out,'inventory-twenty.png')});
  await page.evaluate(()=>switchLocation('college',{fresh:true}));await page.locator('#inventoryLauncher').click();
  assert(await page.locator('#removeBackpack').isDisabled());assert.equal(await page.evaluate(()=>playerInventory.unequipBackpack()),false);
  await page.evaluate(()=>switchLocation('apartment',{fresh:true}));await page.locator('#inventoryLauncher').click();assert(await page.locator('#removeBackpack').isEnabled());await page.locator('#removeBackpack').click();
  report.stored=await page.evaluate(()=>({capacity:playerInventory.capacity,items:playerInventory.items,stored:playerInventory.storedItems,contents:playerInventory.backpackContents,homeVisible:activeWorld.livingRoom.backpack.root.visible,wornVisible:playerBackpack.visible,watch:playerInventory.has('watch'),key:playerInventory.has('intercomKey'),duplicates:activeWorld.livingRoom.items.map(i=>i.root.visible)}));
  assert.equal(report.stored.capacity,5);assert.equal(report.stored.items.length,5);assert.equal(report.stored.stored.length,15);assert.deepEqual(report.stored.contents,report.full.contents);
  assert(report.stored.homeVisible&&!report.stored.wornVisible&&!report.stored.watch&&report.stored.key);assert.deepEqual(report.stored.duplicates,[false,false]);
  assert.equal(await page.evaluate(()=>playerInventory.collect('watch')),false);assert(await page.locator('#gameClock').isHidden());
  await page.keyboard.press('Escape');
  await page.evaluate(()=>{gameTime.set(2,10,0);switchLocation('college');switchLocation('apartment',{fresh:true});});
  assert.deepEqual(await page.evaluate(()=>playerInventory.backpackContents),report.full.contents);
  await page.evaluate(()=>lookAtBackpack());await page.keyboard.press('e');assert.equal(await page.evaluate(()=>playerInventory.items.length),20);assert(await page.locator('#gameClock').isVisible());
  await page.evaluate(()=>{
   playerAvatar.update();const cam=new THREE.PerspectiveCamera(52,C.aspect,.05,20);cam.layers.enable(1);cam.position.set(C.position.x,1.55,C.position.z-2.0);cam.lookAt(new THREE.Vector3(C.position.x,1.2,C.position.z));R.render(activeWorld.scene,cam);
  });await page.screenshot({path:path.join(out,'worn-backpack.png')});
  await page.locator('#inventoryLauncher').click();
  const recovery=await page.evaluate(()=>({items:playerInventory.slots,equipped:playerInventory.backpackEquipped,root:playerBackpack.uuid}));
  await page.evaluate(()=>R.forceContextLoss());await page.waitForFunction(()=>renderingRecovery.blocked,null,{polling:50});await page.evaluate(()=>R.forceContextRestore());await page.waitForFunction(()=>!renderingRecovery.blocked,null,{polling:100,timeout:30000});
  report.recovery=await page.evaluate(()=>({items:playerInventory.slots,equipped:playerInventory.backpackEquipped,root:playerBackpack.uuid}));assert.deepEqual(report.recovery,recovery);
  await page.evaluate(()=>{mainMenu.start('story');document.getElementById('beginChapter').click();});
  assert.equal(await page.evaluate(()=>playerInventory.capacity),5);assert.deepEqual(await page.evaluate(()=>playerInventory.items),[]);assert.deepEqual(await page.evaluate(()=>playerInventory.storedItems),[]);assert.equal(await page.evaluate(()=>inventoryUI.expanded),false);
  report.mobile=[];const touch=await page.context().newCDPSession(page);
  for(const [width,height]of [[844,390],[568,320]]){
   await page.setViewportSize({width,height});await page.evaluate(()=>{resize();mainMenu.start('story');document.getElementById('beginChapter').click();lookAtBackpack();});
   const before=await page.evaluate(()=>[yaw,pitch]);const x=width-13,y=height/2;
   await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-80,y,id:1}]});await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   assert.equal(await page.evaluate(()=>inventoryUI.expanded),true);assert.deepEqual(await page.evaluate(()=>[yaw,pitch]),before);
   await page.locator('#inventoryLauncher').tap();assert.equal(await page.evaluate(()=>inventoryUI.opened),true,'Touch must open the inventory');assert.equal(await page.locator('.inventorySlot').count(),5);
   await page.evaluate(()=>{playerInventory.collect('intercomKey');playerInventory.collect('watch');});
   await page.locator('[data-inventory-slot="0"]').tap();assert.match(await page.locator('#inventoryHelp').innerText(),/Всегда при вас/);
   await page.locator('[data-inventory-slot="4"]').tap();assert.equal(await page.evaluate(()=>playerInventory.slots[0]),'intercomKey');
   await page.screenshot({path:path.join(out,'mobile-five-'+width+'.png')});await page.locator('#inventoryClose').tap();
   await page.evaluate(()=>lookAtBackpack());await page.touchscreen.tap(width/2,height/2);assert.equal(await page.evaluate(()=>playerInventory.capacity),20);
   await page.locator('#inventoryLauncher').tap();assert.equal(await page.locator('.inventorySlot').count(),20);
   const bounds=await page.locator('#inventoryPanel').boundingBox(),cells=await page.locator('.inventorySlot').evaluateAll(nodes=>nodes.map(n=>({x:n.getBoundingClientRect().x,y:n.getBoundingClientRect().y,width:n.getBoundingClientRect().width,height:n.getBoundingClientRect().height})));
   assert(bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=width&&bounds.y+bounds.height<=height);assert(bounds.width>bounds.height);assert(cells.every(c=>c.width>=43&&c.height>=43));
   await page.screenshot({path:path.join(out,'mobile-twenty-'+width+'.png')});await page.locator('#removeBackpack').tap();assert.equal(await page.locator('.inventorySlot').count(),5);await page.locator('#inventoryClose').tap();
   await page.evaluate(()=>inventoryUI.close(true));
   await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-70,y,id:1}]});await touch.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});assert.equal(await page.evaluate(()=>inventoryUI.expanded),false);
   report.mobile.push({width,height,swipeOpens:true,tapEquip:true,tapMove:true,twentyCellsFit:true,cancelDoesNotOpen:true,bounds});
  }
  await touch.detach();report.errors=errors;assert.deepEqual(errors,[]);fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({initial:report.initial,storedItems:report.stored.stored.length,restoredItems:report.full.items.length,graphicsRecovery:true,mobile:report.mobile,errors},null,2));
 }catch(error){
  if(page&&!page.isClosed()){
   await page.screenshot({path:path.join(out,'failure.png')}).catch(()=>{});console.error('PAGE ERRORS',JSON.stringify(errors));
   const state=await page.evaluate(()=>({events:inventoryEvents,open:inventoryUI.opened,expanded:inventoryUI.expanded,phase:mainMenu.phase,calendar:gameCalendar.opened,shop:clothingStore.opened,time:timeControls.opened,hidden:document.hidden,screen:document.documentElement.dataset.screen})).catch(()=>null);
   console.error('UI STATE',JSON.stringify(state));
  }
  throw error;
 }
 finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
