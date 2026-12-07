const fs=require('fs'),path=require('path'),assert=require('assert/strict'),{pathToFileURL}=require('url'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),out=path.join(__dirname,'kira-qa');fs.mkdirSync(out,{recursive:true});
(async()=>{const browser=await chromium.launch({...require('./test-runtime.cjs').browserOptions(),headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox']});try{
 const page=await browser.newPage({viewport:{width:1280,height:800},hasTouch:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',r=>r.fulfill({path:require.resolve('three/build/three.min.js'),contentType:'application/javascript'}));
 await page.addInitScript(()=>{requestAnimationFrame=()=>0;Element.prototype.requestFullscreen=()=>Promise.reject()});
 await page.goto(pathToFileURL(path.join(root,fs.readdirSync(root).find(f=>f!=='index.html'&&f.endsWith('.html')))).href,{waitUntil:'load',timeout:60000});
 await page.evaluate(()=>{mainMenu.render(0);mainMenu.render(5601)});await page.locator('#testerMode').click();await require('./test-runtime.cjs').waitForGame(page);
 const report=await page.evaluate(()=>{
  switchLocation('college1',{fresh:true});const w=activeWorld,k=w.kira108,m=w.misha108,far={x:999,z:999,feet:0};
  const students=[w.student108,w.alexey108,w.sanya108,m,w.frontStudent108,k],door=w.interactiveClassroomDoors.find(d=>d.number==='108');
  const routes=students.map(s=>({id:s.root.name,firstVisible:null,seatedAt:null}));
  gameTime.set(1,7,0);let minimum=Infinity,doorClear=true,maxCrossers=0,pathClear=true,ordering=true;const blocked=[];
  for(let time=420*REAL_MS_PER_GAME_MINUTE;time<=510*REAL_MS_PER_GAME_MINUTE;time+=50){
   clockElapsedMs=time;w.update(.05,far);let crossers=0;const points=students.map(s=>s.root.getWorldPosition(new THREE.Vector3()));
   for(let i=0;i<students.length;i++){
    const s=students[i];if(!s.root.visible)continue;
    routes[i].firstVisible??=time/REAL_MS_PER_GAME_MINUTE;
    if(s.state.phase==='seated')routes[i].seatedAt??=time/REAL_MS_PER_GAME_MINUTE;
    if(s.state.elapsed>=s.schedule.enterAt&&s.state.elapsed<s.schedule.clearAt){crossers++;doorClear&&=door.fullyOpen;}
   }
   maxCrossers=Math.max(maxCrossers,crossers);ordering&&=!k.root.visible||m.state.phase==='seated';
   for(let i=0;i<students.length;i++)for(let j=i+1;j<students.length;j++)if(students[i].root.visible&&students[j].root.visible)minimum=Math.min(minimum,points[i].distanceTo(points[j]));
   if(k.root.visible&&k.state.elapsed<k.schedule.enterAt){const p=points[5],r=.26,obstacles=w.colliders.filter(b=>p.x>b[0]-r&&p.x<b[2]+r&&p.z>b[1]-r&&p.z<b[3]+r&&(b.length<6||(1.70>b[4]+.02&&0<b[5]-.02)));if(obstacles.length){pathClear=false;if(blocked.length<5)blocked.push({point:p.toArray(),obstacles});}}
  }
  const seat=w.student108Seats.find(s=>s.id==='kira-108'),mSeat=w.student108Seats.find(s=>s.id==='misha-108');
  const adjacent={tableX:seat.tableX,tableZ:seat.tableZ,side:seat.side,mishaSide:mSeat.side,distance:k.root.position.distanceTo(m.root.position),position:k.root.position.toArray(),chair:k.chair.position.toArray(),name:k.root.userData.characterName};
  // Delay Misha at the actual entrance past the entire normal arrival window.
  gameTime.set(2,7,20);let waited=false,earlyKira=false,delayedMishaAt=null,delayedKiraAt=null;
  const release=(1440+505)*REAL_MS_PER_GAME_MINUTE;
  for(let time=(1440+440)*REAL_MS_PER_GAME_MINUTE;time<=(1440+550)*REAL_MS_PER_GAME_MINUTE;time+=50){
   clockElapsedMs=time;const blocking=time<release;w.update(.05,blocking?{x:.85,z:8.975,feet:0}:far);
   if(blocking&&time>(1440+490)*REAL_MS_PER_GAME_MINUTE){waited||=k.state.waitingFor==='misha-108';earlyKira||=k.root.visible;}
   if(m.state.phase==='seated')delayedMishaAt??=time;
   if(k.root.visible)delayedKiraAt??=time;
  }
  const delayed={waited,earlyKira,mishaAt:delayedMishaAt,kiraAt:delayedKiraAt,allSeated:students.every(s=>s.state.phase==='seated'),release};
  // Block Misha while he is already visible, in front of the classroom door.
  gameTime.set(3,7,20);let hold=null,held=false,visibleBeforeMisha=false,finishedAfterRelease=false;
  for(let time=(2880+440)*REAL_MS_PER_GAME_MINUTE;time<=(2880+555)*REAL_MS_PER_GAME_MINUTE;time+=50){
   clockElapsedMs=time;
   if(!hold&&m.root.visible&&m.state.elapsed>=m.schedule.queueAt-1.7&&m.state.elapsed<m.schedule.queueAt){const p=m.root.getWorldPosition(new THREE.Vector3());const q=m.sequence.sample(m.state.elapsed+.32,m.seated);const next=m.root.parent.localToWorld(new THREE.Vector3(q.x,0,q.z));hold={player:{x:next.x,z:next.z,feet:0},until:time+60000};}
   const blocking=hold&&time<hold.until;w.update(.05,blocking?hold.player:far);
   if(blocking&&m.state.waitingFor){held=true;visibleBeforeMisha||=k.root.visible;}
   if(hold&&time>hold.until&&k.state.phase==='seated')finishedAfterRelease=true;
  }
  const doorDelay={held,visibleBeforeMisha,finishedAfterRelease};
  // Ordinary scene return must preserve a delayed start rather than spawning a second actor.
  const oldStart=k.dependency.releasedAt,oldRoot=k.root;switchLocation('college');switchLocation('college1');
  const reentry=activeWorld.kira108.root===oldRoot&&k.dependency.releasedAt===oldStart&&k.state.phase==='seated';
  gameTime.set(4,7,20);const nextDayHidden=!k.root.visible&&k.dependency.releasedAt===null;
  gameTime.set(4,10,0);const lateScene=k.state.phase==='seated'&&m.state.phase==='seated';
  gameTime.set(4,7,24);const rewindHidden=!k.root.visible&&k.dependency.releasedAt===null;
  gameTime.set(4,8,30);
  const modes=new Set(),pos=k.root.position.clone();let blink=0;
  for(let t=0;t<32;t+=.025){clockElapsedMs+=25;w.update(.025,far);modes.add(k.animation.mode);blink=Math.max(blink,k.eyes.closed);}
  const life={modes:[...modes],blink,eyes:k.eyes.eyes.length,stationary:k.root.position.distanceTo(pos)<.001};
  // Test the T-pose retargeting throughout a walking cycle, including sleeve/hand seams.
  const model=k.model,g=model.mesh.geometry,p=g.attributes.position,weights=g.attributes.skinWeight,indices=g.attributes.skinIndex;
  let weightError=0,finite=true,stretch=0;const edges=[],seen=new Set();
  for(let i=0;i<p.count;i++)weightError=Math.max(weightError,Math.abs(weights.getX(i)+weights.getY(i)+weights.getZ(i)+weights.getW(i)-1));
  for(let i=0;i<g.index.count;i+=3)for(let j=0;j<3;j++){
   const a=g.index.getX(i+j),b=g.index.getX(i+(j+1)%3),x=Math.abs((p.getX(a)+p.getX(b))/2),y=(p.getY(a)+p.getY(b))/2;
   if(x<.25||y<1.2||y>1.45)continue;const key=Math.min(a,b)+':'+Math.max(a,b);if(seen.has(key))continue;seen.add(key);
   const length=new THREE.Vector3().fromBufferAttribute(p,a).distanceTo(new THREE.Vector3().fromBufferAttribute(p,b));if(length>.002)edges.push([a,b,length]);
  }
  const a=new THREE.Vector3(),b=new THREE.Vector3(),bounds=new THREE.Box3();
  for(let i=0;i<=16;i++){
   model.pose({height:model.standingHeight,walking:1,gait:i/16,time:i/16});model.root.updateMatrixWorld(true);
   for(let v=0;v<p.count;v++){model.mesh.boneTransform(v,a.fromBufferAttribute(p,v));finite&&=a.toArray().every(Number.isFinite);bounds.expandByPoint(a);}
   for(const [v,u,len] of edges){model.mesh.boneTransform(v,a.fromBufferAttribute(p,v));model.mesh.boneTransform(u,b.fromBufferAttribute(p,u));stretch=Math.max(stretch,a.distanceTo(b)/len);}
  }
  gameTime.set(4,8,30);
  return {routes,minimum,doorClear,maxCrossers,pathClear,blocked,ordering,adjacent,delayed,doorDelay,reentry,nextDayHidden,lateScene,rewindHidden,life,model:{triangles:g.index.count/3,vertices:p.count,bones:model.mesh.skeleton.bones.length,finite,weightError,stretch,bounds:[bounds.min.toArray(),bounds.max.toArray()]}};
 });
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
 for(const key of ['doorClear','pathClear','ordering','reentry','nextDayHidden','lateScene','rewindHidden'])assert.equal(report[key],true,key);
 assert.equal(report.adjacent.name,'Кира');assert.equal(report.adjacent.tableX,6.65);assert.equal(report.adjacent.tableZ,13.32);assert.equal(report.adjacent.side,-report.adjacent.mishaSide);assert.ok(Math.abs(report.adjacent.distance-.57)<.001);
 assert.ok(report.routes.every(r=>r.seatedAt!==null),'Everyone must reach their chair');assert.ok(report.minimum>.53);assert.ok(report.maxCrossers<=1);
 assert.ok(report.routes.every(r=>r.seatedAt<480),'Kira and the other students must be seated before 08:00 in a free morning');
 assert.equal(report.delayed.waited,true);assert.equal(report.delayed.earlyKira,false);assert.equal(report.delayed.allSeated,true);assert.ok(report.delayed.kiraAt>=report.delayed.mishaAt+1100);
 assert.deepEqual(report.doorDelay,{held:true,visibleBeforeMisha:false,finishedAfterRelease:true});
 assert.ok(report.life.blink>.95&&report.life.eyes===2&&report.life.stationary&&report.life.modes.includes('look-at-misha'));
 assert.equal(report.model.finite,true);assert.equal(report.model.bones,15);assert.ok(report.model.triangles<=40000);assert.ok(report.model.weightError<1e-6);assert.ok(report.model.stretch<2.5,'No sleeve/hand spikes');
 await page.evaluate(async()=>{
  gameTime.set(1,8,30);for(const actor of [activeWorld.student108,activeWorld.sanya108,activeWorld.alexey108,activeWorld.misha108,activeWorld.frontStudent108,activeWorld.kira108])for(const key of ['map','normalMap','roughnessMap'])await actor.model.mesh.material[key].image.decode();
  const a=activeWorld.kira108.root.parent;C.position.copy(a.localToWorld(new THREE.Vector3(8.3,1.62,14.20)));C.lookAt(a.localToWorld(new THREE.Vector3(6.20,1.07,13.32)));C.updateMatrixWorld();hud.textContent=zone(C.position.x,C.position.z);applyGameLighting(activeWorld);R.render(activeWorld.scene,C);
 });await page.screenshot({path:path.join(out,'kira-and-misha.png')});
 report.mobile=[];
 for(const size of [[844,390],[568,320]]){
  await page.setViewportSize({width:size[0],height:size[1]});await page.evaluate(()=>{resize();R.render(activeWorld.scene,C)});
  await page.screenshot({path:path.join(out,'classroom-mobile-'+size[0]+'.png')});
  const touch=await page.evaluate(()=>({buttons:[...document.querySelectorAll('button')].filter(b=>b.getBoundingClientRect().width>0).length,visible:activeWorld.kira108.root.visible,seated:activeWorld.kira108.state.phase==='seated',size:[R.domElement.clientWidth,R.domElement.clientHeight]}));
  assert(touch.visible&&touch.seated&&touch.size[0]===size[0]);
  await page.locator('#gameMenu').tap();assert.equal(await page.evaluate(()=>mainMenu.phase),'pause');
  await page.locator('#resumeGame').tap();assert.equal(await page.evaluate(()=>mainMenu.phase),'game');
  assert.equal(await page.evaluate(()=>activeWorld.kira108.state.phase),'seated');report.mobile.push({size,...touch,touchPauseResume:true});
 }
 assert.deepEqual(errors,[]);report.errors=errors;fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log('Kira: default/delayed arrivals, paired seat, day/seek/reentry, rig and mobile view passed.');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
