const storyCheckpoint=require('./story-checkpoint.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),out=path.join(__dirname,'irina-dress-code-qa');fs.mkdirSync(out,{recursive:true});
const lines=require('../assets/voices/dialogue.json').characters.irina.lines;
const game=fs.readdirSync(root).find(name=>name!=='index.html'&&name.endsWith('.html'));
(async()=>{
 const browser=await chromium.launch({...require('./test-runtime.cjs').browserOptions(),headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox']});
 let page;const errors=[],report={};
 try{
  page=await browser.newPage({viewport:{width:1240,height:588},hasTouch:true});page.setDefaultTimeout(30000);
  page.on('pageerror',error=>errors.push(error.message));page.on('console',message=>{if(message.type()==='error'&&/WebGLProgram|shader error/i.test(message.text()))errors.push(message.text());});
  await page.route('**/three.min.js',route=>route.fulfill({path:require.resolve('three/build/three.min.js'),contentType:'application/javascript'}));
  await page.addInitScript(()=>{requestAnimationFrame=()=>0;Element.prototype.requestFullscreen=()=>Promise.reject();});
  await page.goto(pathToFileURL(path.join(root,game)).href,{waitUntil:'load',timeout:120000});
  await page.evaluate(()=>{mainMenu.render(0);mainMenu.render(5601);});await page.locator('#testerMode').click();
  const waitForLocation=id=>page.waitForFunction(id=>currentLocation===id&&!sceneLoading.active,id,{polling:50,timeout:120000});
  await waitForLocation('college');
  await page.evaluate(()=>{
   window.dressOriginalRender=R.render;R.render=()=>{};
   window.dressDraw=()=>dressOriginalRender.call(R,activeWorld.scene,C);
   window.nativeIrinaAudio=window.Audio;window.irinaDressAudio=[];
   window.Audio=function(src){const audio=new nativeIrinaAudio(src);irinaDressAudio.push(audio);return audio;};
   window.dressOutfit=id=>{playerClothing.equipped=id;playerAvatar.setOutfit(id);};
   window.dressReset=(hour=8,minute=0)=>{if(currentLocation!=='college')switchLocation('college',{exitingCollege:true});irinaAttendance.reset();gameTime.set(1,hour,minute);};
   window.dressEnter=()=>{const result=switchLocation('college1',{fresh:true});loop(last+25);return result;};
   window.dressFinish=()=>{for(let i=0;i<40&&collegeAdmission.pending;i++)loop(last+250);};
   window.dressWaitAudio=audio=>new Promise((resolve,reject)=>{if(audio.ended)return resolve();const timeout=setTimeout(()=>reject(Error('Irina audio did not finish')),8000);audio.addEventListener('ended',()=>{clearTimeout(timeout);resolve();},{once:true});audio.addEventListener('error',()=>{clearTimeout(timeout);reject(Error('Audio error'));},{once:true});});
  });
  report.recordings=await page.evaluate(async()=>{
   const ctx=new AudioContext(),rows=[];
   for(const [id,line]of Object.entries(irinaDialogue)){const bytes=Uint8Array.from(atob(line.audio.split(',')[1]),c=>c.charCodeAt(0)),decoded=await ctx.decodeAudioData(bytes.slice().buffer);let peak=0;for(const sample of decoded.getChannelData(0))peak=Math.max(peak,Math.abs(sample));rows.push({id,text:line.text,ms:line.ms,duration:decoded.duration,peak,hash:[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(v=>v.toString(16).padStart(2,'0')).join('')});}
   await ctx.close();return rows;
  });
  for(const row of report.recordings){const expected=lines[row.id];assert.equal(row.hash,expected.sha256);assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'assets/voices',expected.file))).digest('hex'),row.hash);assert.equal(row.text,expected.text);assert.equal(row.ms,Math.ceil(expected.duration*1000));assert(Math.abs(row.duration-expected.duration)<.002&&row.peak>.1);}
  // Native held E goes through the real entrance, not the debug switch.
  await page.evaluate(()=>{dressReset(8,16);dressOutfit('casual');C.position.set(-6.9,2.05,-7);feetY=.35;yaw=Math.PI/2;pitch=0;C.rotation.set(pitch,yaw,0);updateInteraction(performance.now());});
  assert.equal(await page.evaluate(()=>getInteractionTarget()?.action),'enterCollege1');
  await page.keyboard.down('e');await page.waitForTimeout(950);await page.evaluate(()=>updateInteraction(performance.now()));await page.keyboard.up('e');await waitForLocation('college1');await page.evaluate(()=>loop(last+25));
  report.rejected=await page.evaluate(()=>({location:currentLocation,pending:collegeAdmission.pending,record:irinaAttendance.get(),subtitle:notice.textContent,line:activeWorld.irina.state.lastLine,lines:activeWorld.irina.state.lineCount}));
  assert.equal(report.rejected.location,'college1');assert(report.rejected.pending&&report.rejected.record.dismissed);assert.equal(report.rejected.line,'uniform');assert.equal(report.rejected.lines,1);assert.equal(report.rejected.subtitle,lines.uniform.text);
  const frozen=await page.evaluate(()=>({position:C.position.toArray(),clock:clockElapsedMs}));await page.keyboard.down('w');await page.evaluate(()=>loop(last+50));await page.keyboard.up('w');assert.deepEqual(await page.evaluate(()=>({position:C.position.toArray(),clock:clockElapsedMs})),frozen);assert.equal(await page.evaluate(()=>getInteractionTarget()),null);
  await page.evaluate(()=>{C.lookAt(-4.51,1.2,4.08);yaw=C.rotation.y;pitch=C.rotation.x;applyGameLighting(activeWorld);dressDraw();});await page.screenshot({path:path.join(out,'uniform-warning.png')});
  // A pause holds the sanction dialogue and resumes the same recording.
  await page.evaluate(()=>{window.rejectionAudio=irinaDressAudio.at(-1);mainMenu.pause();});assert.equal(await page.evaluate(()=>rejectionAudio.paused),true);
  await page.evaluate(()=>{for(let i=0;i<20;i++)loop(last+250);});assert.equal(await page.evaluate(()=>collegeAdmission.pending),true);
  await page.evaluate(()=>{mainMenu.resume();loop(last+25);});await page.evaluate(()=>dressWaitAudio(rejectionAudio));assert.equal(await page.evaluate(()=>rejectionAudio.ended),true);
  await page.evaluate(()=>dressFinish());await waitForLocation('college');assert.equal(await page.evaluate(()=>collegeAdmission.pending),false);assert.equal(await page.evaluate(()=>irinaAttendance.blocked()),true);
  await page.evaluate(()=>dressDraw());await page.screenshot({path:path.join(out,'dismissed-outside.png')});console.log('Native entry, uniform voice, pause and ejection passed.');
  report.gates=await page.evaluate(()=>{
   dressOutfit('uniform');const first=switchLocation('college1',{fresh:true}),second=switchLocation('college2',{fresh:true});
   C.position.set(-6.9,2.05,-7);feetY=.35;updateInteraction(performance.now());const target=getInteractionTarget();
   gameTime.set(1,7,0);const rewind=irinaAttendance.blocked();gameTime.set(1,23,59);const late=irinaAttendance.blocked();
   gameTime.set(2,0,0);const midnight=irinaAttendance.blocked(),tomorrow=switchLocation('college1',{fresh:true});loop(last+25);
   return {first,second,target:{action:target.action,allowed:target.allowed,restriction:target.restriction},rewind,late,midnight,tomorrow,location:currentLocation,newBan:irinaAttendance.blocked(),oldDay:irinaAttendance.get(1)};
  });assert.equal(report.gates.first,false);assert.equal(report.gates.second,false);assert.equal(report.gates.target.allowed,false);assert(report.gates.target.restriction.includes('завтра'));assert(report.gates.rewind&&report.gates.late);assert.equal(report.gates.midnight,false);assert(report.gates.tomorrow&&!report.gates.newBan);assert.equal(report.gates.location,'college1');assert(report.gates.oldDay.dismissed);
  // Every available nonuniform outfit is rejected, including a return visit
  // after an earlier, correctly dressed arrival. Silent autoplay cannot trap a player.
  report.outfits=[];
  for(const outfit of ['casual','cityRhythm','weekend','winter2021']){
   await page.evaluate(outfit=>{
    dressReset(7,45);dressOutfit('uniform');dressEnter();switchLocation('college',{exitingCollege:true});dressOutfit(outfit);
    window.Audio=function(src){const audio=new nativeIrinaAudio(src);audio.play=()=>Promise.reject(new DOMException('Blocked','NotAllowedError'));return audio;};dressEnter();
   },outfit);await page.waitForTimeout(20);
   const state=await page.evaluate(()=>({pending:collegeAdmission.pending,record:irinaAttendance.get(),line:activeWorld.irina.state.lastLine,retry:!!document.getElementById('irina-voice-retry')}));assert(state.pending&&state.record.dismissed&&state.retry);assert.equal(state.line,'uniform');await page.evaluate(()=>dressFinish());await waitForLocation('college');assert.equal(await page.locator('#irina-voice-retry').count(),0);report.outfits.push({outfit,...state});
  }
  await page.evaluate(()=>{window.Audio=function(src){const audio=new nativeIrinaAudio(src);irinaDressAudio.push(audio);return audio;};dressReset(9,0);dressOutfit('uniform');dressEnter();});
  assert.equal(await page.evaluate(()=>collegeAdmission.pending),false);assert.equal(await page.evaluate(()=>irinaAttendance.blocked()),false);assert.equal(await page.evaluate(()=>activeWorld.irina.state.lastLine),'late');assert.equal(await page.evaluate(()=>notice.textContent),lines.late.text);await page.evaluate(()=>dressWaitAudio(irinaDressAudio.at(-1)));
  // The second building remains usable in uniform when there is no sanction.
  assert.equal(await page.evaluate(()=>{switchLocation('college',{exitingCollege:true});return switchLocation('college2',{fresh:true});}),true);
  // Story cannot report successful attendance while the player is expelled.
  await page.evaluate(storyCheckpoint,{step:'college'});await page.evaluate(()=>{gameTime.set(1,8,0);dressOutfit('casual');dressEnter();mainMenu.updateStory();});
  assert.equal(await page.evaluate(()=>mainMenu.story.completed),false);assert((await page.locator('#storyObjective').innerText()).includes('завтра'));
  await page.evaluate(()=>dressFinish());await waitForLocation('college');await page.evaluate(()=>mainMenu.start('tester'));assert.equal(await page.evaluate(()=>irinaAttendance.blocked()),false);assert.equal(await page.evaluate(()=>collegeAdmission.pending),false);assert.equal(await page.evaluate(()=>document.documentElement.classList.contains('collegeDismissal')),false);
  report.mobile=[];
  for(const size of [{width:844,height:390},{width:568,height:320}]){
   await page.setViewportSize(size);await page.evaluate(()=>{resize();dressReset(8,0);dressOutfit('casual');C.position.set(-6.9,2.05,-7);feetY=.35;yaw=Math.PI/2;pitch=0;C.rotation.set(pitch,yaw,0);updateInteraction(performance.now());});
   const rect=await page.locator('#interact').boundingBox(),cdp=await page.context().newCDPSession(page),touch={x:rect.x+rect.width/2,y:rect.y+rect.height/2,id:0};
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[touch]});await page.waitForTimeout(950);await page.evaluate(()=>updateInteraction(performance.now()));await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await waitForLocation('college1');await page.evaluate(()=>loop(last+25));assert.equal(await page.evaluate(()=>collegeAdmission.pending),true);
   await page.evaluate(()=>dressWaitAudio(irinaDressAudio.at(-1)));await page.evaluate(()=>dressFinish());await waitForLocation('college');
   await page.evaluate(()=>{C.position.set(-6.9,2.05,-7);feetY=.35;updateInteraction(performance.now());});await page.locator('#interact').tap();assert.equal(await page.evaluate(()=>currentLocation),'college');assert.equal(await page.evaluate(()=>getInteractionTarget().allowed),false);await page.screenshot({path:path.join(out,'blocked-mobile-'+size.width+'.png')});await cdp.detach();report.mobile.push({...size,touchEjected:true,reentryBlocked:true});
  }
  assert.deepEqual(errors,[]);report.errors=errors;fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
 }catch(error){if(page&&!page.isClosed()){await page.screenshot({path:path.join(out,'failure.png')}).catch(()=>{});console.error(await page.evaluate(()=>({location:currentLocation,phase:mainMenu.phase,pending:collegeAdmission.pending,record:irinaAttendance.get(),notice:notice.textContent})).catch(()=>null));}console.error('ERRORS',errors);throw error;}
 finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
