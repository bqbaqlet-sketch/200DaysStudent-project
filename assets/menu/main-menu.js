function createGameFrontEnd(){
 const root=document.documentElement,start=document.getElementById('start'),intro=document.getElementById('studioIntro'),logo=document.getElementById('studioLogo');
 const panel=document.getElementById('menuPanel'),panelTitle=document.getElementById('menuPanelTitle'),closeButton=document.getElementById('menuPanelClose');
 const music=document.getElementById('menuMusic'),volumeInput=document.getElementById('menuMusicVolume'),volumeValue=document.getElementById('menuMusicValue'),soundButton=document.getElementById('menuSound'),soundLabel=document.getElementById('menuSoundLabel');
 const objective=document.getElementById('storyObjective'),objectiveText=document.getElementById('storyObjectiveText');
 const introTiming=Object.freeze({black:2000,fadeIn:1100,hold:1500,fadeOut:1000});
 const introEnd=introTiming.black+introTiming.fadeIn+introTiming.hold+introTiming.fadeOut;
 let phase='intro',elapsed=0,previousFrame=null,menuFrame=-Infinity,previews=null,currentPanel=null,panelOrigin='menu',previousFocus=null;
 let volume=.35,lastVolume=.35,audioBlocked=true,story=null,started=false,priming=false,musicAttempt=null,musicRetry=false;
 try{const stored=JSON.parse(localStorage.getItem('200daysstudent.settings')||'null');if(stored&&Number.isFinite(stored.menuMusicVolume))volume=THREE.MathUtils.clamp(stored.menuMusicVolume,0,1);}catch{}
 music.volume=volume;
 function saveVolume(){try{localStorage.setItem('200daysstudent.settings',JSON.stringify({...JSON.parse(localStorage.getItem('200daysstudent.settings')||'{}'),menuMusicVolume:volume}));}catch{}}
 function audioUI(){
  volumeInput.value=String(Math.round(volume*100));volumeValue.value=volumeValue.textContent=Math.round(volume*100)+'%';
  soundLabel.textContent=volume===0?'Без музыки':'Музыка меню';
  soundButton.setAttribute('aria-label',volume===0?'Включить музыку меню':'Выключить музыку меню');
  soundButton.setAttribute('aria-pressed',String(volume>0));soundButton.dataset.blocked=String(audioBlocked);
 }
 function canPlayMusic(){return phase==='menu'&&!document.hidden&&volume>0;}
 function stopMusic(rewind=false){music.autoplay=false;if(!music.paused)music.pause();if(rewind)try{music.currentTime=0;}catch{}audioUI();}
 function playMusic(){
  if(!canPlayMusic())return;
  if(musicAttempt){musicRetry=true;return;}
  musicRetry=false;music.volume=volume;music.autoplay=true;
  try{const result=music.play();if(result?.then)musicAttempt=result.then(()=>{audioBlocked=false;if(!canPlayMusic())stopMusic();else audioUI();}).catch(()=>{audioBlocked=true;audioUI();}).finally(()=>{musicAttempt=null;const retry=musicRetry;musicRetry=false;if(retry&&canPlayMusic())playMusic();});}catch{audioBlocked=true;audioUI();}
 }
 function setVolume(value){volume=THREE.MathUtils.clamp(Number(value)||0,0,1);if(volume>0)lastVolume=volume;music.volume=volume;saveVolume();if(volume===0)stopMusic();else playMusic();audioUI();}
 volumeInput.addEventListener('input',()=>setVolume(Number(volumeInput.value)/100));
 soundButton.addEventListener('click',()=>setVolume(volume===0?lastVolume:0));
 // Any normal input unlocks audio; the player never needs a dedicated play-music action.
 // A gesture during the logo primes this same media element silently for menu entry.
 function wakeMusic(){
  if(volume===0)return;
  if(phase!=='intro'){playMusic();return;}
  if(priming)return;priming=true;music.muted=true;
  try{Promise.resolve(music.play()).then(()=>{
   if(!canPlayMusic()){music.pause();try{music.currentTime=0;}catch{}}
   music.muted=false;audioBlocked=false;if(canPlayMusic())playMusic();
  }).catch(()=>{music.muted=false;}).finally(()=>{priming=false;});}catch{music.muted=false;priming=false;}
 }
 addEventListener('pointerdown',wakeMusic,true);addEventListener('keydown',wakeMusic,true);
 music.addEventListener('playing',audioUI);music.addEventListener('pause',audioUI);audioUI();

 function createPreview(outfit,background,cameraPosition,heading,warm){
  const avatar=createPlayerAvatar();avatar.setOutfit(outfit);
  const model=avatar.model;model.root.scale.set(1,1,1);model.root.position.set(0,0,0);model.root.rotation.y=heading;
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x14202c);scene.add(model.root);
  scene.add(new THREE.HemisphereLight(warm?0xfff5e8:0xf0f5ff,0x6a655f,.95));
  const light=new THREE.DirectionalLight(warm?0xffe5c3:0xf0f4ff,.65);light.position.set(-1.5,3,4);scene.add(light);
  const camera=new THREE.PerspectiveCamera(43,1,.04,15);camera.layers.enable(1);camera.position.set(...cameraPosition);camera.lookAt(0,1.12,0);
  const image=document.createElement('img'),texture=new THREE.Texture(image);texture.minFilter=THREE.LinearFilter;texture.magFilter=THREE.LinearFilter;
  image.onload=()=>{texture.needsUpdate=true;scene.background=texture;};image.src=background;
  return {avatar,model,scene,camera,texture,image,heading};
 }
 function ensurePreviews(){
  if(previews)return;
  // Still frames come directly from the game. Only the two foreground models
  // need rendering each frame; the full apartment and college stay unloaded.
  previews=[createPreview('casual',MAIN_MENU_BACKGROUNDS.home,[1.2,1.42,3.1],Math.atan2(1.2,3.1),true),
   createPreview('uniform',MAIN_MENU_BACKGROUNDS.college,[-2.0125,1.42,2.645],Math.atan2(-1.75,2.3),false)];
 }
 function renderMenu(t){
  if(mobileGraphics.mobile&&t>=menuFrame&&t-menuFrame<30)return;
  menuFrame=t;
  ensurePreviews();
  const left=Math.floor(sw/2),seconds=t/1000;
  R.setScissorTest(true);
  previews.forEach((view,index)=>{
   const width=index?sw-left:left,aspect=width/Math.max(sh,1),sourceAspect=1600/1200;
   view.camera.aspect=aspect;view.camera.updateProjectionMatrix();
   view.texture.repeat.set(Math.min(1,aspect/sourceAspect),1);view.texture.offset.set((1-view.texture.repeat.x)/2,0);view.texture.updateMatrix();
   // The shared skeleton moves the shirt/cardigan, shoulders, head and hands.
   view.model.pose({height:view.model.standingHeight,time:seconds,lean:.003*Math.sin(seconds*.43+index),look:.014*Math.sin(seconds*.27+index)});
   const breath=.5+.5*Math.sin(seconds*1.65+index*.4);
   view.model.names.body.scale.x=1+.009*breath;view.model.names.body.scale.z=1+.012*breath;
   view.model.root.rotation.y=view.heading+.006*Math.sin(seconds*.34+index);view.avatar.eyes.sample(seconds);
   R.setViewport(index?left:0,0,width,sh);R.setScissor(index?left:0,0,width,sh);R.render(view.scene,view.camera);
  });
  R.setScissorTest(false);R.setViewport(0,0,sw,sh);
 }
 function enterMenu(){
  phase='menu';root.dataset.screen='menu';intro.hidden=true;logo.style.opacity='0';start.style.display='flex';
  panel.hidden=true;currentPanel=null;objective.hidden=true;resetInput();clockFrame=null;previousFrame=null;
  document.getElementById('play').focus({preventScroll:true});music.autoplay=true;playMusic();
 }
 function render(t){
  if(document.hidden){previousFrame=null;return;}
  if(phase==='intro'){
   ensurePreviews();
   if(previousFrame!==null)elapsed+=Math.max(0,t-previousFrame);previousFrame=t;
   const fade=elapsed-introTiming.black;
   const opacity=fade<0?0:fade<introTiming.fadeIn?fade/introTiming.fadeIn:fade<introTiming.fadeIn+introTiming.hold?1:Math.max(0,1-(fade-introTiming.fadeIn-introTiming.hold)/introTiming.fadeOut);
   logo.style.opacity=String(opacity);
   if(elapsed>=introEnd)enterMenu();
   else return;
  }
  if(phase==='menu')renderMenu(t);
  else if(phase!=='game')R.render(activeWorld.scene,C);
 }
 let testingStory=false;
 const testButton=document.getElementById('testStory');
 testButton.onclick=()=>showPanel('testStory','pause');
 for(const button of panel.querySelectorAll('[data-story-test]')){
  button.onclick=()=>startGame('story',true,null,Number(button.dataset.storyTest)||button.dataset.storyTest);
 }
 const titles={testStory:'Тест сюжета',settings:'Настройки',support:'Поддержка',advertising:'Реклама',donation:'Пожертвование',pause:'Пауза',chapter:'Первое сентября'};
 function showPanel(name,origin=phase){
  previousFocus=document.activeElement;panelOrigin=origin;currentPanel=name;panelTitle.textContent=titles[name];
  for(const content of panel.querySelectorAll('[data-menu-panel]'))content.hidden=content.dataset.menuPanel!==name;
  panel.hidden=false;closeButton.hidden=name==='chapter';(name==='chapter'?document.getElementById('beginChapter'):closeButton).focus({preventScroll:true});
 }
 function closePanel(){
  if(currentPanel==='chapter'){returnToMenu();return;}
  if(['settings','testStory'].includes(currentPanel)&&panelOrigin==='pause'){showPanel('pause','game');return;}
  if(currentPanel==='pause'){resume();return;}
  panel.hidden=true;currentPanel=null;
  if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});
 }
 closeButton.addEventListener('click',closePanel);panel.addEventListener('click',event=>{if(event.target===panel&&currentPanel!=='chapter')closePanel();});
 document.getElementById('menuSettings').onclick=()=>showPanel('settings','menu');
 document.getElementById('menuSupport').onclick=()=>showPanel('support','menu');
 document.getElementById('menuAdvertising').onclick=()=>showPanel('advertising','menu');
 document.getElementById('menuDonation').onclick=()=>showPanel('donation','menu');
 document.getElementById('pauseSettings').onclick=()=>showPanel('settings','pause');
 function requestLandscape(){const element=document.documentElement;try{element.requestFullscreen?.().then(()=>screen.orientation?.lock?.('landscape')).catch(()=>{});}catch{}}
 function resume(){
  const focused=document.activeElement;
  if(panel.contains(focused)||start.contains(focused))focused.blur();
  phase='game';root.dataset.screen='game';panel.hidden=true;currentPanel=null;start.style.display='none';
  clockFrame=null;last=performance.now();resetInput();
 }
 function pause(){
  if(window.playerNeeds?.stopped||window.firstDay?.busy)return;
  window.gameWeather?.pause();
  window.gamePhone?.close();
  window.inventoryUI?.close();
  gameCalendar.close();
  window.foodShop?.close();clothingStore.close();
  if(phase!=='game')return;
  timeControls.close();phase='pause';root.dataset.screen='pause';resetInput();clockFrame=null;gameAudio?.pause();momFamily.pause();
  if(!activeWorld.playground)activeWorld.pauseMedia?.();window.playerNeeds?.pauseMenu();testButton.hidden=gameMode!=='tester'&&!testingStory;
  if(testingStory)document.getElementById('saveStory').hidden=document.getElementById('saveStoryStatus').hidden=true;
  showPanel('pause','game');
 }
 function returnToMenu(){
  window.firstDay?.reset();
  window.gameWeather?.pause();
  window.gamePhone?.close();
  window.inventoryUI?.close(true);
  gameCalendar.close();
  window.foodShop?.close();clothingStore.close();
  if(!activeWorld.playground)activeWorld.pauseMedia?.();timeControls.close();gameAudio?.pause();momFamily.pause();stopMusic(true);enterMenu();
 }
 document.getElementById('gameMenu').onclick=pause;document.getElementById('resumeGame').onclick=resume;document.getElementById('returnMainMenu').onclick=returnToMenu;
 function resetTrip(){
  const oldBuses=[...busTransit.fleet.values()].map(bus=>bus.root);
  for(const bus of oldBuses)bus.parent?.remove(bus);
  if(R.renderLists?.dispose)mobileGraphics.release(oldBuses,[activeWorld.scene]);
  busTransit=createBusTransit();busTransit.attach(activeWorld,currentLocation);busTransit.update(0,true);
 }
 function startGame(mode,present=false,saved=null,previewDay=0){
  const eveningPreview=previewDay==='evening';
  const englishPreview=previewDay==='english'||eveningPreview;
  if(englishPreview)previewDay=3;
  const designPreview=['designHelp','designRefuse','review4'].includes(previewDay)?previewDay:null;
  if(designPreview)previewDay=4;
  const keysPreview=['keys5','refusal5','binary5'].includes(previewDay)?previewDay:null;
  if(keysPreview)previewDay=5;
  if(saved?.story?.chapter===4&&saved.story.step==='complete'){
   saved={...saved,time:4*1440+360,location:'apartment',attendance:null,spawn:undefined,
    alarm:{...saved.alarm,enabled:false},story:{...saved.story,chapter:5,completed:false,finishedDay4:true,step:'dream5'}};
  }
  if(saved?.story?.chapter===3&&saved.story.step==='complete'){
   const time=saved.time>=4320&&saved.time<5760?saved.time:4320+(saved.alarm?.minute??390);
   saved={...saved,time,location:'apartment',attendance:null,spawn:undefined,
    story:{...saved.story,chapter:4,completed:false,step:'dream4',tone:saved.alarm?.tone||'classic'}};
  }
  if(saved?.story?.chapter===2 && saved.story.step==='complete'){
   // The previous build saved after the second night, with the alarm already off.
   const wake=saved.time>=2880&&saved.time<3480?saved.time:2880+(saved.alarm?.minute??390);
   saved={...saved,location:'apartment',spawn:undefined,time:wake,attendance:null,
    story:{...saved.story,chapter:3,step:'dream3',completed:false,tone:saved.alarm?.tone||'classic'}};
  }
  testingStory=!!previewDay||!!saved?.story?.preview;
  if(!['story','tester'].includes(mode))throw Error('Unknown game mode');
  window.firstDay?.reset();
  stopMusic(true);resetInput();timeControls.close();panel.hidden=true;currentPanel=null;intro.hidden=true;start.style.display='none';
  phase='launching';gameMode=mode;root.dataset.mode=mode;root.dataset.screen='chapter';
  window.playerNeeds?.arm(mode,saved);
  const location=englishPreview||designPreview||keysPreview?'college1':saved?.location??(mode==='story'?'apartment':'college');
  const enter=()=>{
   locations.home?.playground?.resetRider?.();
   irinaAttendance.reset();window.gameWeather?.reset();momFamily.reset();window.gamePhone?.reset();
   playerInventory.reset(mode);playerSprint.reset();clothingStore.reset();window.gameCash?.reset();
   playerClothing.reset();playerAvatar.setOutfit('casual');locations.apartment?.wardrobe.refreshClothes();
   resetTrip();for(const world of Object.values(locations))if(world)world.state=null;
   const minute=saved?.time??(previewDay>=2?(previewDay-1)*1440+390:mode==='story'?8*60+35:7*60+30);
   if(keysPreview)gameTime.set(5,7,0);
   else if(previewDay===5)gameTime.set(5,6,0);
   else if(designPreview==='review4')gameTime.set(4,8,15);
   else if(designPreview)gameTime.set(4,designPreview==='designHelp'?7:8,designPreview==='designHelp'?58:6);
   else if(eveningPreview)gameTime.set(3,9,30);
   else if(englishPreview)gameTime.set(3,8,50);
   else gameTime.set(Math.floor(minute/(24*60))+1,Math.floor(minute/60)%24,minute%60);
   // Restore carried items before crossing any key-gated apartment transition.
   if(saved)window.playerNeeds?.restoreProgress(saved);
   if(previewDay>=2&&previewDay<=5){
    playerInventory.collect('watch');playerInventory.collect('intercomKey');
    if(previewDay!==4)gameCash.credit(previewDay===3?100:150,'test-story');
    story={chapter:previewDay,dayOne:true,step:previewDay===3?'dream3':'tanya',tone:'classic',preview:true,completed:false,misha:'helped'};
    if(previewDay>=3)Object.assign(story,{mathDone:true,group:true,messages:19,discussed:true,
     gradesPosted:true,sawGrade:true,correct:20,score:80});
    if(previewDay===5)Object.assign(story,{step:'dream5',finishedDay4:true,englishHomework:true,
     algorithmsHomework:true,timc4:7,newsIndex4:2,newsDone4:true,designScore4:75,computingScore4:90});
    if(previewDay===4){
     const helped=designPreview!=='designRefuse';
     Object.assign(story,{step:designPreview?'design4':'dream4',englishHomework:true,algorithmsHomework:true,
      designArrival:designPreview?gameTime.get().minuteOfDay:undefined,
      choices:{bogdanGrades:{day:3,answer:helped?'help':'refuse',effect:helped?'positive':'negative'}}});
     if(designPreview==='review4')Object.assign(story,{step:'returned4',designArrival:479,designStart:490,
       notes4:{from:'board',progress:.5,minutes:5},showerDone4:true});
    }
    if(keysPreview==='binary5')gameTime.set(5,8,0);
    if(keysPreview)Object.assign(story,{step:keysPreview==='binary5'?'greeting5':'reception5',arrivalMinute5:420,onTime5:true,showerDone5:true,
      misha:keysPreview==='keys5'?'helped':'declined'});
    if(englishPreview||designPreview||keysPreview){
     if(englishPreview)Object.assign(story,{step:'back108',electionAnnounced:true,algorithmsHomework:true});
     if(eveningPreview)Object.assign(story,{step:'afterEnglish',englishHomework:true,
       choices:{bogdanQuestion:{day:3,answer:'asked'},bogdanGrades:{day:3,answer:'help',effect:'positive'}}});
     playerClothing.equipped='uniform';playerClothing.slots[0]='casual';playerAvatar.setOutfit('uniform');
     playerInventory.restore({...playerInventory.snapshot(),equipped:true});
    }
   }
   const spawn=saved?.spawn;
   if(currentLocation!==location)switchLocation(location,{fresh:true,spawn,exitingCollege:true,fromApartment:true,exiting:true,deferRender:present,restarting:true});
   else{C.position.set(...(spawn?.position??activeWorld.spawn));yaw=spawn?.yaw??activeWorld.yaw??0;pitch=spawn?.pitch??activeWorld.pitch??0;feetY=spawn?.feetY??0;fly=0;}
   C.rotation.set(pitch,yaw,0);updateFlyUI();
   return true;
  };
  document.getElementById('gameClock').disabled=mode==='story';
  document.getElementById('gameClock').setAttribute('aria-label',mode==='story'?'Игровое время':'Игровое время — перемотать');
  story=mode==='story'?(saved?{...saved.story}:{chapter:1,step:'dream',rodeBus:false,completed:false,dayOne:true}):null;started=true;requestLandscape();
  const finish=()=>{
   if(story&&previewDay){objective.hidden=false;resume();story=firstDay.start({...story,preview:true});}
   else if(story&&saved){objective.hidden=false;resume();story=firstDay.start(story);}
   else if(story){phase='chapter';showPanel('chapter','game');updateStory();}
   else{objective.hidden=true;resume();}
  };
  if(present)void sceneLoading.run(location,enter).then(finish);
  else{enter();finish();}
 }
 document.getElementById('play').onclick=()=>startGame('story',true);document.getElementById('testerMode').onclick=()=>startGame('tester',true);
 document.getElementById('beginChapter').onclick=()=>{
  if(phase!=='chapter')return;
  objective.hidden=false;resume();story=firstDay.start();
 };
 function updateStory(){
  if(story)window.firstDay?.update();
 }
 function focusable(){return Array.from((panel.hidden?start:panel).querySelectorAll('button,input,a')).filter(element=>!element.disabled&&!element.hidden&&element.getClientRects().length);}
 addEventListener('keydown',event=>{
  if(phase==='game'){
   if(event.target.closest?.('#firstDay .writingName,#firstDay .submitPaper,#firstDay .copybook5 input'))return;
   if(clothingStore.opened)return;
   if(gameMode==='story'&&['KeyF','KeyL','KeyT'].includes(event.code)){event.preventDefault();event.stopImmediatePropagation();return;}
   if(event.code==='Escape'&&!event.repeat&&!timeControls.opened&&!choicesOpen()&&!activeWorld.playground?.occupied&&!activeWorld.dining?.occupied){event.preventDefault();event.stopImmediatePropagation();pause();}return;
  }
  // Let form controls receive their native keyboard actions. Their bubbling
  // events stop at the panel, before the game's movement listeners on window.
  if(event.target.closest?.('input,textarea,select')&&!['Escape','Tab'].includes(event.code))return;
  event.stopImmediatePropagation();
  if(phase==='intro'){event.preventDefault();return;}
  if(event.code==='Escape'){event.preventDefault();if(!panel.hidden)closePanel();return;}
  if(['Enter','Space'].includes(event.code)&&event.target.closest?.('button,a')){event.preventDefault();if(!event.repeat)event.target.closest('button,a').click();return;}
  const targets=focusable(),index=targets.indexOf(document.activeElement);
  if(event.code==='Tab'&&targets.length){const next=(index+(event.shiftKey?-1:1)+targets.length)%targets.length;event.preventDefault();targets[next].focus();}
  else if(['ArrowDown','ArrowUp'].includes(event.code)&&event.target.tagName!=='INPUT'&&targets.length){event.preventDefault();targets[(index+(event.code==='ArrowDown'?1:-1)+targets.length)%targets.length].focus();}
 },true);
 addEventListener('keyup',event=>{if(phase!=='game'&&!event.target.closest?.('input,textarea,select'))event.stopImmediatePropagation();},true);
 for(const surface of [start,panel])for(const type of ['keydown','keyup'])surface.addEventListener(type,event=>event.stopPropagation());
 for(const surface of [start,panel,intro])for(const type of ['pointerdown','pointermove','pointerup','pointercancel'])surface.addEventListener(type,event=>{event.stopPropagation();if(type==='pointerdown'&&phase==='menu')playMusic();});
 document.addEventListener('visibilitychange',()=>{previousFrame=null;if(document.hidden)stopMusic();else playMusic();});
 return {render,get testingStory(){return testingStory;},start:startGame,pause,resume,returnToMenu,updateStory,setMusicVolume:setVolume,
  get blocking(){return phase!=='game';},get phase(){return phase;},get mode(){return gameMode;},get introElapsed(){return elapsed;},get introTiming(){return introTiming;},
  get previews(){return previews;},get story(){return story?{...story}:null;},get musicVolume(){return volume;},get started(){return started;}};
}
