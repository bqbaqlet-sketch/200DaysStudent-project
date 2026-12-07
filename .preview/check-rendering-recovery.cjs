const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),out=path.join(__dirname,'rendering-recovery-qa');fs.mkdirSync(out,{recursive:true});
const game=path.join(root,fs.readdirSync(root).find(name=>name!=='index.html'&&name.endsWith('.html')));
(async()=>{
 const browser=await chromium.launch({...require('./test-runtime.cjs').browserOptions(),headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox']});
 try{
  const errors=[],report={};
  async function setup(size,mobile=false){
   const page=await browser.newPage({viewport:size,isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
   page.on('pageerror',error=>errors.push(error.message));
   page.on('console',message=>{if(message.type()==='error'&&/WebGLProgram|shader error|SecurityError/.test(message.text()))errors.push(message.text());});
   await page.route('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',route=>route.fulfill({path:require.resolve('three/build/three.min.js'),contentType:'application/javascript'}));
   await page.addInitScript(()=>{requestAnimationFrame=()=>0;Element.prototype.requestFullscreen=()=>Promise.reject();});
   await page.goto(pathToFileURL(game).href,{waitUntil:'load',timeout:60000});
   await page.evaluate(async()=>{
    mainMenu.start('tester');switchLocation('college1');gameTime.set(1,7,31);
    const images=new Set();
    for(const world of Object.values(locations))world?.scene.traverse(object=>{
     for(const material of object.material?(Array.isArray(object.material)?object.material:[object.material]):[])
      for(const value of Object.values(material))if(value?.isTexture&&typeof value.image?.decode==='function')images.add(value.image);
    });
    await Promise.all([...images].map(image=>image.decode()));
    window.sampleRendering=()=>{
     applyGameLighting(activeWorld);R.render(activeWorld.scene,C);
     const gl=R.getContext(),size=R.getDrawingBufferSize(new THREE.Vector2()),pixels=new Uint8Array(size.x*size.y*4);
     gl.readPixels(0,0,size.x,size.y,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
     let total=0,visible=0;for(let i=0;i<pixels.length;i+=4){const sum=pixels[i]+pixels[i+1]+pixels[i+2];total+=sum;if(sum>12)visible++;}
     return {brightness:total/(size.x*size.y*3),visible:visible/(size.x*size.y),lost:gl.isContextLost(),error:gl.getError(),memory:{...R.info.memory},programs:R.info.programs.length,lights:lightingStates.get(activeWorld).lights.map(({light})=>({color:light.color.toArray(),intensity:light.intensity}))};
    };
    window.sessionState=()=>({clock:clockElapsedMs,location:currentLocation,position:C.position.toArray(),yaw,pitch,mode:gameMode,outfit:playerAvatar.outfit,students:activeWorld.student108Seats?.map(seat=>seat.id)});
   });
   return page;
  }
  async function lose(page){
   await page.evaluate(()=>{window.previousRenderer=R;window.previousWorld=activeWorld;window.previousAvatar=playerAvatar;window.previousState=sessionState();keys.KeyW=true;R.forceContextLoss();});
   await page.waitForFunction(()=>renderingRecovery.blocked,null,{polling:20});
   assert(await page.locator('#renderingRecovery').isVisible());
   const pause=await page.evaluate(()=>{const before=clockElapsedMs;loop(last+60000);return {clockFrozen:clockElapsedMs===before,inputCleared:!keys.KeyW};});
   assert(pause.clockFrozen&&pause.inputCleared);
  }
  async function checkRecovery(page,replaced){
   await page.waitForFunction(()=>!renderingRecovery.blocked,null,{polling:50,timeout:15000});
   const result=await page.evaluate(()=>({frame:sampleRendering(),before:previousState,after:sessionState(),sameWorld:activeWorld===previousWorld,sameAvatar:playerAvatar===previousAvatar,replaced:R!==previousRenderer,canvases:document.querySelectorAll('body > canvas').length,losses:renderingRecovery.losses,replacements:renderingRecovery.replacements}));
   assert.equal(result.replaced,replaced);assert(result.sameWorld&&result.sameAvatar);assert.equal(result.canvases,1);assert.deepEqual(result.after,result.before);
   assert(!result.frame.lost&&result.frame.error===0&&result.frame.brightness>25&&result.frame.visible>.5,JSON.stringify(result));
   assert(await page.locator('#renderingRecovery').isHidden());
   return result;
  }
  const desktop=await setup({width:1280,height:720});
  const before=await desktop.evaluate(()=>sampleRendering());
  report.nextDay=await desktop.evaluate(()=>{
   clockFrame=null;loop(last+16);
   const render=R.render.bind(R);let frame=0;
   // Advance through 72 minutes of elapsed game-session time, including the
   // midnight boundary. Keep periodic real WebGL draws without waiting an hour.
   R.render=(scene,camera)=>{if(camera!==C||frame++%120===0)return render(scene,camera);};
   try{for(let i=0;i<4321;i++)loop(last+1000);}finally{R.render=render;}
   return {clock:gameTime.get(),frame:sampleRendering()};
  });
  assert.equal(report.nextDay.clock.day,2);assert.equal(report.nextDay.clock.hour,7);assert.equal(report.nextDay.clock.minute,31);
  assert(report.nextDay.frame.brightness>=before.brightness*.9,JSON.stringify({before,after:report.nextDay}));
  assert.deepEqual(report.nextDay.frame.lights,before.lights,'The same morning must keep the same lighting on day two');
  await lose(desktop);
  // A genuine driver reset can restore the original context. Do not replace it
  // or reset the session when the browser provides that recovery first.
  await desktop.evaluate(()=>previousRenderer.forceContextRestore());
  report.native=await checkRecovery(desktop,false);
  // Simulate a context that never restores. The game must rebuild rendering
  // itself; calling restoreContext() only works for simulated losses.
  await lose(desktop);report.fallback=await checkRecovery(desktop,true);
  await desktop.screenshot({path:path.join(out,'college-after-recovery.png')});
  await lose(desktop);report.repeated=await checkRecovery(desktop,true);
  assert.equal(report.repeated.replacements,2);
  assert(report.repeated.frame.memory.textures<=report.fallback.frame.memory.textures+2);
  await desktop.evaluate(()=>{switchLocation('apartment');gameTime.set(2,12,0);C.position.set(-2.95,1.7,1.8755);C.lookAt(-4.0915,1.6,1.8755);C.updateMatrixWorld();yaw=C.rotation.y;pitch=C.rotation.x;});
  const mirrorBefore=await desktop.evaluate(()=>{sampleRendering();return activeWorld.bathroomMirror.userData.reflectionRenders;});
  await lose(desktop);report.mirror=await checkRecovery(desktop,true);
  assert(await desktop.evaluate(count=>activeWorld.bathroomMirror.userData.reflectionRenders>count,mirrorBefore));
  await desktop.screenshot({path:path.join(out,'mirror-after-recovery.png')});
  await desktop.evaluate(()=>{mainMenu.returnToMenu();mainMenu.render(0);mainMenu.render(6000);});
  await lose(desktop);await desktop.waitForFunction(()=>!renderingRecovery.blocked,null,{polling:50,timeout:15000});
  assert.equal(await desktop.evaluate(()=>mainMenu.phase),'menu');
  await desktop.locator('#testerMode').click();await require('./test-runtime.cjs').waitForGame(desktop);assert.equal(await desktop.evaluate(()=>mainMenu.phase),'game');
  report.menu=true;
  await desktop.evaluate(()=>mainMenu.start('story'));
  const story=await desktop.evaluate(()=>mainMenu.story);
  await lose(desktop);report.story=await checkRecovery(desktop,true);
  assert.deepEqual(await desktop.evaluate(()=>mainMenu.story),story);
  await desktop.close();
  report.mobile=[];
  for(const size of [{width:844,height:390},{width:568,height:320}]){
   const page=await setup(size,true);await lose(page);const recovery=await checkRecovery(page,true);
   await page.locator('#gameMenu').tap();assert.equal(await page.evaluate(()=>mainMenu.phase),'pause');
   await page.locator('#resumeGame').tap();assert.equal(await page.evaluate(()=>mainMenu.phase),'game');
   const movement=await page.evaluate(()=>{
    const canvas=R.domElement,start=C.position.clone();
    canvas.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:71,pointerType:'touch',clientX:80,clientY:220}));
    canvas.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerId:71,pointerType:'touch',clientX:80,clientY:160}));
    for(let i=0;i<12;i++)loop(last+50);
    canvas.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:71,pointerType:'touch',clientX:80,clientY:160}));
    return C.position.distanceTo(start);
   });
   assert(movement>.05,'Touch movement must use the replacement canvas');
   await page.screenshot({path:path.join(out,`mobile-${size.width}.png`)});
   report.mobile.push({size,recovery,movement,touchPauseResume:true});await page.close();
  }
  // A temporarily unavailable GPU must keep the session paused and offer a
  // working keyboard retry once graphics creation becomes possible again.
  const retry=await setup({width:568,height:320},true);
  await retry.evaluate(()=>{window.originalRenderer=THREE.WebGLRenderer;THREE.WebGLRenderer=function(){throw Error('Simulated GPU unavailable');};});
  await lose(retry);
  await retry.locator('#renderingRecovery button').waitFor({state:'visible',timeout:15000});
  assert.equal(await retry.evaluate(()=>renderingRecovery.blocked),true);
  await retry.evaluate(()=>{THREE.WebGLRenderer=originalRenderer;});
  await retry.keyboard.press('Enter');report.retry=await checkRecovery(retry,true);
  await retry.close();
  assert.deepEqual(errors,[]);report.errors=errors;
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({nextDay:report.nextDay.clock,nativeRestore:report.native.frame,fallback:report.fallback.frame,repeated:report.repeated.frame,mirror:true,menu:report.menu,mobile:report.mobile.map(item=>({size:item.size,movement:item.movement})),errors},null,2));
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
