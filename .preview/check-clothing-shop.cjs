const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const {browserOptions}=require('./test-runtime.cjs');
const project=path.resolve(__dirname,'..'),out=path.join(__dirname,'clothing-shop-qa');
const game=fs.readdirSync(project).find(file=>file!=='index.html'&&file.endsWith('.html'));

(async()=>{
 const browser=await chromium.launch({...browserOptions(),headless:true,
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox']});
 try{
  fs.mkdirSync(out,{recursive:true});
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/three.min.js',route=>route.fulfill({path:require.resolve('three/build/three.min.js'),contentType:'application/javascript'}));
  await page.addInitScript(()=>{
   window.qaNow=1000;Object.defineProperty(performance,'now',{value:()=>qaNow});
   requestAnimationFrame=()=>0;Element.prototype.requestFullscreen=()=>Promise.reject();
  });
  await page.goto(pathToFileURL(path.join(project,game)).href,{waitUntil:'load',timeout:60000});
  await page.evaluate(()=>{
   window.aimCheckout=(hour=12)=>{
    if(currentLocation!=='home')switchLocation('home',{fresh:true});
    gameTime.set(1,hour,0);
    const {x,z}=activeWorld.clothingShop.counter;
    feetY=.12;yaw=0;pitch=0;C.position.set(x,1.82,z+1.07);
    C.rotation.set(pitch,yaw,0);
    hud.textContent=zone(C.position.x,C.position.z);
    updateInteraction(performance.now());applyGameLighting(activeWorld);R.render(activeWorld.scene,C);
    return {clear:!hit(C.position.x,C.position.z,feetY),action:getInteractionTarget()?.action,allowed:getInteractionTarget()?.allowed};
   };
   window.inspectHangers=()=>activeWorld.wardrobe.hangingGarments.map(garment=>
    [garment.userData.outfit,garment.parent.name,garment.geometry.index.count]);
   mainMenu.start('tester');
  });
  const dialog=page.locator('#clothingShopDialog');
  const readMoney=async selector=>(await dialog.locator(selector).textContent()).replace(/\s+/g,' ');
  assert.deepEqual(await page.evaluate(()=>aimCheckout(23)),{clear:true,action:'buyClothes',allowed:false});
  await page.keyboard.press('e');assert.equal(await page.evaluate(()=>clothingStore.opened),false);
  assert.deepEqual(await page.evaluate(()=>aimCheckout()),{clear:true,action:'buyClothes',allowed:true});
  await page.locator('#interact').tap();
  await dialog.waitFor({state:'visible'});
  assert(await dialog.locator('img').evaluate(async image=>{await image.decode();return image.naturalWidth>0;}));
  assert.equal(await readMoney('.shop-price'),'Бесплатно в тестовом режиме');
  assert.equal(await readMoney('.shop-balance'),'5 000 $TIKK');
  await dialog.getByRole('button',{name:'Купить'}).tap();
  assert.equal(await readMoney('.shop-balance'),'5 000 $TIKK');
  assert.match(await dialog.getByRole('status').textContent(),/на вешалке/);
  assert.equal(await dialog.getByRole('button',{name:'Куплено'}).isDisabled(),true);
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(()=>mainMenu.phase),'game');
  assert.equal(await dialog.isVisible(),false);
  const stored=await page.evaluate(()=>{
   switchLocation('apartment',{fresh:true});
   return {hangers:inspectHangers(),equipped:playerClothing.equipped,owned:[...playerClothing.owned]};
  });
  assert.equal(stored.equipped,'casual');
  assert.deepEqual(stored.owned,['cityRhythm']);
  assert.deepEqual(stored.hangers.map(([id,hanger])=>[id,hanger]),[['uniform','wardrobe-hanger-2'],['cityRhythm','wardrobe-hanger-4']]);
  assert(stored.hangers[1][2]>3000);
  await page.setViewportSize({width:1150,height:740});
  const aimed=await page.evaluate(()=>{
   resize();
   window.aimHanger=(slot=1)=>{
    const wardrobe=activeWorld.wardrobe;
    if(wardrobe.openSide!==0){wardrobe.toggle(0);wardrobe.update(.8);}
    const scale=activeWorld.scene.scale.x,x=wardrobe.hangingGarments[slot].parent.position.x*scale;
    feetY=0;C.position.set(x,1.7,-2.35);C.lookAt(x,1.26,-.39*scale);yaw=C.rotation.y;pitch=C.rotation.x;
    updateInteraction(performance.now());
    return getInteractionTarget()?.outfit;
   };
   return aimHanger();
  });
  assert.equal(aimed,'cityRhythm');
  await page.keyboard.down('e');
  await page.evaluate(()=>{qaNow+=1400;updateInteraction(performance.now());});
  await page.keyboard.up('e');
  const equipped=await page.evaluate(()=>{
   const mesh=playerAvatar.model.root.getObjectByName('player-cityRhythm-first-person');
   return {outfit:playerAvatar.outfit,hangers:inspectHangers(),visible:mesh?.visible,
    skeletonMatches:mesh?.skeleton===playerAvatar.model.mesh.skeleton};
  });
  assert.equal(equipped.outfit,'cityRhythm');
  assert(equipped.visible&&equipped.skeletonMatches);
  assert.deepEqual(equipped.hangers.map(row=>row[0]),['uniform','casual']);
  const storyCheckout=await page.evaluate(()=>{
   mainMenu.start('story');document.getElementById('beginChapter').click();
   return {...aimCheckout(),phase:mainMenu.phase,mode:gameMode};
  });
  assert.deepEqual(storyCheckout,{clear:true,action:'buyClothes',allowed:true,phase:'game',mode:'story'});
  await page.keyboard.press('e');
  await dialog.waitFor({state:'visible',timeout:3500});
  assert.equal(await readMoney('.shop-price'),'5 000 $TIKK');
  await page.screenshot({path:path.join(out,'catalog.png')});
  await dialog.getByRole('button',{name:'Купить'}).click();
  assert.equal(await readMoney('.shop-balance'),'0 $TIKK');
  await dialog.getByRole('button',{name:'Закрыть магазин'}).click();
  await page.evaluate(()=>{switchLocation('apartment',{fresh:true});aimHanger();});
  const paid=await page.evaluate(()=>({hangers:inspectHangers(),owned:[...playerClothing.owned]}));
  assert.deepEqual(paid.owned,['cityRhythm']);
  assert.deepEqual(paid.hangers,stored.hangers);
  await page.evaluate(()=>{applyGameLighting(activeWorld);R.render(activeWorld.scene,C);});
  await page.screenshot({path:path.join(out,'on-hanger.png')});
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({stored,equipped,paid,errors}));
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
