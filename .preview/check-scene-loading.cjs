const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const {browserOptions}=require('./test-runtime.cjs');

const root=path.resolve(__dirname,'..'), out=path.join(__dirname,'scene-loading-qa');
const file=path.join(root,'index.html');
const source=require.resolve('three/build/three.min.js');
const mobile={viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:3};

(async()=>{
 const browser=await chromium.launch({...browserOptions(),headless:true,
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox']});
 const page=await browser.newPage(mobile),errors=[],warnings=[],report={};
 const input=await page.context().newCDPSession(page);
 try{
  fs.mkdirSync(out,{recursive:true});
  page.on('pageerror',error=>errors.push(error.message));
  page.on('crash',()=>errors.push('Page crashed'));
  page.on('console',message=>{
   if(/Scene loading failed|WebGLProgram.*error|CONTEXT_LOST_WEBGL/i.test(message.text()))warnings.push(message.text());
  });
  await page.route('**/three.min.js',route=>route.fulfill({path:source,contentType:'application/javascript'}));
  await page.addInitScript(()=>{
   const frame=requestAnimationFrame.bind(window);
   window.requestAnimationFrame=callback=>callback.name==='loop'?0:frame(callback);
   Element.prototype.requestFullscreen=()=>Promise.reject();
  });
  await page.goto(pathToFileURL(file).href,{waitUntil:'load',timeout:120000});
  const loading=page.locator('#sceneLoading');
  async function loaded(id){
   await page.waitForFunction(id=>currentLocation===id&&!sceneLoading.active,id,{polling:50,timeout:120000});
   const draw=await page.evaluate(()=>{
    const scene=activeWorld.scene,eyes=new Set(),images=[...mobileGraphics.assets([scene]).images.keys()];
    scene.traverse(object=>{
     if(object.name.endsWith('-corrected-eyes'))object.traverse(eye=>{if(eye.material?.map)eyes.add(eye.material.map.image);});
    });
    return {camera:C.position.toArray(),ratio:R.getPixelRatio(),calls:R.info.render.calls,
     triangles:R.info.render.triangles,graphics:{...R.info.memory},error:R.getContext().getError(),
     lights:scene.children.filter(light=>light.isPointLight&&light.visible).length,
     images:images.filter(image=>image.complete===false).length,
     eyeAtlases:eyes.size,largestEyeAtlas:Math.max(0,...[...eyes].map(image=>image.width)),
     texturePixels:images.reduce((total,image)=>total+(image.width||0)*(image.height||0),0),
     losses:renderingRecovery.losses,mobile:mobileGraphics.mobile};
   });
   assert(draw.mobile&&draw.ratio<=1&&draw.error===0&&draw.calls>0&&draw.images===0);
   return draw;
  }
  async function open(id,callback){
   await page.evaluate(callback);
   assert(await loading.isVisible());
   return await loaded(id);
  }
  async function holdCollegeDoor(id){
   await page.evaluate(id=>{
    const entrance=id==='college1'?COLLEGE_MAIN_ENTRANCE:COLLEGE2_MAIN_ENTRANCE;
    fly=0;feetY=0;C.position.set(entrance.x+.1,1.7,entrance.z+.1);
    playerClothing.equipped='uniform';playerAvatar.setOutfit('uniform');
    updateInteraction(performance.now());
    if(getInteractionTarget()?.action!==`enterCollege${id.at(-1)}`)throw Error('College door unavailable');
   },id);
   const button=await page.locator('#interact').boundingBox();
   assert(button);
   await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:button.x+button.width/2,y:button.y+button.height/2}]});
   await page.evaluate(()=>{
    if(!interaction.holding||interaction.source!=='pointer')throw Error('Touch hold did not start');
    updateInteraction(interaction.started+COLLEGE_HOLD_DURATION+1);
   });
   await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   assert(await loading.isVisible());
  }
  await page.evaluate(()=>{mainMenu.render(100);mainMenu.render(5700);document.getElementById('testerMode').click();});
  assert(await loading.isVisible());
  report.college=await loaded('college');
  await page.evaluate(()=>{
   const decode=HTMLImageElement.prototype.decode;
   HTMLImageElement.prototype.decode=function(){
    if(this.getAttribute('src')!==nvpTeacherAsset.maps.color)return decode.call(this);
    HTMLImageElement.prototype.decode=decode;
    return new Promise(resolve=>{window.unlockTeacherTexture=()=>resolve(decode.call(this));});
   };
  });
  await holdCollegeDoor('college1');
  await page.waitForFunction(()=>typeof window.unlockTeacherTexture==='function',null,{polling:50});
  assert(await loading.isVisible());
  assert.match(await loading.innerText(),/Первый корпус TIMC/);
  await page.evaluate(()=>window.unlockTeacherTexture());
  report.college1=await loaded('college1');
  assert(report.college1.triangles<650000&&report.college1.lights<=3,JSON.stringify(report.college1));
  assert(report.college1.eyeAtlases>15&&report.college1.largestEyeAtlas===192&&report.college1.ratio<report.college.ratio);
  await open('college',()=>{void exitCollegeInterior();});
  await holdCollegeDoor('college2');
  report.college2=await loaded('college2');
  assert(report.college2.triangles<578209&&report.college2.lights<=3,JSON.stringify(report.college2));
  await open('college',()=>{void exitCollegeInterior();});

  // A driver can report an allocation failure without losing the WebGL context.
  await page.evaluate(()=>{
   const render=R.render,gl=R.getContext(),getError=gl.getError.bind(gl);
   R.render=function(...args){
    render.apply(this,args);
    R.render=render;
    gl.getError=()=>{gl.getError=getError;return gl.OUT_OF_MEMORY;};
   };
  });
  await holdCollegeDoor('college2');
  report.college2Retry=await loaded('college2');
  assert(report.college2Retry.ratio<report.college2.ratio&&report.college2Retry.losses===0);
  await open('college',()=>{void exitCollegeInterior();});
  await holdCollegeDoor('college1');
  report.college1Return=await loaded('college1');
  assert.equal(report.college1Return.largestEyeAtlas,report.college1.largestEyeAtlas);
  assert(report.college1Return.texturePixels<report.college1.texturePixels*1.05);
  await open('college',()=>{void exitCollegeInterior();});
  report.home=await open('home',()=>locationButton.click());
  report.entrance4=await open('entrance4',()=>completeInteraction({allowed:true,action:'enter',entry:4}));
  report.apartment=await open('apartment',()=>{void requestLocation('apartment',{fresh:true});});
  const upstairs=await open('entrance4',()=>{void exitApartment();});
  assert.equal(upstairs.camera[1],4.7);

  // Hold one image's decoder to verify the readiness barrier and input guard.
  await page.evaluate(()=>{
   const image=new Image();image.src='data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>';
   const decode=image.decode.bind(image);
   image.decode=()=>new Promise(resolve=>{window.unlockApartmentImage=()=>resolve(decode());});
   (locations.apartment.scene.loadingImages??=[]).push(image);
   void requestLocation('apartment',{fresh:true});
  });
  await page.waitForFunction(()=>typeof window.unlockApartmentImage==='function',null,{polling:50,timeout:30000});
  assert(await loading.isVisible());
  assert.match(await loading.innerText(),/Квартира №33[\s\S]*Форма/);
  await loading.locator('img[src="assets/rendering/loading/apartment.webp"][data-ready]').waitFor({state:'attached'});
  const headingFont=await loading.locator('h2').evaluate(heading=>getComputedStyle(heading).fontFamily);
  assert.match(headingFont,/Georgia/);
  await page.keyboard.down('w');
  const frozen=await page.evaluate(()=>{const before=clockElapsedMs;loop(performance.now()+180);return clockElapsedMs===before&&!keys.KeyW;});
  assert(frozen);await page.keyboard.up('w');
  await page.screenshot({path:path.join(out,'apartment-loading.png')});
  await page.evaluate(()=>window.unlockApartmentImage());
  await loaded('apartment');
  await open('entrance4',()=>{void exitApartment();});
  await open('home',()=>{void exitEntrance();});

  await page.evaluate(()=>{
   gameCash.credit(BUS_ROUTE.fare,'test');
   gameTime.set(1,7,42);
   const bus=busTransit.fleet.get('home');
   const step=seconds=>{for(let i=0;i<Math.ceil(seconds/.05);i++){
    clockElapsedMs+=50;busTransit.update(.05,false,true);if(sceneLoading.active)break;
   }};
   step(1);
   C.position.copy(bus.root.localToWorld(new THREE.Vector3(-2.05,1.7-bus.root.position.y,BUS_DOORS[1])));feetY=0;
   if(getInteractionTarget()?.action!=='busBoard')throw Error('Bus boarding unavailable');
   busTransit.act(getInteractionTarget());step(12);
   window.advanceTestBus=step;
  });
  assert.match(await page.locator('#busFade').innerText(),/Автобус №1.*К колледжу/);
  await page.locator('#busFade img[src="assets/rendering/loading/bus-college.webp"][data-ready]').waitFor({state:'attached'});
  await page.screenshot({path:path.join(out,'bus-loading.png')});
  await page.evaluate(()=>window.advanceTestBus(34));
  assert(await loading.isVisible());
  assert.match(await loading.innerText(),/Автобус №1 · Прибытие/);
  report.bus=await loaded('college');
  assert(await page.evaluate(()=>busTransit.aboard&&busTransit.rider.transferred));
  await page.evaluate(()=>window.advanceTestBus(4));
  assert(await page.evaluate(()=>busTransit.rider?.arrived&&busTransit.fade===0));
  assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);
  console.log(JSON.stringify(report,null,2));
 }catch(error){
  console.error({errors,warnings});
  await page.screenshot({path:path.join(out,'failure.png'),timeout:10000}).catch(()=>{});
  throw error;
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
