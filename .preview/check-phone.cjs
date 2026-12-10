const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const {browserOptions}=require('./test-runtime.cjs');
const root=path.resolve(__dirname,'..'),out=path.join(__dirname,'phone-qa');fs.mkdirSync(out,{recursive:true});
const game=fs.readdirSync(root).find(f=>f!=='index.html'&&f.endsWith('.html'));
(async()=>{
 const browser=await chromium.launch({...browserOptions(),headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox']});
 let page;const errors=[],report={};
 try{
  page=await browser.newPage({viewport:{width:1240,height:588},hasTouch:true,deviceScaleFactor:1,acceptDownloads:true});
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/WebGLProgram|shader error/.test(m.text()))errors.push(m.text());});
  await page.route('**/three.min.js',r=>r.fulfill({path:require.resolve('three/build/three.min.js'),contentType:'application/javascript'}));
  await page.addInitScript(()=>{requestAnimationFrame=()=>0;Element.prototype.requestFullscreen=()=>Promise.reject();});
  await page.goto(pathToFileURL(path.join(root,game)).href,{waitUntil:'load',timeout:60000});assert.deepEqual(errors,[],'Initialization errors');
  await page.evaluate(()=>mainMenu.start('story'));await page.locator('#beginChapter').click();
  await page.evaluate(()=>{applyGameLighting(activeWorld);R.render(activeWorld.scene,C);});
  await page.locator('#utilityHandle').click();await page.locator('#phoneLauncher').click();
  assert.equal(await page.locator('.phoneAppButton').count(),8);assert(await page.locator('#phoneClose').isVisible());
  const frozen=await page.evaluate(()=>({position:C.position.toArray(),yaw,pitch,clock:clockElapsedMs}));
  await page.keyboard.down('w');await page.evaluate(()=>loop(last+3000));await page.keyboard.up('w');
  assert.deepEqual(await page.evaluate(()=>({position:C.position.toArray(),yaw,pitch,clock:clockElapsedMs})),frozen);
  assert.equal(await page.evaluate(()=>getInteractionTarget()),null);
  await page.screenshot({path:path.join(out,'phone-home.png')});
  for(const app of ['whatsapp','tiktok','bank','calls','weather','smartclass','alarm']){
   await page.locator('[data-app="'+app+'"]').click();assert.equal(await page.evaluate(()=>gamePhone.app),app);
   assert(await page.locator('#phoneClose').isVisible());
   if(app==='tiktok'){
    const video=page.locator('#phoneClipFeed video');
    await page.waitForFunction(()=>document.querySelector('#phoneClipFeed video')?.currentTime>.25,null,{polling:50});
    assert.equal(await video.evaluate(clip=>clip.videoWidth<clip.videoHeight&&clip.muted&&clip.playsInline),true);
    await page.screenshot({path:path.join(out,'phone-tiktok.png')});
    await page.locator('#phoneClipPlay').click();assert(await video.evaluate(clip=>clip.paused));
    await page.locator('#phoneClipPlay').click();assert(await video.evaluate(clip=>!clip.paused));
    await page.locator('[data-clip-step="1"]').click();assert.match(await video.getAttribute('src'),/courtyard\.mp4$/);
    await page.waitForFunction(()=>document.querySelector('#phoneClipFeed video')?.currentTime>.25,null,{polling:50});
    const previous=await video.elementHandle();
    await page.getByRole('button',{name:'Чат',exact:true}).click();
    assert.equal(await page.locator('#phoneClipChat').innerText(),'У вас нет чатов');assert.equal(await video.count(),0);
    assert(await previous.evaluate(clip=>clip.paused&&!clip.hasAttribute('src')));await previous.dispose();
    await page.screenshot({path:path.join(out,'phone-tiktok-chat.png')});
    await page.getByRole('button',{name:'Лента',exact:true}).click();assert.match(await video.getAttribute('src'),/courtyard\.mp4$/);
    await page.locator('[data-clip-step="-1"]').click();assert.match(await video.getAttribute('src'),/college-bus\.mp4$/);
    report.tiktok=true;
   }
   if(app==='alarm'){
    assert.deepEqual(await page.locator('[data-alarm-minute]').allTextContents(),['06:00','06:30','07:00','07:30','08:00','08:30','09:00','09:30']);
    const toggle=page.getByRole('switch',{name:'Будильник'});
    assert.equal(await toggle.getAttribute('aria-checked'),'false');
    await page.getByRole('button',{name:'09:30'}).click();
    await page.getByRole('button',{name:'Мягкий'}).click();
    await toggle.focus();await page.keyboard.press('Space');
    assert.equal(await toggle.getAttribute('aria-checked'),'true');
    assert.equal(await page.locator('#phoneAlarmStatus').innerText(),'Сработает в 09:30');
   }
   if(app==='bank'){assert.equal(await page.locator('.phoneBankBalance').innerText(),'0');await page.screenshot({path:path.join(out,'phone-bank.png')});}
   if(app==='calls'){for(const key of ['7','0','1'])await page.locator('[data-key="'+key+'"]').click();assert.equal(await page.locator('.phoneDialNumber').innerText(),'701');await page.locator('#phoneErase').click();assert.equal(await page.locator('.phoneDialNumber').innerText(),'70');assert(await page.getByRole('button',{name:'Позвонить',exact:true}).isDisabled());}
   if(app==='weather'){await page.evaluate(()=>gamePhone.setWeather(null));assert.equal(await page.locator('.phoneWeatherTemp').innerText(),'—°');await page.evaluate(()=>gamePhone.setWeather({place:'Тестовый прогноз',temperature:17,description:'Ясно',days:[{label:'Завтра',temperature:18}]}));assert.equal(await page.locator('.phoneWeatherTemp').innerText(),'17°');assert.equal(await page.locator('.phoneForecastDay').textContent(),'Завтра18°');await page.evaluate(()=>gamePhone.setWeather(null));}
   if(app==='smartclass'){await page.locator('[data-school-tab="grades"]').click();assert.equal(await page.locator('.phoneSchoolEmpty').innerText(),'Оценок пока нет.');await page.locator('[data-school-tab="tasks"]').click();assert.equal(await page.locator('.phoneSchoolEmpty').innerText(),'Задания пока не добавлены.');}
   await page.locator('#phoneClose').click();assert.equal(await page.evaluate(()=>gamePhone.opened),false);assert.equal(await page.evaluate(()=>mainMenu.phase),'game');
   await page.locator('#phoneLauncher').click();
  }
  await page.locator('[data-app="camera"]').click();
  assert.equal(await page.evaluate(()=>gamePhone.selfie),false);
  const rear=await page.evaluate(()=>{const photo=gamePhone.capture();return {id:photo?.id,data:photo?.data};});assert(rear.data?.startsWith('data:image/jpeg;base64,'));
  fs.writeFileSync(path.join(out,'rear.jpg'),Buffer.from(rear.data.split(',')[1],'base64'));
  await page.locator('#phoneFlip').click();assert.equal(await page.evaluate(()=>gamePhone.selfie),true);
  await page.screenshot({path:path.join(out,'phone-selfie.png')});
  await page.locator('#phoneShutter').click();
  const selfie=await page.evaluate(()=>gamePhone.photos.at(-1));assert.equal(selfie.selfie,true);assert.notEqual(selfie.data,rear.data);assert.equal(await page.evaluate(()=>gamePhone.photos.length),2);
  fs.writeFileSync(path.join(out,'selfie.jpg'),Buffer.from(selfie.data.split(',')[1],'base64'));
  report.camera=await page.evaluate(async()=>{
   const result=[];
   for(const photo of gamePhone.photos){
    const img=new Image();img.src=photo.data;await img.decode();const canvas=document.createElement('canvas');canvas.width=72;canvas.height=96;const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0,72,96);
    const pixels=ctx.getImageData(0,0,72,96).data;let sum=0,squared=0,count=0;for(let i=0;i<pixels.length;i+=4){const v=(pixels[i]+pixels[i+1]+pixels[i+2])/3;sum+=v;squared+=v*v;count++;}
    result.push({width:img.width,height:img.height,selfie:photo.selfie,variance:squared/count-(sum/count)**2});
   }return result;
  });assert(report.camera.every(photo=>photo.width===720&&photo.height===960&&photo.variance>100));
  await page.locator('#phoneGallery').click();assert.equal(await page.locator('[data-photo]').count(),2);await page.locator('[data-photo]').first().click();
  const downloadPromise=page.waitForEvent('download');await page.locator('#phoneSavePhoto').click();const download=await downloadPromise;await download.saveAs(path.join(out,'downloaded-photo.jpg'));assert(fs.statSync(path.join(out,'downloaded-photo.jpg')).size>10000);
  await page.locator('#phoneDeletePhoto').click();assert.equal(await page.locator('[data-photo]').count(),1);await page.locator('#phoneBack').click();assert.equal(await page.evaluate(()=>gamePhone.app),'camera');
  // Photo limits preserve existing pictures rather than silently deleting them.
  await page.evaluate(()=>{window.firstPhonePhoto=gamePhone.photos[0].data;for(let i=0;i<12;i++)gamePhone.capture();});
  assert.equal(await page.evaluate(()=>gamePhone.photos.length),12);assert.equal(await page.evaluate(()=>gamePhone.photos[0].data===firstPhonePhoto),true);
  await page.locator('#phoneClose').click();await page.locator('#phoneLauncher').click();assert.equal(await page.evaluate(()=>gamePhone.photos.length),12);
  await page.keyboard.press('Escape');assert(await page.locator('#gamePhonePanel').isHidden());assert.equal(await page.evaluate(()=>mainMenu.phase),'game');
  await page.locator('#inventoryLauncher').click();await page.evaluate(()=>gamePhone.open());assert.equal(await page.evaluate(()=>inventoryUI.opened),false);assert.equal(await page.evaluate(()=>gamePhone.opened),true);
  await page.evaluate(()=>inventoryUI.open());assert.equal(await page.evaluate(()=>gamePhone.opened),false);await page.keyboard.press('Escape');
  await page.locator('#phoneLauncher').click();await page.evaluate(()=>switchLocation('college',{fresh:true}));assert.equal(await page.evaluate(()=>gamePhone.opened),false);
  await page.locator('#phoneLauncher').click();await page.evaluate(()=>mainMenu.pause());assert.equal(await page.evaluate(()=>gamePhone.opened),false);await page.evaluate(()=>mainMenu.resume());
  await page.locator('#phoneLauncher').click();await page.evaluate(()=>mainMenu.returnToMenu());assert.equal(await page.evaluate(()=>gamePhone.opened),false);
  await page.evaluate(()=>mainMenu.start('tester'));assert.equal(await page.evaluate(()=>gamePhone.photos.length),0);await page.evaluate(()=>{inventoryUI.expand(true);gamePhone.open();gamePhone.show('bank');});assert.equal(await page.locator('.phoneBankBalance').innerText(),new Intl.NumberFormat('ru-RU').format(5000));
  await page.evaluate(()=>{switchLocation('apartment',{fresh:true});gamePhone.open();gamePhone.show('camera');gamePhone.capture();});
  const beforeRecovery=await page.evaluate(()=>gamePhone.photos[0].data);
  await page.evaluate(()=>R.forceContextLoss());await page.waitForFunction(()=>renderingRecovery.blocked,null,{polling:50});await page.evaluate(()=>R.forceContextRestore());await page.waitForFunction(()=>!renderingRecovery.blocked,null,{polling:100,timeout:30000});
  assert.equal(await page.evaluate(()=>gamePhone.photos[0].data),beforeRecovery);await page.evaluate(()=>gamePhone.render(performance.now()+1000));await page.locator('#phoneShutter').click();assert.equal(await page.evaluate(()=>gamePhone.photos.length),2);
  await page.locator('#phoneClose').click();report.graphicsRecovery=true;report.mobile=[];
  for(const [width,height]of [[844,390],[568,320]]){
   await page.setViewportSize({width,height});await page.evaluate(()=>{resize();mainMenu.start('story');document.getElementById('beginChapter').click();R.render(activeWorld.scene,C);});
   const before=await page.evaluate(()=>[yaw,pitch]);const touch=await page.context().newCDPSession(page),x=width-13,y=height/2;
   await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-80,y,id:1}]});await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await page.locator('#phoneLauncher').tap();assert.equal(await page.evaluate(()=>gamePhone.opened),true);
   const bounds=await page.locator('#gamePhonePanel').boundingBox(),close=await page.locator('#phoneClose').boundingBox(),menu=await page.locator('#gameMenu').boundingBox();assert(bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=width&&bounds.y+bounds.height<=height);assert(close.x>=0&&close.y>=0&&close.x+close.width<=width&&close.y+close.height<=height);assert(close.y>=menu.y+menu.height,'Phone close button must not overlap the game menu');
   const appBounds=await page.locator('.phoneAppButton').evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};}));assert(appBounds.every(b=>b.y>=bounds.y&&b.y+b.h<=bounds.y+bounds.height));
   await page.screenshot({path:path.join(out,'phone-mobile-'+width+'.png')});
   await page.locator('[data-app="tiktok"]').tap();
   const stage=await page.locator('.phoneClipStage').boundingBox(),clipX=stage.x+stage.width/2,clipY=stage.y+stage.height/2;
   await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:clipX,y:clipY,id:1}]});
   await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:clipX,y:clipY-42,id:1}]});
   await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   assert.match(await page.locator('#phoneClipFeed video').getAttribute('src'),/courtyard\.mp4$/);
   await page.getByRole('button',{name:'Чат',exact:true}).tap();assert(await page.getByText('У вас нет чатов',{exact:true}).isVisible());
   await page.locator('#phoneHomeButton').tap();assert.equal(await page.locator('#phoneClipFeed video').count(),0);
   await page.locator('[data-app="alarm"]').tap();
   await page.getByRole('button',{name:'08:30'}).tap();
   await page.getByRole('switch',{name:'Будильник'}).tap();
   assert.equal(await page.locator('#phoneAlarmStatus').innerText(),'Сработает в 08:30');
   await page.locator('#phoneHomeButton').tap();
   await page.locator('[data-app="camera"]').tap();await page.locator('#phoneFlip').tap();await page.locator('#phoneShutter').tap();assert.equal(await page.evaluate(()=>gamePhone.photos.length),1);assert.equal(await page.evaluate(()=>gamePhone.photos[0].selfie),true);
   await page.locator('#phoneClose').tap();assert.equal(await page.evaluate(()=>gamePhone.opened),false);assert.deepEqual(await page.evaluate(()=>[yaw,pitch]),before);assert.equal(await page.evaluate(()=>inventoryUI.opened),false);
   await touch.detach();report.mobile.push({width,height,bounds,close,touchClose:true,touchCamera:true});
  }
  assert.deepEqual(errors,[]);report.errors=errors;fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
 }catch(error){if(page&&!page.isClosed()){await page.screenshot({path:path.join(out,'failure.png')}).catch(()=>{});console.error('PAGE ERRORS',JSON.stringify(errors));console.error(await page.evaluate(()=>({phase:window.mainMenu?.phase,phone:window.gamePhone?.app,opened:window.gamePhone?.opened})).catch(()=>null));}throw error;}
 finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
