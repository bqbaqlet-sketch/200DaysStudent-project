const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),out=path.join(__dirname,'college2-terrace-qa');
const game=fs.readdirSync(root).find(name=>name!=='index.html'&&name.endsWith('.html'));

(async()=>{
 const browser=await chromium.launch({...require('./test-runtime.cjs').browserOptions(),headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:1060,height:780}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',route=>route.fulfill({path:require.resolve('three/build/three.min.js'),contentType:'application/javascript'}));
  await page.addInitScript(()=>{requestAnimationFrame=()=>0;Element.prototype.requestFullscreen=()=>Promise.reject();});
  await page.goto(pathToFileURL(path.join(root,game)).href,{waitUntil:'load',timeout:60000});
  await require('./test-runtime.cjs').startTester(page);
  const checks=await page.evaluate(()=>{
   const world=activeWorld,group=world.scene.getObjectByName('college2-courtyard');
   const t=group.userData.terrace,x=16,z=1,y=t.height;
   const samples=[[x,z],[9,-7],[22,-7],[9,9],[22,9]];
   group.updateWorldMatrix(true,true);
   const openToSky=samples.map(([x,z])=>new THREE.Raycaster(new THREE.Vector3(x,22,z),new THREE.Vector3(0,-1,0)).intersectObject(group,true)[0]?.object.name);
   setFly(true);
   C.position.set(x,17,z);setFly(false);
   const landed=feetY;
   const crossing=walkInterior(17,1)&&walkInterior(17,2)&&feetY===y;
   const protectedEdges=[[t.x1,1],[t.x2,1],[16,t.z1],[16,t.z2]].map(([x,z])=>!walkInterior(x,z));
   C.position.set(11.55,17,9.4);setFly(false);
   const rooftopTarget=getInteractionTarget()?.action;
   function approach(x,start,end){
    C.position.set(x,2,start);setFly(false);
    const steps=Math.ceil((start-end)/.035);
    for(let i=1;i<=steps;i++)if(!walkInterior(x,THREE.MathUtils.lerp(start,end,i/steps)))throw Error('Blocked approach at '+[x,C.position.z]);
    C.position.y=feetY+1.7;
    return feetY;
   }
   const ramp=approach(5.4,15.6,10.8),stairs=approach(11.55,12.8,10.85);
   yaw=0;updateInteraction(performance.now());
   const entrance=getInteractionTarget()?.action,entryFloor=feetY;
   const sameColumnHasDifferentFloors=world.walkGroundAt(11.55,9.4,null)<1&&world.walkGroundAt(11.55,9.4,null,15)===y;
   setFly(true);
   C.position.set(-9,25,28);C.lookAt(14,6,-3);updateInteraction(performance.now());
   hud.textContent=zone(C.position.x,C.position.z);applyGameLighting(world);R.render(world.scene,C);
   return {openToSky,landed,y,crossing,protectedEdges,rooftopTarget,entrance,ramp,stairs,entryFloor,sameColumnHasDifferentFloors};
  });
  fs.mkdirSync(out,{recursive:true});
  await page.screenshot({path:path.join(out,'terrace.png')});
  assert(checks.openToSky.every(name=>name==='college2-terrace-floor'));
  assert.equal(checks.landed,checks.y);
  assert(checks.crossing&&checks.protectedEdges.every(Boolean)&&checks.sameColumnHasDifferentFloors);
  assert.equal(checks.rooftopTarget,undefined);
  assert.equal(checks.entrance,'enterCollege2');
  for(const height of [checks.ramp,checks.stairs,checks.entryFloor])assert(Math.abs(height-.54)<.01);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify(checks));
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
