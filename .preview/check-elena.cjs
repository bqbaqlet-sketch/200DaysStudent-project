const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),out=path.join(__dirname,'elena-qa');fs.mkdirSync(out,{recursive:true});
(async()=>{const browser=await chromium.launch({...require('./test-runtime.cjs').browserOptions(),headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox']});try{
 const page=await browser.newPage({viewport:{width:1280,height:800},hasTouch:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',r=>r.fulfill({path:require.resolve('three/build/three.min.js'),contentType:'application/javascript'}));
 await page.addInitScript(()=>{requestAnimationFrame=()=>0;Element.prototype.requestFullscreen=()=>Promise.reject()});
 await page.goto(pathToFileURL(path.join(root,fs.readdirSync(root).find(f=>f!=='index.html'&&f.endsWith('.html')))).href,{waitUntil:'load',timeout:60000});
 await page.evaluate(()=>{mainMenu.start('tester');switchLocation('college1',{fresh:true})});
 const report=await page.evaluate(()=>{
  const world=activeWorld,students=[world.valya108,world.masha108,world.sonya108,world.misha108,world.student108,world.alexey108,world.kira108,world.sanya108,world.frontStudent108,world.ksyusha108,world.eva108,world.boris108,world.andrey108,world.alan108,world.denis108,world.vlad108,world.elena110,world.lyubov110,world.polina110,world.nvp110,world.visitor110,world.teacher110];
  const doors={108:world.interactiveClassroomDoors.find(d=>d.number==='108'),110:world.interactiveClassroomDoors.find(d=>d.number==='110')},far={x:999,z:999,feet:0},ms=REAL_MS_PER_GAME_MINUTE;
  function simulate(day,step,block=null){
   gameTime.set(day,7,0);const base=(day-1)*1440*ms,start=base+420*ms,end=base+(block?550:485)*ms;
   const routes=students.map(s=>({id:s.root.name,name:s.name,firstVisible:null,seatedAt:null,waitedFor:[]})),waits=routes.map(()=>new Set());
   const result={stepMs:step,routes,minimum:Infinity,doorClear:true,maxCrossers:0,kiraOrder:true,evaOrder:true,alanOrder:true,borisOrder:true,allSeated:false,blocked:false};let hold=null;
   for(let time=start;time<=end;time+=step){
    clockElapsedMs=time;publishGameClock();let player=far;
    if(block==='hall'&&time<base+470*ms)player={x:.85,z:8.975,feet:0};
    const m=world.misha108;
    if(block==='door'&&!hold&&world.elena110.root.visible&&world.elena110.state.elapsed>=world.elena110.schedule.queueAt-1.7&&world.elena110.state.elapsed<world.elena110.schedule.queueAt){
     const e=world.elena110,pose=e.sequence.sample(e.state.elapsed+.32,e.seated),next=e.root.parent.localToWorld(new THREE.Vector3(pose.x,0,pose.z));hold={until:base+480*ms,player:{x:next.x,z:next.z,feet:0}};
    }
    if(hold&&time<hold.until)player=hold.player;
    world.update(step/1000,player);let crossers={108:0,110:0};
    const points=students.map(s=>s.root.getWorldPosition(new THREE.Vector3()));
    students.forEach((s,i)=>{
     if(s.state.waitingFor){waits[i].add(s.state.waitingFor);if(s.state.waitingFor.startsWith('player'))result.blocked=true;}
     if(!s.root.visible)return;routes[i].firstVisible??=(time-base)/ms;if(s.state.phase==='seated')routes[i].seatedAt??=(time-base)/ms;
     if(s.state.elapsed>=s.schedule.enterAt&&s.state.elapsed<s.schedule.clearAt){const room=s.room==='110'||s===world.nvp110||s===world.visitor110||s===world.teacher110?110:108;crossers[room]++;result.doorClear&&=doors[room].fullyOpen;}
    });
    result.maxCrossers=Math.max(result.maxCrossers,...Object.values(crossers));result.alanOrder&&=!world.alan108.root.visible||world.andrey108.state.phase==='seated';result.borisOrder&&=!world.boris108.root.visible||world.alan108.state.phase==='seated';result.evaOrder&&=!world.eva108.root.visible||world.ksyusha108.state.phase==='seated';result.kiraOrder&&=!world.kira108.root.visible||m.state.phase==='seated';
    for(let i=0;i<students.length;i++){if(students[i].room==='110'&&students[i].root.visible&&world.director110.root.visible)(()=>{const d=points[i].distanceTo(world.director110.root.getWorldPosition(new THREE.Vector3()));if(d<result.minimum){result.minimum=d;result.minimumPair=[students[i].root.name,'director-110',(time-base)/ms];}})();for(let j=i+1;j<students.length;j++)if(students[i].root.visible&&students[j].root.visible)(()=>{const d=points[i].distanceTo(points[j]);if(d<result.minimum){result.minimum=d;result.minimumPair=[students[i].root.name,students[j].root.name,(time-base)/ms];}})();}
   }
   routes.forEach((r,i)=>r.waitedFor=[...waits[i]]);result.elenaState={...world.elena110.state};result.allSeated=students.every(s=>s.state.phase==='seated');if(!result.allSeated)result.endStates=students.filter(s=>s.state.phase!=='seated').map(s=>({id:s.root.name,position:s.root.position.toArray(),state:{...s.state}}));return result;
  }
  const normal=simulate(1,50),slowFrames=simulate(2,250),hallBlocked=simulate(3,50,'hall'),doorBlocked=simulate(4,50,'door');
  // A day reset and direct clock jumps must reconstruct spaced routes too.
  gameTime.set(5,6,55);let seekMinimum=Infinity;
  for(let minute=420;minute<=480;minute++){
   gameTime.set(5,Math.floor(minute/60),minute%60);const points=students.map(s=>s.root.getWorldPosition(new THREE.Vector3()));
   for(let i=0;i<students.length;i++)for(let j=i+1;j<students.length;j++)if(students[i].root.visible&&students[j].root.visible)seekMinimum=Math.min(seekMinimum,points[i].distanceTo(points[j]));
  }
  const previous=students.map(s=>s.root);switchLocation('college');switchLocation('college1');const reentry=students.every((s,i)=>s.root===previous[i]&&s.state.phase==='seated');
  gameTime.set(6,7,0);const nextDayHidden=students.every(s=>!s.root.visible);gameTime.set(6,8,0);const nextDaySeated=students.every(s=>s.state.phase==='seated');gameTime.set(6,7,0);const rewindHidden=students.every(s=>!s.root.visible);gameTime.set(1,8,0);
  return {normal,slowFrames,hallBlocked,doorBlocked,seekMinimum,reentry,nextDayHidden,nextDaySeated,rewindHidden};
 });
 await page.addScriptTag({path:path.join(__dirname,'elena-model-checks.js')});report.model=await page.evaluate(()=>runElenaModelChecks());
 await page.addScriptTag({path:path.join(__dirname,'subject-teacher-checks.js')});
 report.subjectTeachers=await page.evaluate(()=>runSubjectTeacherChecks());
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');
 for(const name of ['normal','slowFrames','hallBlocked','doorBlocked']){
  const s=report[name];assert(s.allSeated,name+' must finish without deadlock');assert(s.minimum>.53,name+' student overlap');assert(s.doorClear&&s.maxCrossers<=1,name+' door conflict');assert(s.kiraOrder,name+' Kira must wait for Misha');assert(s.evaOrder,name+' Eva must wait for Ksyusha');assert.equal(s.routes.length,22);assert(s.alanOrder&&s.borisOrder,name+' Andrey, Alan and Boris must seat in order');
  const eva=s.routes.find(r=>r.id==='eva-108'),ksyusha=s.routes.find(r=>r.id==='ksyusha-108');
  assert(eva.firstVisible>=ksyusha.seatedAt+2.2/3-.02,name+' Eva must respect the release delay after actual seating');
  const alan=s.routes.find(r=>r.id==='alan-108'),andrey=s.routes.find(r=>r.id==='andrey-108'),boris=s.routes.find(r=>r.id==='boris-108');assert(alan.firstVisible>=andrey.seatedAt+2.2/3-.02&&boris.firstVisible>=alan.seatedAt+1.2/3-.02,name+' arrival chain must respect actual seating delays');
  if(!name.endsWith('Blocked'))assert(s.routes.every(r=>r.firstVisible>=420&&r.firstVisible<480&&r.seatedAt<480),name+' everyone must arrive and sit between 07:00 and 08:00');
  else assert(s.blocked,name+' must actually wait for the player');
 }
 for(const teacher of report.subjectTeachers){
  assert.match(teacher.room,/Учительская 110/);
  assert.equal(teacher.bones,17);assert(teacher.finite&&teacher.weightError<1e-6);
  assert.equal(teacher.blocked.length,0,teacher.name+' route blocked by furniture');
  assert(teacher.closed>.95&&teacher.nods>.1,teacher.name+' eyes and head');
  assert(teacher.modes.includes('look-at-colleagues'));
  assert(teacher.modes.includes(teacher.name==='Любовь'?'mark-exercises':'typing'));
  assert(teacher.movedChair&&teacher.movedHand,teacher.name+' gestures');
 }
 const m=report.model;assert.equal(m.bones,15);assert.equal(m.triangles,8522);assert(Math.abs(m.height-1.69)<.0001);assert(m.finite&&m.weightError<1e-6);assert(m.armStretch<2.5&&m.seatedArmStretch<3,'Smooth sleeves and hands');assert(m.stretch<3&&m.seatedStretch<6,'No extreme clothing deformation');assert(m.plantError<.02&&m.handError<.015);assert(m.tableContactMin>.765&&m.tableContactMax<.782);assert.match(m.room,/Учительская 110/);assert.equal(m.metadata.role,'Куратор');assert.equal(m.metadata.subject,'Дизайнерское обучение');assert(m.eyeClosure.closed>.99&&m.eyeClosure.closedPixel[0]>m.eyeClosure.openPixel[0]+35);assert(m.modes.includes('attentive-nod'));assert.equal(m.routeBlocked.length,0,'Route must clear static furniture');
 assert(report.seekMinimum>.53,'Clock jumps must not overlap students');for(const key of ['reentry','nextDayHidden','nextDaySeated','rewindHidden'])assert(report[key],key);
 await page.evaluate(async()=>{
  for(const actor of [activeWorld.valya108,activeWorld.masha108,activeWorld.sonya108,activeWorld.misha108,activeWorld.student108,activeWorld.alexey108,activeWorld.kira108,activeWorld.sanya108,activeWorld.frontStudent108,activeWorld.ksyusha108,activeWorld.eva108,activeWorld.boris108,activeWorld.andrey108,activeWorld.alan108,activeWorld.denis108,activeWorld.vlad108,activeWorld.elena110,activeWorld.lyubov110,activeWorld.polina110])for(const key of ['map','normalMap','roughnessMap']){
   const texture=actor.model.mesh.material[key];
   if(!texture&&mobileGraphics.mobile&&key!=='map')continue;
   await mobileGraphics.prepareImage(texture.image,[texture]);
   if(!texture.image.width||!texture.image.height)throw Error('Missing '+key+' on '+actor.root.name);
  }
  const a=activeWorld.elena110.root.parent;C.position.copy(a.localToWorld(new THREE.Vector3(3.4,1.53,3.63)));C.lookAt(a.localToWorld(new THREE.Vector3(2.85,1.10,2.141)));C.updateMatrixWorld();notice.style.display='none';hud.textContent=activeWorld.roomAt(C.position.x,C.position.z,0);applyGameLighting(activeWorld);R.render(activeWorld.scene,C);
 });await page.screenshot({path:path.join(out,'elena-in-staff-room.png')});
 report.mobile=[];
 for(const size of [[844,390],[568,320]]){
  await page.setViewportSize({width:size[0],height:size[1]});const before=await page.evaluate(()=>{resize();gameTime.set(7,8,0);R.render(activeWorld.scene,C);return clockElapsedMs;});
  await page.locator('#gameMenu').tap();assert.equal(await page.evaluate(()=>mainMenu.phase),'pause');await page.locator('#resumeGame').tap();assert.equal(await page.evaluate(()=>mainMenu.phase),'game');
  const state=await page.evaluate(()=>({clock:clockElapsedMs,allSeated:[activeWorld.valya108,activeWorld.masha108,activeWorld.sonya108,activeWorld.misha108,activeWorld.student108,activeWorld.alexey108,activeWorld.kira108,activeWorld.sanya108,activeWorld.frontStudent108,activeWorld.ksyusha108,activeWorld.eva108,activeWorld.boris108,activeWorld.andrey108,activeWorld.alan108,activeWorld.denis108,activeWorld.vlad108,activeWorld.elena110,activeWorld.lyubov110,activeWorld.polina110].every(s=>s.state.phase==='seated')}));
  assert.equal(state.clock,before);assert(state.allSeated);await page.screenshot({path:path.join(out,'elena-mobile-'+size[0]+'.png')});report.mobile.push({size,touchPauseResume:true,allSeated:true});
 }
 assert.deepEqual(errors,[]);report.errors=errors;fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({arrivals:report.normal.routes,model:report.model,minimum:report.normal.minimum,slowFrameMinimum:report.slowFrames.minimum,hallBlocked:report.hallBlocked.allSeated,doorBlocked:report.doorBlocked.allSeated,seekMinimum:report.seekMinimum,mobile:report.mobile,errors},null,2));
}finally{await browser.close()}})().catch(error=>{console.error(error);process.exitCode=1});
