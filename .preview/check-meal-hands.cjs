const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const project=path.resolve(__dirname,'..'),out=path.join(__dirname,'mom-family-qa');
const game=fs.readdirSync(project).find(name=>name!=='index.html'&&name.endsWith('.html'));

(async()=>{
 const browser=await chromium.launch({...require('./test-runtime.cjs').browserOptions(),headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox']});
 try{
  fs.mkdirSync(out,{recursive:true});
  const page=await browser.newPage({viewport:{width:1120,height:760}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',route=>route.fulfill({path:require.resolve('three/build/three.min.js'),contentType:'application/javascript'}));
  await page.addInitScript(()=>{requestAnimationFrame=()=>0;Element.prototype.requestFullscreen=()=>Promise.reject();});
  await page.goto(pathToFileURL(path.join(project,game)).href,{waitUntil:'load',timeout:60000});
  await page.evaluate(()=>mainMenu.start('tester'));
  await page.evaluate(async()=>{
   gameTime.set(1,12,30);switchLocation('apartment',{fresh:true});
   window.stepMeal=seconds=>{
    for(let i=0;i<Math.round(seconds/.025);i++){
     clockElapsedMs+=25;
     activeWorld.update(.025,{x:C.position.x,z:C.position.z,feet:feetY});
     playerAvatar.update(.025);
    }
   };
   const images=new Set();
   activeWorld.scene.traverse(object=>{
    for(const material of object.material?Array.isArray(object.material)?object.material:[object.material]:[])
     for(const key of ['map','normalMap','roughnessMap'])if(material[key]?.image?.decode)images.add(material[key].image);
   });
   await Promise.allSettled([...images].map(image=>image.decode()));
   C.position.set(4.48,1.7,2.15);feetY=0;yaw=Math.PI/2;pitch=-.35;C.rotation.set(pitch,yaw,0);
   stepMeal(5);updateInteraction(performance.now());
  });
  assert.equal(await page.evaluate(()=>getInteractionTarget()?.action),'diningSit');
  await page.keyboard.press('e');
  const report=await page.evaluate(()=>{
   const mom=activeWorld.mom,dining=activeWorld.dining;
   const momFrame=handPalmFrame(1,-.524);
   momFrame.center=momFrame.forward.clone().multiplyScalar(.059).addScaledVector(momFrame.normal,-.021);
   const specs=[[mom.model,mom.props.spoon,momFrame],[playerAvatar.model,dining.spoon,playerGripFrame(1,'spoon')]];
   const rows=specs.map(()=>({visibleFrames:0,lift:0,gripError:0,maxBend:0,maxStep:0,previous:null}));
   const heightRange=specs.map(()=>[Infinity,-Infinity]);
   for(let i=0;i<620;i++){
    stepMeal(.025);
    for(const [j,[model,spoon,frame]] of specs.entries()){
     if(!spoon.visible)continue;
     const row=rows[j],hand=model.names.handR,wrist=hand.getWorldPosition(new THREE.Vector3());
     const elbow=model.names.elbowR.getWorldPosition(new THREE.Vector3());
     spoon.updateWorldMatrix(true,false);
     const grip=hand.localToWorld(frame.center.clone()),handle=spoon.localToWorld(new THREE.Vector3(0,MEAL_SPOON_HOLD,0));
     const tip=spoon.getWorldPosition(new THREE.Vector3()),axis=hand.getWorldQuaternion(new THREE.Quaternion());
     row.visibleFrames++;row.gripError=Math.max(row.gripError,grip.distanceTo(handle));
     row.maxBend=Math.max(row.maxBend,THREE.MathUtils.radToDeg(wrist.sub(elbow).angleTo(frame.forward.clone().applyQuaternion(axis))));
     if(row.previous)row.maxStep=Math.max(row.maxStep,tip.distanceTo(row.previous));
     row.previous=tip;
     const range=heightRange[j];range[0]=Math.min(range[0],tip.y);range[1]=Math.max(range[1],tip.y);row.lift=range[1]-range[0];
    }
   }
   window.mealDraw=(id,seconds)=>{
    gameTime.set(1,12,30);dining.reset();
    C.position.set(4.48,1.7,2.15);feetY=0;yaw=Math.PI/2;pitch=-.35;C.rotation.set(pitch,yaw,0);stepMeal(5);
    dining.act('diningSit');stepMeal(seconds);
    const [model,spoon]=specs[id];
    const camera=new THREE.PerspectiveCamera(36,sw/sh,.02,25);
    camera.layers.enable(1);
    camera.position.copy(model.root.localToWorld(new THREE.Vector3(.62,1.43,.98)));
    const target=spoon.getWorldPosition(new THREE.Vector3()).lerp(model.root.localToWorld(new THREE.Vector3(0,1.17,0)),.60);
    camera.lookAt(target);applyGameLighting(activeWorld);R.render(activeWorld.scene,camera);
   };
   return {actors:rows.map(({previous,...row})=>row),meal:dining.state.meal,finished:dining.state.phase==='seated'&&dining.state.progress===1};
  });
  console.log(JSON.stringify(report));
  for(const id of [0,1]){
   for(const seconds of [1.15,2.45]){
    await page.evaluate(([actor,time])=>mealDraw(actor,time),[id,seconds]);
    await page.screenshot({path:path.join(out,`meal-hand-${id}-${seconds}.png`)});
   }
  }
  assert.equal(report.meal,'lunch');
  assert(report.finished);
  for(const actor of report.actors){
   assert(actor.visibleFrames>400&&actor.lift>.25,'Expected a complete scoop-and-lift cycle');
   assert(actor.gripError<.015,'Spoon handle must remain inside the grip');
   assert(actor.maxStep<.035,'Spoon should follow a continuous path');
   assert(actor.maxBend<45,'Keep the wrist aligned with the forearm');
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
