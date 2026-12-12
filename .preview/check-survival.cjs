const storyCheckpoint=require('./story-checkpoint.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const {browserOptions,withoutRendering}=require('./test-runtime.cjs');
const root=path.resolve(__dirname,'..'),out=path.join(__dirname,'survival-qa');
const source=fs.readFileSync(path.join(root,'assets/survival/needs.js'),'utf8');
const makeState=vm.runInNewContext(source+'\ncreateNeedsState;');

const empty=makeState();
assert.equal(empty.advance(2*1440).breakdown,null);
assert.equal(empty.snapshot().readings.toilet,100);
assert.equal(empty.advance(1440).breakdown,'thirst');
const eating=makeState();eating.consume('belyash');eating.advance(1440);
assert.equal(eating.snapshot().readings.toilet,72);
eating.advance(720);assert.equal(eating.snapshot().readings.toilet,72);
eating.useToilet();assert.equal(eating.snapshot().readings.toilet,100);
const toilet=makeState();for(let i=0;i<4;i++)toilet.consume('samsa');
assert.equal(toilet.advance(3*1440).breakdown,'toilet');
const hunger=makeState();for(let day=0;day<29;day++){hunger.advance(1440);hunger.consume('water');}
assert.equal(hunger.advance(1440.01).breakdown,'hunger');
const warning=makeState();warning.restore({readings:{hunger:100,thirst:21,toilet:100},digestion:0});
assert.deepEqual(Array.from(warning.advance(700).warnings,x=>x.level),[20,15,10,5]);

(async()=>{
 const browser=await chromium.launch({...browserOptions(),headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox']});
 try{
  fs.mkdirSync(out,{recursive:true});
  const page=await browser.newPage({viewport:{width:568,height:320},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/three.min.js',route=>route.fulfill({body:withoutRendering(fs.readFileSync(require.resolve('three/build/three.min.js'),'utf8')),contentType:'application/javascript'}));
  await page.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=callback=>callback.name==='loop'?0:raf(callback);Element.prototype.requestFullscreen=()=>Promise.reject();});
  const file=fs.readdirSync(root).find(name=>name!=='index.html'&&name.endsWith('.html'));
  const ready=()=>page.waitForFunction(()=>mainMenu.phase==='game'&&!sceneLoading.active,null,{polling:50,timeout:60000});
  await page.goto(pathToFileURL(path.join(root,file)).href,{waitUntil:'domcontentloaded',timeout:90000});
  await page.evaluate(storyCheckpoint);await ready();
  assert.deepEqual(await page.locator('#needsHUD strong').allTextContents(),['100%','100%','100%']);
  await page.evaluate(()=>{
   window.aimAt=(x,z,tx,tz)=>{C.position.set(x,1.7,z);C.lookAt(tx,1.1,tz);yaw=C.rotation.y;pitch=C.rotation.x;feetY=0;updateInteraction(performance.now());};
   playerInventory.collect('intercomKey');playerInventory.collect('food-samsa');gameCash.spend(125);
   gamePhone.alarm.restore({enabled:true,minute:390,tone:'gentle'});
   aimAt(2.2,1.77,2.2,.84);
  });
  await page.locator('#gameMenu').tap();await page.locator('#saveStory').tap();
  assert.equal(await page.locator('#saveStoryStatus').innerText(),'Игра сохранена.');
  await page.locator('#resumeGame').tap();
  await page.evaluate(()=>{
   const slot=playerInventory.slots.indexOf('food-samsa');playerInventory.use(slot);
   gameTime.set(2,6,55,{survival:true});
  });
  assert.deepEqual(await page.locator('#needsHUD strong').allTextContents(),['97%','67%','69%']);
  assert.equal(await page.evaluate(()=>getInteractionTarget()?.id),'needs-water');
  await page.locator('#interact').tap();assert.equal(await page.locator('#needsHUD strong').nth(1).innerText(),'100%');
  const toiletSpot=await page.evaluate(()=>{
   activeWorld.bathroomDoor.setOpen(true,true);
   const station=activeWorld.scene.needsStations.find(x=>x.kind==='toilet').position;
   for(let dz=-.75;dz<.8;dz+=.15)for(let dx=-.45;dx<.45;dx+=.15){
    const x=station[0]+dx,z=station[2]+dz;
    if(activeWorld.roomAt(x,z)!=='Ванная'||hit(x,z,0))continue;
    aimAt(x,z,station[0],station[2]);if(getInteractionTarget()?.id==='needs-toilet')return [x,z];
   }
   return null;
  });assert(toiletSpot,'Bathroom needs a walkable interaction position');
  await page.locator('#interact').tap();assert.equal(await page.locator('#needsHUD strong').nth(2).innerText(),'100%');
  await page.evaluate(()=>gameTime.set(4,18,32,{survival:true}));
  assert.match(await page.locator('#needsWarning').innerText(),/Жажда · 20%/);
  await page.evaluate(()=>gameTime.set(5,6,55,{survival:true}));
  assert(await page.locator('#needsDefeat').isVisible());
  assert.match(await page.locator('.needsCause').innerText(),/обезвоживания/);
  assert.equal(await page.locator('#needsHUD strong').nth(1).innerText(),'0%');
  const frozen=await page.evaluate(()=>{const before=clockElapsedMs;loop(last+5000);return clockElapsedMs===before;});assert(frozen);
  await page.locator('.needsDefeatBackdrop').evaluate(image=>image.decode());
  await page.screenshot({path:path.join(out,'defeat-568.png'),animations:'disabled'});
  await page.locator('#needsLoad').tap();await ready();
  const restored=await page.evaluate(()=>({cash:gameCash.balance,items:playerInventory.items,day:gameTime.get().day,stats:playerNeeds.readings,alarm:gamePhone.alarm.snapshot()}));
  assert.deepEqual(restored,{cash:375,items:['intercomKey','food-samsa'],day:1,stats:{hunger:100,thirst:100,toilet:100},alarm:{enabled:true,minute:390,tone:'gentle'}});
  await page.reload({waitUntil:'domcontentloaded',timeout:90000});
  assert.equal(await page.evaluate(()=>document.getElementById('continueStory').hidden),false);
  await page.evaluate(()=>{mainMenu.render(1);mainMenu.render(6200);});
  await page.locator('#continueStory').tap();await ready();
  assert.equal(await page.evaluate(()=>gameCash.balance),375);
  assert.deepEqual(await page.evaluate(()=>gamePhone.alarm.snapshot()),{enabled:true,minute:390,tone:'gentle'});
  await page.evaluate(()=>gameTime.set(5,6,55,{survival:true}));
  await page.locator('#needsRestart').tap();
  await page.locator('#beginChapter').tap();await ready();
  assert.deepEqual(await page.evaluate(()=>[gameCash.balance,gameTime.get().day,playerInventory.items.length]),[0,1,0]);
  assert(await page.locator('#firstDay .dream').isVisible());
  await page.evaluate(storyCheckpoint,{step:'shower',cash:0,time:515});
  assert.deepEqual(await page.evaluate(()=>gamePhone.alarm.snapshot()),{enabled:false,minute:420,tone:'classic'});
  for(const building of ['college1','college2']){
   const reachable=await page.evaluate(id=>{
    playerClothing.equipped='uniform';playerAvatar.setOutfit('uniform');switchLocation(id,{fresh:true,deferRender:true});
    if(currentLocation!==id)throw Error('Could not enter '+id);
    for(const station of activeWorld.scene.needsStations){
     const [sx,sy,sz]=station.position;
     for(const radius of [.28,.5,.75,1.0])for(let i=0;i<12;i++){
      const angle=i*Math.PI/6,x=sx+radius*Math.sin(angle),z=sz+radius*Math.cos(angle);
      if(activeWorld.groundAt(x,z,sy)==null||hit(x,z,sy))continue;
      feetY=sy;C.position.set(x,sy+1.7,z);C.lookAt(sx,sy+1.1,sz);yaw=C.rotation.y;pitch=C.rotation.x;
      if(getInteractionTarget()?.id==='needs-toilet')return true;
     }
    }
    return false;
   },building);assert(reachable,building+' needs an accessible toilet');
  }
  assert.deepEqual(errors,[]);console.log('PASS mobile HUD, digestion, station interactions, warnings, defeat, restart and checkpoint after reload');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
