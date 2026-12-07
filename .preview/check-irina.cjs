const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),out=path.join(__dirname,'irina-qa'),voice=require('../assets/voices/dialogue.json').characters.irina.lines.late;fs.mkdirSync(out,{recursive:true});
const game=fs.readdirSync(root).find(name=>name!=='index.html'&&name.endsWith('.html'));
(async()=>{
 const browser=await chromium.launch({...require('./test-runtime.cjs').browserOptions(),headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox']});
 const errors=[],report={};
 try{
  const context=await browser.newContext({viewport:{width:1280,height:800},hasTouch:true}),page=await context.newPage();page.setDefaultTimeout(60000);
  page.on('pageerror',error=>errors.push(error.message));page.on('console',message=>{if(message.type()==='error'&&/WebGLProgram|shader error/i.test(message.text()))errors.push(message.text());});
  await page.route('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',route=>route.fulfill({path:require.resolve('three/build/three.min.js'),contentType:'application/javascript'}));
  await page.addInitScript(()=>{requestAnimationFrame=()=>0;Element.prototype.requestFullscreen=()=>Promise.reject();});
  await page.goto(pathToFileURL(path.join(root,game)).href,{waitUntil:'load',timeout:120000});
  await page.evaluate(()=>{mainMenu.render(0);mainMenu.render(5601);});await page.locator('#testerMode').click();await require('./test-runtime.cjs').waitForGame(page);
  await page.evaluate(()=>{
   playerClothing.equipped='uniform';playerAvatar.setOutfit('uniform');
   window.irinaPlayer=()=>({x:C.position.x,z:C.position.z,feet:feetY});
   window.irinaTick=()=>{activeWorld.update?.(.025,irinaPlayer());};
   window.irinaReset=(day,hour,minute=0)=>{if(currentLocation!=='college')switchLocation('college',{exitingCollege:true});irinaAttendance.reset();gameTime.set(day,hour,minute);};
   window.irinaEnter=()=>{switchLocation('college1',{fresh:true});irinaTick();return {attendance:irinaAttendance.get(),lines:activeWorld.irina.state.lineCount};};
   window.irinaDraw=(camera=[-5.65,1.7,6.6],target=[-4.4,1.04,4.08])=>{C.position.set(...camera);feetY=0;C.lookAt(...target);pitch=C.rotation.x;yaw=C.rotation.y;hud.textContent=zone(C.position.x,C.position.z);applyGameLighting(activeWorld);R.render(activeWorld.scene,C);};
  });
  report.schedule=await page.evaluate(()=>{
   irinaReset(1,6,59);irinaEnter();const actor=activeWorld.irina,hidden=!actor.root.visible;
   gameTime.set(1,7,0);C.position.set(-2,1.7,7);const atSeven=actor.state.phase,pathBlocked=[];
   for(let t=0;t<actor.schedule.duration+.2;t+=.025){clockElapsedMs+=25;actor.update(clockElapsedMs,irinaPlayer());
    if(actor.state.phase==='arriving'){
     const x=-actor.root.position.x,z=actor.root.position.z,r=.17;
     const collision=activeWorld.colliders.find(b=>b[5]>.18&&b[4]<1.5&&x+r>b[0]&&x-r<b[2]&&z+r>b[1]&&z-r<b[3]);
     if(collision)pathBlocked.push({t,x,z,bounds:collision});
    }
   }
   const seated={phase:actor.state.phase,position:actor.root.position.toArray(),height:actor.model.names.hips.position.y};
   const before=actor.model.names.handR.getWorldPosition(new THREE.Vector3()).toArray();clockElapsedMs+=300;actor.update(clockElapsedMs,irinaPlayer());
   const after=actor.model.names.handR.getWorldPosition(new THREE.Vector3()).toArray();
   gameTime.set(2,6,59);const hiddenNextDay=!actor.root.visible;gameTime.set(2,7,10);
   return {hidden,atSeven,seated,hiddenNextDay,repeatedNextDay:actor.state.phase==='working',duration:actor.schedule.duration,triangles:actor.model.mesh.geometry.index.count/3,bones:actor.model.mesh.skeleton.bones.length,pathBlocked,handsMove:before.some((value,i)=>Math.abs(value-after[i])>.0001)};
  });
  assert(report.schedule.hidden&&report.schedule.hiddenNextDay&&report.schedule.repeatedNextDay&&report.schedule.handsMove);
  assert.equal(report.schedule.atSeven,'arriving');assert.equal(report.schedule.seated.phase,'working');assert.deepEqual(report.schedule.pathBlocked,[]);
  assert.equal(report.schedule.triangles,36000);assert.equal(report.schedule.bones,15);
  await page.evaluate(()=>{gameTime.set(1,7,30);irinaDraw();});
  await page.evaluate(async()=>{const materials=new Set();activeWorld.scene.traverse(object=>{for(const material of object.material?Array.isArray(object.material)?object.material:[object.material]:[])materials.add(material);});await Promise.allSettled([...materials].flatMap(material=>['map','normalMap','roughnessMap'].map(key=>material[key]?.image?.decode?.())));irinaDraw();});
  await page.screenshot({path:path.join(out,'irina-at-computer.png')});
  await page.evaluate(()=>irinaDraw([-2.2,1.55,4.9],[-4.51,1.20,4.08]));await page.screenshot({path:path.join(out,'irina-front.png')});
  report.punctual=await page.evaluate(()=>{
   irinaReset(1,8,0);const first=irinaEnter();switchLocation('college',{exitingCollege:true});gameTime.set(1,10,0);const again=irinaEnter();
   gameTime.set(1,11,0);irinaTick();return {first,again,afterClockChange:activeWorld.irina.state.lineCount};
  });
  assert.equal(report.punctual.first.attendance.late,false);assert.equal(report.punctual.again.attendance.firstArrivalMinute,480);assert.equal(report.punctual.again.lines,0);assert.equal(report.punctual.afterClockChange,0);
  report.boundary=await page.evaluate(()=>{irinaReset(1,8,15);return irinaEnter();});assert.equal(report.boundary.attendance.late,false);assert.equal(report.boundary.lines,0);
  report.late=await page.evaluate(()=>{
   irinaReset(1,8,16);window.irinaVoiceInstances=[];const NativeAudio=window.Audio;window.Audio=function(source){const audio=new NativeAudio(source);irinaVoiceInstances.push(audio);return audio;};
   const first=irinaEnter();window.irinaSpoken=irinaVoiceInstances.at(-1);
   return {first,subtitle:notice.textContent,instances:irinaVoiceInstances.length};
  });
  assert.equal(report.late.first.attendance.late,true);assert.equal(report.late.first.attendance.reprimanded,true);assert.equal(report.late.first.lines,1);assert.equal(report.late.instances,1);assert.equal(report.late.subtitle,voice.text);
  report.audio=await page.evaluate(async()=>{
   const audio=irinaSpoken;await new Promise((resolve,reject)=>{if(audio.ended)return resolve();const timeout=setTimeout(()=>reject(Error('Irina voice did not finish')),7000);audio.addEventListener('ended',()=>{clearTimeout(timeout);resolve();},{once:true});audio.addEventListener('error',()=>{clearTimeout(timeout);reject(Error('Irina audio error'));},{once:true});});
   const subtitleStillVisible=noticeUntil>=performance.now()-100;
   const bytes=Uint8Array.from(atob(irinaDialogue.late.audio.split(',')[1]),character=>character.charCodeAt(0)),context=new AudioContext(),buffer=await context.decodeAudioData(bytes.slice().buffer);let peak=0;for(const sample of buffer.getChannelData(0))peak=Math.max(peak,Math.abs(sample));await context.close();
   return {ended:audio.ended,duration:buffer.duration,peak,subtitleStillVisible,sha256:[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(n=>n.toString(16).padStart(2,'0')).join('')};
  });
  assert(report.audio.ended&&report.audio.peak>.1&&report.audio.subtitleStillVisible);assert(Math.abs(report.audio.duration-voice.duration)<.002);
  assert.equal(report.audio.sha256,crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'assets/voices/irina-late.mp3'))).digest('hex'));
  report.once=await page.evaluate(()=>{
   for(let i=0;i<30;i++)irinaTick();const continuous=activeWorld.irina.state.lineCount;
   switchLocation('college',{exitingCollege:true});gameTime.set(1,12,0);const reentry=irinaEnter();
   gameTime.set(1,7,30);gameTime.set(1,9,0);irinaTick();return {continuous,reentry,afterRewind:activeWorld.irina.state.lineCount};
  });assert.equal(report.once.continuous,1);assert.equal(report.once.reentry.lines,1);assert.equal(report.once.afterRewind,1);
  report.nextDay=await page.evaluate(()=>{
   switchLocation('college',{exitingCollege:true});gameTime.set(2,9,0);const next=irinaEnter();
   switchLocation('college',{exitingCollege:true});gameTime.set(2,10,0);const again=irinaEnter();return {next,again};
  });assert.equal(report.nextDay.next.lines,2);assert.equal(report.nextDay.again.lines,2);assert.equal(report.nextDay.next.attendance.day,2);
  report.secondBuilding=await page.evaluate(()=>{irinaReset(1,7,50);switchLocation('college2',{fresh:true});switchLocation('college',{exitingCollege:true});gameTime.set(1,9,0);return irinaEnter();});
  assert.equal(report.secondBuilding.lines,0);assert.equal(report.secondBuilding.attendance.firstArrivalMinute,470);
  report.overnight=await page.evaluate(()=>{
   irinaReset(1,7,50);irinaEnter();gameTime.set(1,23,59);irinaAttendance.observe(clockElapsedMs);clockElapsedMs=24*60*REAL_MS_PER_GAME_MINUTE-25;irinaAttendance.observe(clockElapsedMs);clockElapsedMs+=2500;irinaAttendance.observe(clockElapsedMs);
   switchLocation('college',{exitingCollege:true});gameTime.set(2,10,0);return irinaEnter();
  });assert.equal(report.overnight.attendance.late,false);assert.equal(report.overnight.lines,0);
  report.reset=await page.evaluate(()=>{mainMenu.start('tester');return {record:irinaAttendance.get(),lines:locations.college1.irina.state.lineCount};});assert.deepEqual(report.reset,{record:null,lines:0});
  // Use the real held interaction and native touch input to enter the building
  // on two landscape screen sizes. No debug switch is used for these arrivals.
  report.mobile=[];
  for(const size of [{width:844,height:390},{width:568,height:320}]){
   await page.setViewportSize(size);
   await page.evaluate(()=>{resize();playerClothing.equipped='uniform';playerAvatar.setOutfit('uniform');irinaReset(1,8,16);C.position.set(-6.9,2.05,-7);feetY=.35;yaw=Math.PI/2;pitch=0;C.rotation.set(pitch,yaw,0);updateInteraction(performance.now());});
   assert.equal(await page.evaluate(()=>getInteractionTarget()?.action),'enterCollege1');
   const rect=await page.locator('#interact').boundingBox(),cdp=await context.newCDPSession(page),touch={x:rect.x+rect.width/2,y:rect.y+rect.height/2,radiusX:2,radiusY:2,force:1,id:0};
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[touch]});
   await page.waitForTimeout(950);await page.evaluate(()=>updateInteraction(performance.now()));await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await page.evaluate(()=>{irinaTick();irinaDraw([-2.2,1.55,4.9],[-4.51,1.20,4.08]);});
   const state=await page.evaluate(()=>({location:currentLocation,lines:activeWorld.irina.state.lineCount,attendance:irinaAttendance.get(),subtitle:notice.textContent}));
   assert.equal(state.location,'college1');assert.equal(state.lines,1);assert(state.attendance.reprimanded);report.mobile.push({size,...state});
   await page.screenshot({path:path.join(out,'irina-mobile-'+size.width+'.png')});await cdp.detach();
  }
  assert.deepEqual(errors,[]);report.errors=errors;
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');fs.rmSync(path.join(out,'failure.json'),{force:true});console.log(JSON.stringify(report,null,2));
 }catch(error){fs.writeFileSync(path.join(out,'failure.json'),JSON.stringify({message:error.stack,report,errors},null,2));throw error;}
 finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
