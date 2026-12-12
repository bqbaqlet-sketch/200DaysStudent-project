const storyCheckpoint=require('./story-checkpoint.cjs');
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),out=path.join(__dirname,'weather-qa');fs.mkdirSync(out,{recursive:true});const game=fs.readdirSync(root).find(n=>n!=='index.html'&&n.endsWith('.html'));
(async()=>{
 const browser=await chromium.launch({...require('./test-runtime.cjs').browserOptions(),headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox']});
 let page;const errors=[],report={};
 try{
  page=await browser.newPage({viewport:{width:1240,height:680},hasTouch:true});page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/WebGLProgram|shader error/.test(m.text()))errors.push(m.text());});
  await page.route('**/three.min.js',r=>r.fulfill({path:require.resolve('three/build/three.min.js'),contentType:'application/javascript'}));await page.addInitScript(()=>{requestAnimationFrame=()=>0;Element.prototype.requestFullscreen=()=>Promise.reject();});
  await page.goto(pathToFileURL(path.join(root,game)).href,{waitUntil:'load',timeout:120000});assert.deepEqual(errors,[],'Startup errors');console.log('Weather initialized');
  await page.evaluate(()=>{mainMenu.render(0);mainMenu.render(5601);});await page.locator('#testerMode').click();await require('./test-runtime.cjs').waitForGame(page);
  await page.evaluate(()=>{
   window.weatherRender=R.render;R.render=()=>{};
   window.drawSeason=()=>{applyGameLighting(activeWorld);gameWeather.preFrame(.025);weatherRender.call(R,activeWorld.scene,C);};
   window.previewWeather=(month,date,hour=12)=>{gameWeather.preview(month,date,hour);C.position.set(8,1.7,35);feetY=0;yaw=.35;pitch=.04;C.rotation.set(pitch,yaw,0);drawSeason();};
  });
  report.seasons=[];
  for(const [name,month,date]of [['autumn',9,18],['snowfall',11,2],['winter',11,15],['spring',3,22],['summer',6,10]]){
   await page.evaluate(([month,date])=>previewWeather(month,date),[month,date]);await page.screenshot({path:path.join(out,name+'-college.png')});const state=await page.evaluate(()=>gameWeather.debug);report.seasons.push({name,...state});assert.equal(state.worlds.length,1);assert(state.worlds[0].drawCalls<35);if(name==='snowfall')assert(state.worlds[0].snow);if(name==='winter')assert(state.worlds[0].snowmen>0&&state.worlds[0].holidayTrees>0&&state.worlds[0].ice>0);
  }
  console.log('Season renders passed');assert.deepEqual(errors,[]);
  {
   const {createCanvas,loadImage}=require('@napi-rs/canvas'),canvas=createCanvas(1240,680),ctx=canvas.getContext('2d'),white={};
   for(const name of ['winter','summer']){ctx.drawImage(await loadImage(path.join(out,name+'-college.png')),0,0);const pixels=ctx.getImageData(200,440,800,210).data;let count=0;for(let i=0;i<pixels.length;i+=4)if(Math.min(pixels[i],pixels[i+1],pixels[i+2])>210)count++;white[name]=count/(pixels.length/4);}
   assert(white.winter>.5&&white.winter>white.summer+.3,'Asphalt must visibly accumulate snow by December 3');report.snowPixels=white;
  }
  await page.evaluate(()=>{switchLocation('home',{fresh:true});gameWeather.preFrame(.02);gameWeather.preview(11,15);C.position.set(25,1.7,16);feetY=0;C.lookAt(20,2,4);yaw=C.rotation.y;pitch=C.rotation.x;drawSeason();});await page.screenshot({path:path.join(out,'winter-home.png')});assert.equal((await page.evaluate(()=>gameWeather.debug.worlds)).length,2);
  await page.evaluate(()=>{
   gameWeather.preview(11,20);gameWeather.preFrame(.02);const root=activeWorld.scene.getObjectByName('seasonal-world'),snowmen=root.children.find(object=>object.material?.color?.getHex()===0xeaf4fa);
   if(!snowmen?.count)throw Error('Missing snowman geometry');const matrix=new THREE.Matrix4(),point=new THREE.Vector3();snowmen.getMatrixAt(0,matrix);point.setFromMatrixPosition(matrix);C.position.set(point.x+2,point.y+1.2,point.z+3);C.lookAt(point.x,point.y+.7,point.z);yaw=C.rotation.y;pitch=C.rotation.x;drawSeason();
  });await page.screenshot({path:path.join(out,'snowman-and-decorations.png')});
  report.surfaces=await page.evaluate(()=>{
   gameWeather.preview(11,15);const patch=gameWeather.debug.patches.ice[0];if(!patch)throw Error('No ice patches');C.position.set(patch.x,patch.y+1.7,patch.z);feetY=patch.y;
   const kind=getPlayerStepSurface(activeWorld,patch.x,patch.z,patch.y);let fell=false;
   for(let i=0;i<100&&!fell;i++){gameWeather.preFrame(.05);gameWeather.move(.05,.22,0,true);fell=gameWeather.falling;}
   const result={kind,fell};gameWeather.preFrame(.2);gameWeather.restoreView();gameWeather.present();result.drop=C.position.y-(patch.y+1.7);gameWeather.cancelMotion();return result;
  });assert.equal(report.surfaces.kind,'ice');assert(report.surfaces.fell);assert(report.surfaces.drop<-.4);
  report.rain=await page.evaluate(()=>{
   let event;for(let day=1;day<=90;day++){event=seasonalRain(day);if(event)break;}
   const minute=event.start+15;gameTime.set(Math.floor(minute/1440)+1,Math.floor(minute%1440/60),minute%60);gameWeather.preFrame(.03);
   const patch=gameWeather.debug.patches.water[0];C.position.set(patch.x,patch.y+1.7,patch.z);feetY=patch.y;
   return {type:gameWeather.state.type,kind:getPlayerStepSurface(activeWorld,patch.x,patch.z,patch.y),forecast:document.getElementById('weatherBadge').textContent};
  });assert.equal(report.rain.type,'rain');assert.equal(report.rain.kind,'water');
  report.winterRain=await page.evaluate(()=>{
   let event;for(let day=94;day<175;day++){event=seasonalRain(day);if(event)break;}const minute=event.start+15;gameTime.set(Math.floor(minute/1440)+1,Math.floor(minute%1440/60),minute%60);gameWeather.preFrame(.03);
   const patch=gameWeather.debug.patches.water[0];return {type:gameWeather.state.type,visible:gameWeather.debug.worlds.find(world=>world.name==='Дом').puddles,kind:getPlayerStepSurface(activeWorld,patch.x,patch.z,patch.y)};
  });assert.equal(report.winterRain.type,'rain');assert(report.winterRain.visible>0&&['water','ice'].includes(report.winterRain.kind));
  await page.evaluate(()=>{inventoryUI.expand(true);gamePhone.open();gamePhone.show('weather');});assert(!(await page.locator('.phoneWeatherTemp').innerText()).includes('—'));assert.equal(await page.locator('.phoneForecastDay').count(),5);await page.locator('#phoneClose').click();
  // Real decoded surface samples and playback, with independent volume controls.
  await page.evaluate(()=>{gameAudio.unlock();});await page.waitForFunction(()=>gameAudio.debug.unlocked,null,{polling:100});
  report.samples=await page.evaluate(()=>gameAudio.debug.decoded.filter(name=>/player_(snow|water|ice)/.test(name)));assert.equal(report.samples.length,18);
  await page.evaluate(()=>{gameWeather.preview(11,15);gameWeather.audio.setVolume(.5);for(let i=0;i<100;i++)gameWeather.preFrame(.05);});await page.keyboard.press('x');await page.waitForTimeout(400);await page.evaluate(()=>gameWeather.preFrame(.1));
  report.music=await page.evaluate(async()=>{
   const before=gameWeather.audio.debug;const voice=new Audio(irinaDialogue.late.audio);await voice.play();await new Promise(resolve=>setTimeout(resolve,100));const during=gameWeather.audio.debug;voice.pause();return {before,during};
  });assert(report.music.before.playing);assert(report.music.during.ducked);assert(report.music.during.actual<=.061);
  const recoveryState=await page.evaluate(()=>({day:gameWeather.state.day,season:gameWeather.state.season,snow:gameWeather.state.snowCover}));
  await page.evaluate(()=>{R.render=weatherRender;R.forceContextLoss();});await page.waitForFunction(()=>renderingRecovery.blocked,null,{polling:50});await page.evaluate(()=>{gameWeather.preFrame(.02);R.forceContextRestore();});await page.waitForFunction(()=>!renderingRecovery.blocked,null,{polling:100,timeout:30000});
  assert.deepEqual(await page.evaluate(()=>({day:gameWeather.state.day,season:gameWeather.state.season,snow:gameWeather.state.snowCover})),recoveryState);
  await page.evaluate(()=>{weatherRender=R.render;drawSeason();R.render=()=>{};});report.graphicsRecovery=true;
  await page.evaluate(()=>mainMenu.pause());await page.locator('#pauseSettings').click();await page.locator('#seasonMusicVolume').fill('17');await page.locator('#seasonMusicVolume').dispatchEvent('input');assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('200daysstudent.settings')).seasonMusicVolume),.17);assert.equal(await page.evaluate(()=>gameWeather.audio.debug.playing),false);
  report.mobile=[];for(const size of [{width:844,height:390},{width:568,height:320}]){await page.setViewportSize(size);await page.evaluate(()=>resize());await page.locator('#seasonMusicVolume').scrollIntoViewIfNeeded();const bounds=await page.locator('#seasonMusicVolume').boundingBox();assert(bounds.x>=0&&bounds.x+bounds.width<=size.width&&bounds.height>=44);await page.touchscreen.tap(bounds.x+bounds.width*.75,bounds.y+bounds.height/2);assert((await page.evaluate(()=>gameWeather.audio.debug.volume))>.65);await page.screenshot({path:path.join(out,'settings-'+size.width+'.png')});report.mobile.push(size);}
  await page.evaluate(()=>{mainMenu.resume();timeControls.open();});await page.locator('[data-season-date="11,1"]').scrollIntoViewIfNeeded();await page.locator('[data-season-date="11,1"]').tap();assert.equal(await page.evaluate(()=>gameWeather.state.type),'snow');await page.locator('#timeResume').click();
  await page.evaluate(()=>mainMenu.resume());await page.evaluate(storyCheckpoint);await page.evaluate(()=>{gameTime.set(318,12,0);gameWeather.preFrame(.01);});
  // Calendar calculation is checked separately; derive July 15 rather than relying on a day number.
  await page.evaluate(()=>{const day=1+Math.round((Date.UTC(2026,6,15)-Date.UTC(2025,8,1))/86400000);gameTime.set(day,12,0);gameWeather.preFrame(.01);});assert(await page.locator('#seasonEnding').isVisible());await page.locator('#seasonEnding button').click();assert.equal(await page.evaluate(()=>mainMenu.phase),'menu');
  await page.evaluate(()=>mainMenu.start('tester'));assert.equal(await page.evaluate(()=>gameWeather.ending),false);assert.deepEqual(errors,[]);report.errors=errors;fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log('PASS weather visuals, surfaces, ice fall, forecast, audio ducking, volumes, mobile settings and July ending');
 }catch(error){if(page&&!page.isClosed()){await page.screenshot({path:path.join(out,'failure.png')}).catch(()=>{});console.error('PAGE ERRORS',errors);console.error(await page.evaluate(()=>({weather:window.gameWeather?.debug,phase:window.mainMenu?.phase})).catch(()=>null));}throw error;}
 finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
