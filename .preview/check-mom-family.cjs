const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),out=path.join(__dirname,'mom-family-qa');fs.mkdirSync(out,{recursive:true});
const game=fs.readdirSync(root).find(name=>name!=='index.html'&&name.endsWith('.html'));
(async()=>{
 const browser=await chromium.launch({...require('./test-runtime.cjs').browserOptions(),headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox']});
 const errors=[],report={};let page;
 try{
  const context=await browser.newContext({viewport:{width:1200,height:800},hasTouch:true});page=await context.newPage();page.setDefaultTimeout(60000);
  page.on('pageerror',error=>errors.push(error.message));page.on('console',message=>{if(message.type()==='error'&&/WebGLProgram|shader error/i.test(message.text()))errors.push(message.text());});
  await page.route('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',route=>route.fulfill({path:require.resolve('three/build/three.min.js'),contentType:'application/javascript'}));
  await page.addInitScript(()=>{requestAnimationFrame=()=>0;Element.prototype.requestFullscreen=()=>Promise.reject();});
  await page.goto(pathToFileURL(path.join(root,game)).href,{waitUntil:'load',timeout:60000});await page.evaluate(()=>{mainMenu.render(0);mainMenu.render(5601);});await page.locator('#testerMode').click();await require('./test-runtime.cjs').waitForGame(page);
  await page.evaluate(()=>{
   window.familyPlayer=()=>({x:C.position.x,z:C.position.z,feet:feetY});
   window.familyStep=(seconds,advance=true)=>{for(let elapsed=0;elapsed<seconds-1e-6;){const dt=Math.min(.025,seconds-elapsed);elapsed+=dt;if(advance)clockElapsedMs+=dt*1000;activeWorld.update?.(dt,familyPlayer());playerAvatar.update(dt);}publishGameClock();hud.textContent=zone(C.position.x,C.position.z);updateInteraction(performance.now());};
   window.familyWalk=points=>{for(const [x,z]of points){const from=C.position.clone(),steps=Math.ceil(Math.hypot(x-from.x,z-from.z)/.045);for(let step=1;step<=steps;step++)if(!walkInterior(THREE.MathUtils.lerp(from.x,x,step/steps),THREE.MathUtils.lerp(from.z,z,step/steps)))throw Error('Kitchen passage blocked at '+[C.position.x,C.position.z]+' toward '+[x,z]);}return C.position.toArray();};
   window.familyCase=(day,hour,minute=0,home=true)=>{
    locations.apartment?.dining.reset();if(currentLocation!=='college')switchLocation('college',{exitingCollege:true,fromApartment:true});momFamily.reset();gameTime.set(day,hour,minute);
    if(home)switchLocation('apartment',{fresh:true});momFamily.tick();return momFamily.state;
   };
   window.familyDraw=(eye=[4.9,1.6,2.1],target=[3.35,.95,3.0])=>{C.position.set(...eye);C.lookAt(...target);yaw=C.rotation.y;pitch=C.rotation.x;feetY=0;hud.textContent=zone(C.position.x,C.position.z);applyGameLighting(activeWorld);R.render(activeWorld.scene,C);};
   window.voiceEnd=audio=>new Promise((resolve,reject)=>{if(audio.ended)return resolve(true);const timer=setTimeout(()=>reject(Error('Mother voice did not finish')),7000);audio.addEventListener('ended',()=>{clearTimeout(timer);resolve(noticeUntil>=performance.now()-100);},{once:true});audio.addEventListener('error',()=>{clearTimeout(timer);reject(Error('Mother audio failed'));},{once:true});});
   window.familyAudio=[];const NativeAudio=window.Audio;window.Audio=function(source){const audio=new NativeAudio(source);familyAudio.push(audio);return audio;};
  });
  report.recordings=await page.evaluate(async()=>{
   const context=new AudioContext(),rows=[];for(const [id,line]of Object.entries(apartmentMomDialogue)){
    const bytes=Uint8Array.from(atob(line.audio.split(',')[1]),character=>character.charCodeAt(0)),buffer=await context.decodeAudioData(bytes.slice().buffer);let peak=0;for(const sample of buffer.getChannelData(0))peak=Math.max(peak,Math.abs(sample));
    rows.push({id,text:line.text,duration:buffer.duration,peak,sha256:[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(n=>n.toString(16).padStart(2,'0')).join('')});
   }await context.close();return rows;
  });for(const row of report.recordings){assert(row.peak>.1);assert.equal(row.sha256,crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'assets/voices/mom-'+row.id+'.mp3'))).digest('hex'));}
  report.breakfast=await page.evaluate(async()=>{
   familyCase(1,7,19);gameTime.set(1,7,20);const audio=momFamily.speech,first=momFamily.state;const subtitles=await voiceEnd(audio);
   for(let i=0;i<10;i++)activeWorld.update(.025,familyPlayer());const repeated=momFamily.state.counts.meal;
   switchLocation('college');gameTime.set(1,7,20);switchLocation('apartment');activeWorld.update(.025,familyPlayer());return {first,repeated,returned:momFamily.state.counts.meal,subtitles,ended:audio.ended};
  });assert.equal(report.breakfast.first.counts.meal,1);assert.equal(report.breakfast.repeated,1);assert.equal(report.breakfast.returned,1);assert(report.breakfast.ended&&report.breakfast.subtitles);
  report.awakeAndHome=await page.evaluate(()=>{
   familyCase(1,7,20,false);const outside=momFamily.state.counts.meal;gameTime.set(1,7,21);switchLocation('apartment');const returnedLate=momFamily.state.counts.meal;
   familyCase(1,7,19);mainMenu.pause();gameTime.set(1,7,20);const paused=momFamily.state.counts.meal;mainMenu.resume();activeWorld.update(.025,familyPlayer());return {outside,returnedLate,paused,resumed:momFamily.state.counts.meal};
  });assert.deepEqual(report.awakeAndHome,{outside:0,returnedLate:0,paused:0,resumed:1});
  report.farewell=await page.evaluate(async()=>{
   familyCase(1,6,59);switchLocation('college');const asleep=momFamily.state.counts.farewell;
   gameTime.set(1,7,0);switchLocation('apartment');switchLocation('college');const stillGettingUp=momFamily.state.counts.farewell;
   gameTime.set(1,7,5);switchLocation('apartment');switchLocation('entrance4',{fromApartment:true});const audio=momFamily.speech,first=momFamily.state.counts.farewell,line=momFamily.line,carried=!!audio&&!audio.paused;
   const subtitles=await voiceEnd(audio);switchLocation('apartment');switchLocation('college');const repeated=momFamily.state.counts.farewell;
   gameTime.set(2,7,5);switchLocation('apartment');switchLocation('college');return {asleep,stillGettingUp,first,line,carried,subtitles,ended:audio.ended,repeated,nextDay:momFamily.state.counts.farewell};
  });assert.equal(report.farewell.asleep,0);assert.equal(report.farewell.stillGettingUp,0);assert.equal(report.farewell.first,1);assert.equal(report.farewell.line,'farewell');assert(report.farewell.carried&&report.farewell.ended&&report.farewell.subtitles);assert.equal(report.farewell.repeated,1);assert.equal(report.farewell.nextDay,2);
  report.bathroom=await page.evaluate(()=>{
   familyCase(1,7,8);const world=activeWorld;world.mom.update(clockElapsedMs,null,true);world.bathroomDoor.update(1,null);
   C.position.set(-.6,1.7,2.0);feetY=0;updateInteraction(performance.now());return {occupied:world.bathroomDoor.occupied,target:getInteractionTarget()?.action,progress:world.bathroomDoor.progress};
  });assert(report.bathroom.occupied);assert.equal(report.bathroom.target,'bathroomBusy');
  await page.keyboard.press('e');
  report.bathroom.playback=await page.evaluate(async()=>{const audio=momFamily.speech,count=momFamily.state.counts.bathroom;const subtitles=await voiceEnd(audio);for(let i=0;i<4;i++)completeInteraction(getInteractionTarget());return {count,subtitles,ended:audio.ended,afterSpam:momFamily.state.counts.bathroom,closed:activeWorld.bathroomDoor.progress===0,subtitle:notice.textContent};});
  assert.equal(report.bathroom.playback.count,1);assert.equal(report.bathroom.playback.afterSpam,1);assert(report.bathroom.playback.ended&&report.bathroom.playback.closed&&report.bathroom.playback.subtitles);
  report.snoring=await page.evaluate(async()=>{
   familyCase(1,6,0);C.position.set(3.6,1.7,-5.7);activeWorld.update(.025,familyPlayer());const snore=momFamily.snore;
   await new Promise(resolve=>setTimeout(resolve,300));const before=snore.currentTime;await new Promise(resolve=>setTimeout(resolve,250));
   const near=momFamily.state.volume,playing=!snore.paused&&snore.currentTime>before;C.position.set(3.5,1.7,1.5);for(let i=0;i<40;i++)activeWorld.update(.025,familyPlayer());const far=momFamily.state.volume;
   gameTime.set(1,7,0);activeWorld.update(.025,familyPlayer());const awakePaused=snore.paused;
   gameTime.set(1,6,0);activeWorld.update(.025,familyPlayer());mainMenu.pause();const pausePaused=snore.paused;mainMenu.resume();activeWorld.update(.025,familyPlayer());switchLocation('college');
   return {playing,near,far,awakePaused,pausePaused,leftPaused:snore.paused,loop:snore.loop};
  });assert(report.snoring.playing&&report.snoring.loop&&report.snoring.awakePaused&&report.snoring.pausePaused&&report.snoring.leftPaused);assert(report.snoring.near>report.snoring.far*2);
  report.dinner=await page.evaluate(async()=>{
   familyCase(1,18,44);gameTime.set(1,18,45);const audio=momFamily.speech;await voiceEnd(audio);familyStep(5);
   const world=activeWorld,images=new Set();world.scene.traverse(object=>{for(const material of object.material?Array.isArray(object.material)?object.material:[object.material]:[])for(const key of ['map','normalMap','roughnessMap'])if(material[key]?.image?.decode)images.add(material[key].image);});await Promise.allSettled([...images].map(image=>image.decode()));
   C.position.set(...world.spawn);feetY=0;familyWalk([[.465,1.35],[4.48,1.35],[4.48,2.15]]);yaw=Math.PI/2;pitch=-.35;C.rotation.set(pitch,yaw,0);updateInteraction(performance.now());
   return {calls:momFamily.state.counts.meal,mom:world.mom.state.activity,momPosition:world.mom.model.root.position.toArray(),chairs:Object.fromEntries(Object.entries(world.kitchenChairs).map(([id,chair])=>[id,chair.getWorldPosition(new THREE.Vector3()).toArray()])),freeExit:world.dining.freeExit(),target:getInteractionTarget()?.action,table:world.dining.table};
  });assert.equal(report.dinner.calls,1);assert.equal(report.dinner.mom,'eat');assert.equal(report.dinner.target,'diningSit');assert(report.dinner.freeExit);assert(report.dinner.chairs.mom[0]<report.dinner.table.x1&&report.dinner.chairs.player[2]<report.dinner.table.z1);
  await page.keyboard.press('e');await page.evaluate(()=>{familyStep(3);applyGameLighting(activeWorld);R.render(activeWorld.scene,C);});await page.screenshot({path:path.join(out,'dinner-first-person.png')});
  report.dinner.progress=await page.evaluate(()=>{
   const model=playerAvatar.model,hand=model.names.handR,frame=playerGripFrame(1,'spoon'),actual=hand.getWorldPosition(new THREE.Vector3()).add(frame.center.applyQuaternion(hand.getWorldQuaternion(new THREE.Quaternion()))),target=model.root.localToWorld(activeWorld.dining.avatarPose.grips[1].center.clone());
   return {occupied:activeWorld.dining.occupied,phase:activeWorld.dining.state.phase,progress:activeWorld.dining.state.progress,avatar:playerAvatar.state.sitting,position:C.position.toArray(),jumpBlocked:switchLocation('college')===false,gripError:actual.distanceTo(target),handProfile:playerAvatar.firstPersonMesh.geometry.userData.gripProfile};
  });
  assert(report.dinner.progress.occupied&&report.dinner.progress.avatar>.99&&report.dinner.progress.jumpBlocked);assert(report.dinner.progress.progress>0&&report.dinner.progress.progress<1);assert(report.dinner.progress.gripError<.015);assert.equal(report.dinner.progress.handProfile,'spoon');
  await page.evaluate(()=>{window.familyMealEvents=[];addEventListener('game:meal-complete',event=>familyMealEvents.push(event.detail));familyStep(13);R.render(activeWorld.scene,C);});
  report.dinner.finished=await page.evaluate(()=>({phase:activeWorld.dining.state.phase,progress:activeWorld.dining.state.progress,events:familyMealEvents,empty:!activeWorld.dining.food.visible}));assert.equal(report.dinner.finished.phase,'seated');assert(report.dinner.finished.empty);assert.deepEqual(report.dinner.finished.events,[{day:1,meal:'dinner'}]);
  await page.keyboard.press('e');report.dinner.exit=await page.evaluate(()=>{familyStep(1);const occupied=activeWorld.dining.occupied,blocked=hit(C.position.x,C.position.z,feetY),height=C.position.y,avatar=playerAvatar.state.sitting;familyWalk([[4.48,1.35],[.465,1.35],[.465,2.449]]);return {occupied,hit:blocked,height,avatar,returnedToHall:true};});assert(!report.dinner.exit.occupied&&!report.dinner.exit.hit);assert.equal(report.dinner.exit.height,1.7);
  await page.evaluate(()=>familyDraw());await page.screenshot({path:path.join(out,'kitchen-two-seats.png')});
  report.walk=await page.evaluate(()=>{
   familyCase(1,7,10);C.position.set(0,1.7,-2);const actor=activeWorld.mom,base=clockElapsedMs,rows=[],duration=actor.state.duration;let previousHip=null,maxHipStep=0,minFoot=100,maxFoot=-100;
   for(let t=0;t<duration+.1;t+=.025){clockElapsedMs=base+t*1000;actor.update(clockElapsedMs,null,false);activeWorld.bathroomDoor.update(.025,null);actor.model.root.updateWorldMatrix(true,true);const hip=actor.model.names.hips.getWorldPosition(new THREE.Vector3());if(previousHip)maxHipStep=Math.max(maxHipStep,hip.distanceTo(previousHip));previousHip=hip;
    if(actor.state.walking>.98){for(const side of ['L','R']){const y=actor.model.names['foot'+side].getWorldPosition(new THREE.Vector3()).y;minFoot=Math.min(minFoot,y);maxFoot=Math.max(maxFoot,y);}if(rows.length<8&&t>rows.length*.45)rows.push({t,position:actor.state.position,contacts:actor.locomotion.contacts});}
   }
   return {style:actor.state.walkStyle,maxHipStep,minFoot,maxFoot,rows};
  });assert.equal(report.walk.style,'soft-step-ik');assert(report.walk.rows.length>=5,'The test must exercise actual walking');assert(report.walk.maxHipStep<.08);assert(report.walk.minFoot>.01&&report.walk.maxFoot<.24);
  report.bed=await page.evaluate(()=>{
   familyCase(1,22,30);const actor=activeWorld.mom,base=clockElapsedMs,events={...actor.state.events};let previous=null,maxHipStep=0,finite=true;
   for(let t=0;t<actor.state.duration+.1;t+=.025){clockElapsedMs=base+t*1000;actor.update(clockElapsedMs,null,false);actor.model.root.updateWorldMatrix(true,true);const hip=actor.model.names.hips.getWorldPosition(new THREE.Vector3());if(previous)maxHipStep=Math.max(maxHipStep,hip.distanceTo(previous));previous=hip;finite&&=actor.model.mesh.skeleton.bones.every(bone=>bone.matrixWorld.elements.every(Number.isFinite));}
   return {events,maxHipStep,finite,activity:actor.activity,sleeping:actor.state.sleeping,eyes:actor.eyes.closed,position:actor.state.position};
  });assert(report.bed.events.bedSitAt<report.bed.events.bedReclineAt&&report.bed.events.bedReclineAt<report.bed.events.bedSettledAt);assert(report.bed.finite&&report.bed.maxHipStep<.08&&report.bed.sleeping>.99&&report.bed.eyes>.99);assert.equal(report.bed.activity,'sleep');
  await page.evaluate(()=>familyDraw([2.2,1.8,-5.7],[3.82,.90,-5.8]));await page.screenshot({path:path.join(out,'mother-sleeping.png')});
  report.mobile=[];
  for(const size of [{width:844,height:390},{width:568,height:320}]){
   await page.setViewportSize(size);await page.evaluate(()=>{resize();familyCase(1,18,45);familyStep(5);C.position.set(4.48,1.7,2.15);feetY=0;yaw=Math.PI/2;pitch=-.35;C.rotation.set(pitch,yaw,0);updateInteraction(performance.now());});
   if(size.width===844){
    const point=await page.evaluate(()=>{C.lookAt(3.70,.65,2.26);yaw=C.rotation.y;pitch=C.rotation.x;C.updateMatrixWorld();R.render(activeWorld.scene,C);const point=new THREE.Vector3(3.70,.51,2.26).project(C);return {x:(point.x+1)*sw/2,y:(1-point.y)*sh/2};});
    await page.touchscreen.tap(point.x,point.y);
   }else await page.locator('#interact').tap();
   await page.evaluate(()=>{familyStep(3);R.render(activeWorld.scene,C);});
   const state=await page.evaluate(()=>({occupied:activeWorld.dining.occupied,phase:activeWorld.dining.state.phase,avatar:playerAvatar.state.sitting,progress:activeWorld.dining.state.progress}));assert(state.occupied&&state.avatar>.99&&state.progress>0);await page.screenshot({path:path.join(out,'dinner-mobile-'+size.width+'.png')});
   await page.locator('#interact').tap();const exited=await page.evaluate(()=>{familyStep(1);return !activeWorld.dining.occupied&&!hit(C.position.x,C.position.z,feetY);});assert(exited);
   const bathroomPoint=await page.evaluate(()=>{
    familyCase(1,7,8);const door=activeWorld.bathroomDoor;C.position.set(-.6,1.7,2.0);feetY=0;C.lookAt(door.hinge.x,1.05,door.hinge.z+door.width/2);yaw=C.rotation.y;pitch=C.rotation.x;C.updateMatrixWorld();updateInteraction(performance.now());R.render(activeWorld.scene,C);
    const point=new THREE.Vector3(door.hinge.x,1.05,door.hinge.z+door.width/2).project(C);return {x:(point.x+1)*sw/2,y:(1-point.y)*sh/2};
   });
   await page.touchscreen.tap(bathroomPoint.x,bathroomPoint.y);const bathroom=await page.evaluate(()=>({lines:momFamily.state.counts.bathroom,occupied:activeWorld.bathroomDoor.occupied,closed:activeWorld.bathroomDoor.progress===0}));assert.equal(bathroom.lines,1);assert(bathroom.occupied&&bathroom.closed);report.mobile.push({size,...state,exited,bathroom});
  }
  report.reset=await page.evaluate(()=>{mainMenu.start('tester');return {counts:momFamily.state.counts,dining:locations.apartment.dining.occupied,completed:locations.apartment.dining.state.completed};});assert.deepEqual(report.reset,{counts:{meal:0,farewell:0,bathroom:0},dining:false,completed:[]});
  assert.deepEqual(errors,[]);report.errors=errors;fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');fs.rmSync(path.join(out,'failure.json'),{force:true});
  console.log(JSON.stringify({passed:true,recordings:report.recordings.map(row=>({id:row.id,duration:row.duration})),calls:report.breakfast.first.counts.meal,dinner:report.dinner.finished,walk:report.walk.style,bed:report.bed.activity,mobile:report.mobile.map(row=>row.size),errors},null,2));
 }catch(error){const current=await page?.evaluate(()=>({location:currentLocation,clock:gameTime.get(),family:momFamily.state,mom:locations.apartment?.mom.state,dining:locations.apartment?.dining.state})).catch(()=>null);fs.writeFileSync(path.join(out,'failure.json'),JSON.stringify({message:error.stack,report,current,errors},null,2));throw error;}
 finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
