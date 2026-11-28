const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const project=path.resolve(__dirname,'..'),out=path.join(__dirname,'pe-teacher-qa');
const game=fs.readdirSync(project).find(name=>name!=='index.html'&&name.endsWith('.html'));

(async()=>{
 const browser=await chromium.launch({...require('./test-runtime.cjs').browserOptions(),headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox']});
 try{
  fs.mkdirSync(out,{recursive:true});
  const page=await browser.newPage({viewport:{width:1120,height:750}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/three.min.js',route=>route.fulfill({path:require.resolve('three/build/three.min.js'),contentType:'application/javascript'}));
  await page.addInitScript(()=>{window.requestAnimationFrame=()=>0;Element.prototype.requestFullscreen=()=>Promise.reject();});
  await page.goto(pathToFileURL(path.join(project,game)).href,{waitUntil:'load',timeout:60000});
  await require('./test-runtime.cjs').startTester(page);
  const report=await page.evaluate(async()=>{
   const world=locations.college,teacher=world.peTeacher,{model,state,schedule,post}=teacher,root=teacher.root;
   const minute=REAL_MS_PER_GAME_MINUTE,begin=schedule.opens*minute,end=schedule.closes*minute;
   gameTime.set(1,7,0);const before=!root.visible;
   teacher.update(begin-schedule.arriveDuration*500,null,true);
   const approaching=root.visible&&state.phase==='arriving';
   const blockers=[];
   function sampleRoute(start,duration){
    let travel=0,previous=null,finite=true,minFoot=Infinity,maxFoot=-Infinity;
    for(let t=0;t<=duration;t+=.05){
     teacher.update(start+t*1000,null,true);
     if(!root.visible)continue;
     const {x,y,z}=root.position;
     if(previous)travel+=root.position.distanceTo(previous);
     previous=root.position.clone();
     root.updateWorldMatrix(true,true);
     finite&&=model.mesh.skeleton.bones.every(bone=>bone.matrixWorld.elements.every(Number.isFinite));
     const floor=Math.min(...['LeftFoot','RightFoot'].map(name=>model.names[name].getWorldPosition(new THREE.Vector3()).y-y));
     minFoot=Math.min(minFoot,floor);maxFoot=Math.max(maxFoot,floor);
     const obstacle=world.colliders.find(([a,b,c,d,lo=-Infinity,hi=Infinity])=>x>a-.31&&x<c+.31&&z>b-.31&&z<d+.31&&y+1.65>lo+.02&&y<hi-.02);
     if(obstacle&&blockers.length<12)blockers.push({x,z,obstacle});
    }
    return {travel,finite,minFoot,maxFoot};
   }
   const arrival=sampleRoute(begin-schedule.arriveDuration*1000,schedule.arriveDuration);
   gameTime.set(1,8,0);
   const position=root.position.toArray(),started=state.working&&root.visible&&position[0]===post.x&&position[2]===post.z;
   gameTime.set(1,17,59);const stays=root.visible&&state.working&&root.position.distanceTo(new THREE.Vector3(...position))<1e-6;
   const collision=hit(post.x,post.z,root.position.y)&&!hit(-15.95,21.50,0);
   gameTime.set(1,18,0);const leaving=state.phase==='leaving'&&root.visible;
   const departure=sampleRoute(end,schedule.leaveDuration);
   gameTime.set(1,18,30);const after=!root.visible&&!state.working;
   gameTime.set(2,8,0);const repeats=root.visible&&state.working&&root.position.x===post.x;
   gameTime.set(1,12,0);switchLocation('home',{fresh:true});switchLocation('college',{fresh:true});
   const returns=root.visible&&state.working&&root.position.x===post.x;
   await Promise.all(['map','normalMap','roughnessMap'].map(key=>model.mesh.material[key].image.decode()));
   C.position.set(-22.12,1.55,20.13);C.lookAt(-18.57,1.06,22.42);
   applyGameLighting(world);hud.textContent='Колледж · Спортивный двор';R.render(world.scene,C);
   return {before,approaching,started,stays,collision,leaving,after,repeats,returns,position,arrival,departure,
    bones:model.mesh.skeleton.bones.length,blockers};
  });
  console.log(JSON.stringify(report));
  await page.screenshot({path:path.join(out,'coach-at-field.png')});
  for(const key of ['before','approaching','started','stays','collision','leaving','after','repeats','returns'])assert.equal(report[key],true,key);
  for(const motion of [report.arrival,report.departure])assert(motion.finite&&motion.travel>20&&motion.minFoot>.015&&motion.maxFoot<.30);
  assert(Math.abs(report.arrival.travel-report.departure.travel)<.25);
  assert.equal(report.bones,52);
  assert.deepEqual(report.blockers,[]);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
