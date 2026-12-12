const storyCheckpoint=require('./story-checkpoint.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),out=path.join(__dirname,'currency-qa'),logicOnly=process.argv.includes('--logic-only');fs.mkdirSync(out,{recursive:true});const game=fs.readdirSync(root).find(n=>n!=='index.html'&&n.endsWith('.html'));
(async()=>{
 const browser=await chromium.launch({...require('./test-runtime.cjs').browserOptions(),headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox']}),report={},errors=[];let page;
 try{
  page=await browser.newPage({viewport:{width:1240,height:720},hasTouch:true});page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/WebGLProgram|shader error/.test(m.text()))errors.push(m.text());});
  if(logicOnly)page.screenshot=async()=>Buffer.alloc(0);
  await page.route('**/three.min.js',r=>r.fulfill(logicOnly?{body:require('./test-runtime.cjs').withoutRendering(fs.readFileSync(require.resolve('three/build/three.min.js'),'utf8')),contentType:'application/javascript'}:{path:require.resolve('three/build/three.min.js'),contentType:'application/javascript'}));await page.addInitScript(()=>{requestAnimationFrame=()=>0;Element.prototype.requestFullscreen=()=>Promise.reject();});
  await page.goto(pathToFileURL(path.join(root,game)).href,{waitUntil:'load',timeout:120000});assert.deepEqual(errors,[],'Initialization');await page.evaluate(()=>mainMenu.start('tester'));
  await page.evaluate(()=>{window.cashRender=R.render;R.render=()=>{};window.drawCash=()=>{applyGameLighting(activeWorld);cashRender.call(R,activeWorld.scene,C);};});
  report.initial=await page.evaluate(()=>({cash:gameCash.balance,bank:clothingStore.balance,rules:gameMoney.rules,clock:document.getElementById('clockTime').textContent}));assert.equal(report.initial.cash,0);assert.equal(report.initial.bank,5000);assert(await page.locator('#gameClock').isVisible());
  // The existing inventory now allows taking the watch off and wearing it again.
  await page.evaluate(()=>inventoryUI.open());await page.locator('[data-inventory-slot="1"]').click();await page.locator('#inventoryWatchToggle').click();assert.equal(await page.evaluate(()=>playerInventory.watchEquipped),false);assert(await page.locator('#gameClock').isHidden());
  await page.locator('#inventoryClose').click();await page.evaluate(()=>gamePhone.open());assert(await page.locator('#gameClock').isVisible());assert.equal(await page.locator('#phoneStatusTime').textContent(),await page.locator('#clockTime').textContent());await page.locator('#phoneClose').click();assert(await page.locator('#gameClock').isHidden());await page.evaluate(()=>playerInventory.equipWatch());
  await page.evaluate(()=>{
   gameTime.set(1,12,0);const a=activeWorld.pedestrians.actors.find(a=>a.route.name.includes('запад'));window.currencyWalker=a;C.position.set(a.root.position.x,1.83,a.root.position.z+3);feetY=.13;fly=0;activeWorld.pedestrians.update(clockElapsedMs,{x:C.position.x,z:C.position.z,feet:feetY},true);gameMoney.reset();
  });
  report.rare=await page.evaluate(()=>{
   const a=currencyWalker,world=activeWorld,save=Math.random;let rolls=0;
   try{
    Math.random=()=>{rolls++;return .15;};for(let i=0;i<120;i++)gameMoney.onWalk(world,'college',a,.1);const failed=gameMoney.debug.flatMap(r=>r.drops).length;
    Math.random=()=>{rolls++;return .14999;};for(let i=0;i<120;i++)gameMoney.onWalk(world,'college',a,.1);const won=gameMoney.debug.flatMap(r=>r.drops).length;
    const before=rolls;for(let i=0;i<600;i++)gameMoney.onWalk(world,'college',a,.1);const dailyRolls=rolls-before;
    for(let i=0;i<12;i++)gameMoney.update(.05);
    return {failed,won,dailyRolls,rolls,drops:gameMoney.debug};
   }finally{Math.random=save;}
  });assert.equal(report.rare.failed,0);assert.equal(report.rare.won,1);assert.equal(report.rare.dailyRolls,0);assert.equal(report.rare.drops[0].drops[0].amount,100);assert(report.rare.drops[0].drops[0].settled);console.log('Rare chance and one drop per NPC/day passed');
  report.integration=await page.evaluate(()=>{
   let calls=0,distance=0;const saved=gameMoney.onWalk,rng=Math.random;try{gameMoney.onWalk=(...args)=>{calls++;distance+=args[3];saved(...args);};Math.random=()=>.99;for(let i=1;i<=5;i++)activeWorld.pedestrians.update(clockElapsedMs+i*50,{x:C.position.x,z:C.position.z,feet:feetY});const walkingCalls=calls;calls=0;gameTime.set(1,14,0);return {walkingCalls,distance,seekCalls:calls,drops:gameMoney.debug[0].drops.length};}finally{gameMoney.onWalk=saved;Math.random=rng;}
  });assert(report.integration.walkingCalls>0);assert.equal(report.integration.seekCalls,0);assert.equal(report.integration.drops,1);
  await page.evaluate(async()=>{
   const d=gameMoney.debug[0].drops[0],p=new THREE.Vector3(...d.position);window.currencyDropId=d.id;window.lookAtCash=()=>{C.position.set(p.x, p.y+1.7,p.z+1.1);feetY=p.y-.012;fly=0;C.lookAt(p.x,p.y+.02,p.z);yaw=C.rotation.y;pitch=C.rotation.x;C.updateMatrixWorld();updateInteraction(performance.now());};lookAtCash();
   const root=activeWorld.scene.getObjectByName(d.id),m=root.children.find(o=>o.isMesh&&o.geometry.attributes.position.count>100);await Promise.all([m.material.map,m.material.normalMap].map(t=>t.image.decode()));window.currencyAction=getInteractionTarget();drawCash();
  });assert.equal(await page.evaluate(()=>currencyAction?.action),'pickupMoney');await page.screenshot({path:path.join(out,'banknote-on-ground.png')});
  report.guards=await page.evaluate(()=>{
   const p=C.position.clone(),old=currencyAction;C.position.x+=12;const far=gameMoney.collect(old);C.position.copy(p);fly=1;const flying=gameMoney.collect(old);fly=0;
   const drop=gameMoney.debug[0].drops[0],midX=(p.x+drop.position[0])/2,midZ=(p.z+drop.position[2])/2;activeWorld.colliders.push([midX-.1,midZ-.1,midX+.1,midZ+.1,0,2]);const wall=gameMoney.collect(old);activeWorld.colliders.pop();lookAtCash();return {far,flying,wall,cash:gameCash.balance};
  });assert.deepEqual(report.guards,{far:false,flying:false,wall:false,cash:0});
  await page.evaluate(()=>gamePhone.open());await page.locator('[data-app="bank"]').click();assert.equal(await page.locator('.phoneBankBalance').innerText(),'5 000');assert.equal(await page.evaluate(()=>gameMoney.collect(currencyAction)),false);await page.locator('#phoneClose').click();
  await page.evaluate(()=>{for(let i=0;i<3;i++){playerInventory.registerItem('currency-test-'+i,{name:'Тестовый предмет'});playerInventory.collect('currency-test-'+i);}lookAtCash();});assert.equal(await page.evaluate(()=>playerInventory.slots.filter(Boolean).length),5);
  await page.keyboard.press('e');report.pickup=await page.evaluate(()=>({cash:gameCash.balance,bank:clothingStore.balance,duplicate:gameMoney.collect(currencyAction),drops:gameMoney.debug.flatMap(r=>r.drops).length,hud:document.getElementById('moneyBalance').textContent}));assert.deepEqual(report.pickup,{cash:100,bank:5000,duplicate:false,drops:0,hud:'100'});assert(await page.locator('#moneyGain').isVisible());console.log('Physical pickup adds 100 cash; online account unchanged');
  await page.evaluate(()=>{C.position.set(-5,1.83,32);feetY=.13;C.lookAt(-5,1.3,-5);yaw=C.rotation.y;pitch=C.rotation.x;drawCash();});await page.screenshot({path:path.join(out,'cash-and-watch-hud.png')});
  await page.evaluate(()=>{gamePhone.open();gamePhone.show('bank');});assert.equal(await page.locator('.phoneBankBalance').innerText(),'5 000');await page.screenshot({path:path.join(out,'cash-separate-from-bank.png')});await page.locator('#phoneClose').click();
  report.invalid=await page.evaluate(()=>{const old=gameCash.balance;return {negative:gameCash.credit(-100),fractional:gameCash.credit(.5),nan:gameCash.credit(NaN),overflow:gameCash.credit(Number.MAX_SAFE_INTEGER),unchanged:gameCash.balance===old};});assert.deepEqual(report.invalid,{negative:false,fractional:false,nan:false,overflow:false,unchanged:true});
  report.mobile=[];for(const size of [{width:844,height:390},{width:568,height:320}]){await page.setViewportSize(size);await page.evaluate(()=>{resize();drawCash();});const bounds=await page.locator('#playerStatusHUD').boundingBox();assert(bounds.x>=0&&bounds.x+bounds.width<size.width-100&&bounds.y>=0&&bounds.height>=44);report.mobile.push({size,bounds});await page.screenshot({path:path.join(out,'hud-'+size.width+'.png')});}
  // Cash comes from Mom after getting ready. The phone still shows time without a watch.
  await page.evaluate(storyCheckpoint,{step:'shower',cash:0,time:515});assert(await page.locator('#gameClock').isHidden());assert.equal(await page.locator('#clockTime').textContent(),'');assert.equal(await page.evaluate(()=>gameCash.balance),0);assert.equal(await page.evaluate(()=>clothingStore.balance),0);assert.deepEqual(await page.evaluate(()=>gameMoney.debug),[]);
  await page.evaluate(()=>{gamePhone.open();gamePhone.show('bank');});assert.equal(await page.locator('.phoneBankBalance').innerText(),'0');assert(await page.locator('#gameClock').isVisible());await page.locator('#phoneClose').click();assert(await page.locator('#gameClock').isHidden());await page.evaluate(()=>drawCash());await page.screenshot({path:path.join(out,'story-no-watch.png')});
  assert.deepEqual(errors,[]);report.errors=errors;console.log('PASS rare banknote drops, cash/account separation, pickup guards, watch and phone time, responsive HUD and new game reset');
 }finally{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));if(errors.length)console.error(errors);await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
