const storyCheckpoint=require('./story-checkpoint.cjs');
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
    const [x,y,z]=activeWorld.clothingShop.checkout;
    feetY=.12;C.position.set(x+.90,1.82,z-.41);C.lookAt(x,y+.29,z);
    yaw=C.rotation.y;pitch=C.rotation.x;
    hud.textContent=zone(C.position.x,C.position.z);
    updateInteraction(performance.now());applyGameLighting(activeWorld);R.render(activeWorld.scene,C);
    return {clear:!hit(C.position.x,C.position.z,feetY),action:getInteractionTarget()?.action,allowed:getInteractionTarget()?.allowed};
   };
   window.inspectHangers=()=>activeWorld.wardrobe.hangingGarments.map(garment=>
    [garment.userData.outfit,garment.parent.name,garment.geometry.index.count]);
   mainMenu.start('tester');
  });
  const dialog=page.locator('#clothingShopDialog');
  const checkout=page.locator('#clothingCheckout');
  const city=dialog.getByRole('listitem').filter({hasText:'Городской ритм'});
  const weekend=dialog.getByRole('listitem').filter({hasText:'Свободный день'});
  const winter=dialog.getByRole('listitem').filter({hasText:'Зима 2021'});
  const thanks=()=>page.evaluate(()=>gameAudio.debug.stats.played['shop-purchase-thanks']??0);
  const readMoney=async selector=>(await dialog.locator(selector).textContent()).replace(/\s+/g,' ');
  assert.deepEqual(await page.evaluate(()=>aimCheckout(23)),{clear:true,action:'buyClothes',allowed:false});
  await page.keyboard.press('e');assert.equal(await page.evaluate(()=>clothingStore.opened),false);
  assert.deepEqual(await page.evaluate(()=>{qaNow+=3000;return aimCheckout();}),{clear:true,action:'buyClothes',allowed:true});
  assert(await checkout.isVisible());
  assert(!(await page.locator('#interact').isVisible()));
  const anchor=await page.evaluate(()=>{
   const shop=activeWorld.clothingShop,point=new THREE.Vector3(...shop.checkout).project(C);
   const rect=R.domElement.getBoundingClientRect(),button=document.getElementById('clothingCheckout').getBoundingClientRect();
   return {dx:button.x+button.width/2-rect.left-(point.x+1)*rect.width/2,
    dy:button.y+button.height/2-rect.top-(1-point.y)*rect.height/2,
    sellerZ:activeWorld.clothingSeller.root.position.z,counterZ:shop.counter.z,checkoutZ:shop.checkout[2],
    facing:activeWorld.clothingSeller.root.rotation.y};
  });
  assert(Math.abs(anchor.dx)<1&&Math.abs(anchor.dy)<1);
  assert(anchor.sellerZ>anchor.counterZ&&anchor.counterZ>anchor.checkoutZ);
  assert(Math.abs(anchor.facing-Math.PI)<.001);
  await page.screenshot({path:path.join(out,'checkout-button.png')});
  await checkout.tap();
  await dialog.waitFor({state:'visible'});
  assert.equal(await thanks(),0);
  assert.deepEqual(await dialog.locator('img').evaluateAll(images=>Promise.all(images.map(async image=>{
   await image.decode();return image.naturalWidth>0;
  }))),[true,true,true]);
  assert.equal(await city.locator('.shop-price').textContent(),'Бесплатно в тестовом режиме');
  assert.equal(await weekend.locator('.shop-price').textContent(),'Бесплатно в тестовом режиме');
  assert.equal(await winter.locator('.shop-price').textContent(),'Бесплатно в тестовом режиме');
  assert.equal(await readMoney('.shop-balance'),'5 000 $TIKK');
  await city.getByRole('button',{name:'Купить'}).tap();
  assert.equal(await readMoney('.shop-balance'),'5 000 $TIKK');
  assert.match(await dialog.getByRole('status').textContent(),/на вешалке/);
  assert.match(await dialog.getByRole('status').textContent(),/Отличный выбор, братан!/);
  await page.waitForFunction(()=>gameAudio.debug.stats.played['shop-purchase-thanks']===1);
  assert.equal(await city.getByRole('button',{name:'Куплено'}).isDisabled(),true);
  await weekend.getByRole('button',{name:'Купить'}).tap();
  assert.equal(await readMoney('.shop-balance'),'5 000 $TIKK');
  assert.equal(await weekend.getByRole('button',{name:'Куплено'}).isDisabled(),true);
  await page.waitForFunction(()=>gameAudio.debug.stats.played['shop-purchase-thanks']===2);
  await winter.getByRole('button',{name:'Купить'}).tap();
  assert.equal(await readMoney('.shop-balance'),'5 000 $TIKK');
  assert.equal(await winter.getByRole('button',{name:'Куплено'}).isDisabled(),true);
  await page.waitForFunction(()=>gameAudio.debug.stats.played['shop-purchase-thanks']===3);
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(()=>mainMenu.phase),'game');
  assert.equal(await dialog.isVisible(),false);
  const stored=await page.evaluate(()=>{
   switchLocation('apartment',{fresh:true});
   return {hangers:inspectHangers(),equipped:playerClothing.equipped,owned:[...playerClothing.owned]};
  });
  assert.equal(stored.equipped,'casual');
  assert.deepEqual(stored.owned,['cityRhythm','weekend','winter2021']);
  assert.deepEqual(stored.hangers.map(([id,hanger])=>[id,hanger]),
   [['uniform','wardrobe-hanger-2'],['cityRhythm','wardrobe-hanger-4'],['weekend','wardrobe-hanger-1'],['winter2021','wardrobe-hanger-3']]);
  assert(stored.hangers[1][2]>3000);
  assert(stored.hangers[2][2]>3000);
  assert(stored.hangers[3][2]>3000);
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
  assert.deepEqual(equipped.hangers.map(row=>row[0]),['uniform','casual','weekend','winter2021']);
  assert.equal(await page.evaluate(()=>aimHanger(2)),'weekend');
  await page.keyboard.down('e');
  await page.evaluate(()=>{qaNow+=1400;updateInteraction(performance.now());});
  await page.keyboard.up('e');
  const weekendEquipped=await page.evaluate(()=>{
   const mesh=playerAvatar.model.root.getObjectByName('player-weekend-first-person');
   return {outfit:playerAvatar.outfit,hangers:inspectHangers(),visible:mesh?.visible,
    skeletonMatches:mesh?.skeleton===playerAvatar.model.mesh.skeleton};
  });
  assert.equal(weekendEquipped.outfit,'weekend');
  assert(weekendEquipped.visible&&weekendEquipped.skeletonMatches);
  assert.deepEqual(weekendEquipped.hangers.map(row=>row[0]),['uniform','casual','cityRhythm','winter2021']);
  assert.equal(await page.evaluate(()=>aimHanger(3)),'winter2021');
  await page.evaluate(()=>{applyGameLighting(activeWorld);R.render(activeWorld.scene,C);});
  await page.screenshot({path:path.join(out,'four-outfits.png')});
  await page.keyboard.down('e');
  await page.evaluate(()=>{qaNow+=1400;updateInteraction(performance.now());});
  await page.keyboard.up('e');
  const winterEquipped=await page.evaluate(()=>{
   const mesh=playerAvatar.model.root.getObjectByName('player-winter2021-first-person');
   const ears=playerAvatar.model.names.head.getObjectByName('winter-2021-bunny-ears');
   return {outfit:playerAvatar.outfit,hangers:inspectHangers(),visible:mesh?.visible,
    skeletonMatches:mesh?.skeleton===playerAvatar.model.mesh.skeleton,
    earsOnHead:ears?.parent===playerAvatar.model.names.head&&ears.visible&&ears.children.filter(child=>child.name==='bunny-ear').length===2,
    earsInFirstPerson:ears?.children.some(child=>child.layers.test(mesh.layers))};
  });
  assert.equal(winterEquipped.outfit,'winter2021');
  assert(winterEquipped.visible&&winterEquipped.skeletonMatches);
  assert(winterEquipped.earsOnHead&&!winterEquipped.earsInFirstPerson);
  assert.deepEqual(winterEquipped.hangers.map(row=>row[0]),['uniform','casual','cityRhythm','weekend']);
  const accessorySwap=await page.evaluate(()=>{
   const ears=playerAvatar.model.names.head.getObjectByName('winter-2021-bunny-ears');
   playerAvatar.setOutfit('weekend');
   const hidden=!ears.visible;
   playerAvatar.setOutfit('winter2021');
   return {hidden,restored:ears.visible};
  });
  assert.deepEqual(accessorySwap,{hidden:true,restored:true});
  await page.evaluate(storyCheckpoint);
  const storyCheckout=await page.evaluate(()=>{
   return {...aimCheckout(),phase:mainMenu.phase,mode:gameMode};
  });
  assert.deepEqual(storyCheckout,{clear:true,action:'buyClothes',allowed:true,phase:'game',mode:'story'});
  await page.keyboard.press('e');
  await dialog.waitFor({state:'visible',timeout:3500});
  assert.equal((await city.locator('.shop-price').textContent()).replace(/\s+/g,' '),'5 000 $TIKK');
  assert.equal((await weekend.locator('.shop-price').textContent()).replace(/\s+/g,' '),'4 000 $TIKK');
  assert.equal((await winter.locator('.shop-price').textContent()).replace(/\s+/g,' '),'10 021 $TIKK');
  assert.equal(await readMoney('.shop-balance'),'0 $TIKK');
  for(const product of [city,weekend,winter]){
   assert.equal(await product.getByRole('button',{name:'Не хватает $TIKK'}).isDisabled(),true);
  }
  await page.screenshot({path:path.join(out,'catalog.png')});
  await weekend.getByRole('button',{name:'Не хватает $TIKK'}).evaluate(button=>button.click());
  assert.equal(await readMoney('.shop-balance'),'0 $TIKK');
  assert.equal(await thanks(),3);
  await dialog.getByRole('button',{name:'Закрыть магазин'}).click();
  const storyWardrobe=await page.evaluate(()=>{
   switchLocation('apartment',{fresh:true});
   return {hangers:inspectHangers(),owned:[...playerClothing.owned]};
  });
  assert.deepEqual(storyWardrobe.owned,[]);
  assert.deepEqual(storyWardrobe.hangers.map(([id,hanger])=>[id,hanger]),[['uniform','wardrobe-hanger-2']]);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({stored,equipped,weekendEquipped,winterEquipped,storyWardrobe,anchor,thanks:await thanks(),errors}));
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
