const fs=require('fs'),path=require('path'),assert=require('assert/strict'),{pathToFileURL}=require('url'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),out=path.join(__dirname,'ksyusha-qa');fs.mkdirSync(out,{recursive:true});
(async()=>{const browser=await chromium.launch({...require('./test-runtime.cjs').browserOptions(),headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox']});try{
 const page=await browser.newPage({viewport:{width:1280,height:800},hasTouch:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',r=>r.fulfill({path:require.resolve('three/build/three.min.js'),contentType:'application/javascript'}));
 await page.addInitScript(()=>{requestAnimationFrame=()=>0;Element.prototype.requestFullscreen=()=>Promise.reject()});
 await page.goto(pathToFileURL(path.join(root,fs.readdirSync(root).find(f=>f!=='index.html'&&f.endsWith('.html')))).href,{waitUntil:'load',timeout:60000});
 await page.evaluate(()=>mainMenu.start('tester'));
 const report=await page.evaluate(()=>{
  switchLocation('college1',{fresh:true});const w=activeWorld,k=w.ksyusha108,m=w.misha108,far={x:999,z:999,feet:0};
  const students=[w.student108,w.alexey108,w.sanya108,m,w.frontStudent108,w.kira108,k,w.sonya108,w.valya108,w.masha108,w.eva108,w.boris108,w.andrey108,w.alan108,w.denis108],door=w.interactiveClassroomDoors.find(d=>d.number==='108');
  const routes=students.map(s=>({id:s.root.name,visibleAt:null,seatedAt:null}));
  gameTime.set(1,7,21);const hiddenBeforeStart=!k.root.visible;gameTime.set(1,7,0);
  let minimum=Infinity,doorClear=true,maxCrossers=0,pathClear=true,kiraOrder=true;
  for(let time=420*REAL_MS_PER_GAME_MINUTE;time<=520*REAL_MS_PER_GAME_MINUTE;time+=50){
   clockElapsedMs=time;w.update(.05,far);let crossers=0;const points=students.map(s=>s.root.getWorldPosition(new THREE.Vector3()));
   students.forEach((s,i)=>{
    if(!s.root.visible)return;routes[i].visibleAt??=time/REAL_MS_PER_GAME_MINUTE;if(s.state.phase==='seated')routes[i].seatedAt??=time/REAL_MS_PER_GAME_MINUTE;
    if(s.state.elapsed>=s.schedule.enterAt&&s.state.elapsed<s.schedule.clearAt){crossers++;doorClear&&=door.fullyOpen;}
   });
   maxCrossers=Math.max(maxCrossers,crossers);kiraOrder&&=!w.kira108.root.visible||m.state.phase==='seated';
   for(let i=0;i<students.length;i++)for(let j=i+1;j<students.length;j++)if(students[i].root.visible&&students[j].root.visible)minimum=Math.min(minimum,points[i].distanceTo(points[j]));
   if(k.root.visible&&k.state.elapsed<k.schedule.enterAt){const p=points[6],r=.26;pathClear&&=!w.colliders.some(b=>p.x>b[0]-r&&p.x<b[2]+r&&p.z>b[1]-r&&p.z<b[3]+r&&(b.length<6||(1.68>b[4]+.02&&0<b[5]-.02)));}
  }
  const seat=w.student108Seats.find(s=>s.id===KSYUSHA.id),mSeat=w.student108Seats.find(s=>s.id==='misha-108');
  const behind={tableX:seat.tableX,tableZ:seat.tableZ,side:seat.side,mishaTableX:mSeat.tableX,mishaTableZ:mSeat.tableZ,mishaSide:mSeat.side,offset:k.root.position.clone().sub(m.root.position).toArray(),name:k.name,chair:k.chair.position.toArray()};
  // Occupying the actual hall spawn must delay her, then let everyone finish.
  gameTime.set(2,7,21);let waited=false;const release=(1440+490)*REAL_MS_PER_GAME_MINUTE;
  for(let time=(1440+441)*REAL_MS_PER_GAME_MINUTE;time<=(1440+550)*REAL_MS_PER_GAME_MINUTE;time+=50){clockElapsedMs=time;w.update(.05,time<release?{x:.85,z:8.975,feet:0}:far);if(time>(1440+442)*REAL_MS_PER_GAME_MINUTE&&time<release)waited||=!k.root.visible&&!!k.state.waitingFor;}
  const queue={waited,allSeated:students.every(s=>s.state.phase==='seated')};
  const previous=k.root;switchLocation('college');switchLocation('college1');const reentry=activeWorld.ksyusha108.root===previous&&k.state.phase==='seated';
  gameTime.set(3,7,21);const nextDayHidden=!k.root.visible;gameTime.set(3,9,0);const lateScene=k.state.phase==='seated';gameTime.set(3,7,21);const rewindHidden=!k.root.visible;
  gameTime.set(3,8,40);let blink=0;const modes=new Set();
  for(let t=0;t<35;t+=.025){clockElapsedMs+=25;w.update(.025,far);blink=Math.max(blink,k.eyes.closed);modes.add(k.animation.mode);}
  const life={blink,modes:[...modes],eyes:k.eyes.eyes.length,glasses:k.model.glasses.children.length};
  const profiles=[w.kira108.model,w.ksyusha108.model,w.irina.model,w.director110.model].map(model=>({id:model.root.name,profile:model.motion?.profileId,style:model.motion?.style}));
  const maleUnchanged=students.slice(0,5).every(s=>!s.model.motion);
  switchLocation('apartment');profiles.push({id:activeWorld.mom.model.root.name,profile:activeWorld.mom.model.motion?.profileId,style:activeWorld.mom.model.motion?.style});
  // Test actual ankle positions against planted contacts while roots translate.
  const specs=[['kira',kiraAsset,()=>buildKiraModel(),'student'],['ksyusha',ksyushaAsset,()=>buildKsyushaModel(),'student'],['mom',apartmentMomAsset,null,'mom'],['irina',irinaAsset,null,'irina'],['larisa',director110Asset,null,'larisa']];
  const motion=specs.map(([id,asset,factory,profile])=>{
   const model=factory?factory():applyFemaleMotion(buildClassroomCharacter(asset,'qa-'+id,asset.joints[0][2][1],id==='mom'?.94:.76),asset,profile);
   const actor=model.root;actor.scale.set(1,1,1);actor.rotation.set(0,0,0);const stage=new THREE.Group();stage.add(actor);
   let plantError=0,minFoot=Infinity,maxFoot=-Infinity,handError=0,hipMin=Infinity,hipMax=-Infinity,finite=true;
   for(let i=0;i<180;i++){
    const t=i*.025,distance=t*1.12;actor.position.z=distance;
    model.pose({height:model.standingHeight,walking:1,gait:distance/model.cycleLength,time:t});actor.updateMatrixWorld(true);
    hipMin=Math.min(hipMin,model.names.hips.position.y);hipMax=Math.max(hipMax,model.names.hips.position.y);
    for(const [j,side]of ['L','R'].entries()){
     const point=model.names['foot'+side].getWorldPosition(new THREE.Vector3()),contact=model.motion.contacts[j];
     minFoot=Math.min(minFoot,point.y);maxFoot=Math.max(maxFoot,point.y);if(i>4&&contact.stance)plantError=Math.max(plantError,point.distanceTo(new THREE.Vector3(...contact.point)));
    }
    finite&&=model.mesh.skeleton.bones.every(b=>b.position.toArray().concat(b.quaternion.toArray()).every(Number.isFinite));
   }
   const target=new THREE.Vector3(.22,1.10,.25);
   for(let i=0;i<24;i++){
    actor.position.z=i*.025;model.pose({height:model.standingHeight,walking:1,gait:i/24,time:i*.05,gripTarget:target,grip:1});actor.updateMatrixWorld(true);
    const wrist=actor.worldToLocal(model.names.handR.getWorldPosition(new THREE.Vector3())),expected=target.clone().add(new THREE.Vector3(0,.014,-.078));handError=Math.max(handError,wrist.distanceTo(expected));
   }
   return {id,style:model.motion.style,profile:model.motion.profileId,plantError,minFoot,maxFoot,handError,hips:[hipMin,hipMax],finite};
  });
  switchLocation('college1');gameTime.set(1,8,40);
  const g=k.model.mesh.geometry,p=g.attributes.position,weights=g.attributes.skinWeight;let weightError=0,finite=true;
  for(let i=0;i<p.count;i++)weightError=Math.max(weightError,Math.abs(weights.getX(i)+weights.getY(i)+weights.getZ(i)+weights.getW(i)-1));
  const point=new THREE.Vector3(),bounds=new THREE.Box3();for(let i=0;i<16;i++){k.model.pose({height:k.model.standingHeight,walking:1,gait:i/16,time:i/16});k.root.updateMatrixWorld(true);for(let v=0;v<p.count;v++){k.model.mesh.boneTransform(v,point.fromBufferAttribute(p,v));finite&&=point.toArray().every(Number.isFinite);bounds.expandByPoint(point);}}
  gameTime.set(1,8,40);return {hiddenBeforeStart,routes,minimum,doorClear,maxCrossers,pathClear,kiraOrder,behind,queue,reentry,nextDayHidden,lateScene,rewindHidden,life,profiles,maleUnchanged,motion,model:{triangles:g.index.count/3,bones:k.model.mesh.skeleton.bones.length,weightError,finite,bounds:[bounds.min.toArray(),bounds.max.toArray()]}};
 });
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
 for(const key of ['hiddenBeforeStart','doorClear','pathClear','kiraOrder','reentry','nextDayHidden','lateScene','rewindHidden','maleUnchanged'])assert.equal(report[key],true,key);
 assert(report.routes.every(r=>r.seatedAt!==null));assert(report.minimum>.53);assert(report.maxCrossers<=1);assert.deepEqual(report.queue,{waited:true,allSeated:true});
 assert.equal(report.behind.name,'Ксюша');assert.equal(report.behind.tableZ,report.behind.mishaTableZ);assert.equal(report.behind.side,report.behind.mishaSide);assert.ok(Math.abs(report.behind.mishaTableX-report.behind.tableX-1.7)<.001);assert.deepEqual(report.behind.offset.map(v=>Math.round(v*100)),[-170,0,0]);
 assert(report.life.blink>.95&&report.life.eyes===2&&report.life.glasses===5&&report.life.modes.includes('attentive-nod'));
 assert(report.profiles.length===5&&report.profiles.every(p=>p.style==='female-soft-step-ik'));
 for(const m of report.motion){assert(m.finite,m.id);assert(m.plantError<.035,m.id+' planted foot');assert(m.handError<.015,m.id+' handle grip');assert(m.minFoot>-.02&&m.maxFoot<.24,m.id+' foot height');assert(m.hips[1]-m.hips[0]<.14,m.id+' smooth pelvis');}
 assert.equal(report.model.triangles,8709);assert.equal(report.model.bones,15);assert(report.model.finite&&report.model.weightError<1e-6);
 await page.evaluate(async()=>{
  gameTime.set(1,8,40);for(const actor of [activeWorld.student108,activeWorld.sanya108,activeWorld.alexey108,activeWorld.misha108,activeWorld.frontStudent108,activeWorld.kira108,activeWorld.ksyusha108])for(const key of ['map','normalMap','roughnessMap'])await actor.model.mesh.material[key].image.decode();
  const a=activeWorld.ksyusha108.root.parent;C.position.copy(a.localToWorld(new THREE.Vector3(8.6,1.85,14.85)));C.lookAt(a.localToWorld(new THREE.Vector3(5.25,1.06,13.20)));C.updateMatrixWorld();hud.textContent=zone(C.position.x,C.position.z);applyGameLighting(activeWorld);R.render(activeWorld.scene,C);
 });await page.screenshot({path:path.join(out,'ksyusha-behind-misha.png')});
 report.mobile=[];
 for(const size of [[844,390],[568,320]]){
  await page.setViewportSize({width:size[0],height:size[1]});await page.evaluate(()=>{resize();R.render(activeWorld.scene,C)});await page.screenshot({path:path.join(out,'classroom-mobile-'+size[0]+'.png')});
  await page.locator('#gameMenu').tap();assert.equal(await page.evaluate(()=>mainMenu.phase),'pause');await page.locator('#resumeGame').tap();assert.equal(await page.evaluate(()=>mainMenu.phase),'game');assert.equal(await page.evaluate(()=>activeWorld.ksyusha108.state.phase),'seated');report.mobile.push({size,touchPauseResume:true});
 }
 assert.deepEqual(errors,[]);report.errors=errors;fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log('Ksyusha and all five female motion profiles passed.');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
