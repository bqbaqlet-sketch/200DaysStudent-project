function createPlayerNeeds(){
 const state=createNeedsState(),key='200daysstudent.checkpoint.v1';
 const hud=document.createElement('div'),warning=document.createElement('div'),screen=document.createElement('div');
 hud.id='needsHUD';hud.setAttribute('aria-label','Состояние героя');hud.hidden=true;document.getElementById('hudPanel').append(hud);
 warning.id='needsWarning';warning.hidden=true;warning.setAttribute('role','status');document.body.append(warning);
 screen.id='needsDefeat';screen.hidden=true;screen.setAttribute('role','dialog');screen.setAttribute('aria-modal','true');screen.setAttribute('aria-labelledby','needsDefeatTitle');
 screen.innerHTML=`<img class="needsDefeatBackdrop" alt="" decoding="async"><section class="needsDefeatCard"><h2 id="needsDefeatTitle">Поражение</h2><p class="needsCause"></p><p class="needsCheckpoint"></p>
  <div class="needsDefeatButtons"><button type="button" id="needsLoad">Загрузить сохранение</button><button type="button" id="needsRestart">Начать заново</button></div></section>`;
 document.body.append(screen);
 const loadButton=screen.querySelector('#needsLoad'),restartButton=screen.querySelector('#needsRestart');
 const menuContinue=document.getElementById('continueStory'),saveButton=document.getElementById('saveStory'),saveStatus=document.getElementById('saveStoryStatus');
 const indicators={};
 for(const [name,label] of Object.entries(NEEDS_NAMES)){
  const row=document.createElement('div');row.className='needReading';
  row.innerHTML=`<span>${label}</span><strong></strong><span class="needTrack" aria-hidden="true"><i></i></span>`;
  hud.append(row);indicators[name]={row,text:row.querySelector('strong'),value:null};
 }
 let previewSave=null;
 let defeated=false,pending=null,notices=[],noticeTimer=null,lastSavedLocation=null,memory=null;

 // Cache the flush effect at the device's actual sample rate.
 const effects=new Map();
 function waterSound(context,cue,volume){
  const rate=context.sampleRate;
  if(!effects.has(cue)){
   const buffer=context.createBuffer(1,Math.ceil(rate*3.9),rate),data=buffer.getChannelData(0);
   let low=0,mid=0,seed=37;
   const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   const peak=(x,width)=>Math.exp(-((x/width)**2));
   // Water surges, drains into the trap, then trails off into a thin hiss.
   for(let i=0;i<data.length;i++){
    const t=i/rate,n=random()*2-1;
    low+=(n-low)*Math.min(1,1600/rate);
    mid+=(n-mid)*Math.min(1,9900/rate);
    {
     const flow=(1-Math.exp(-t*6))*(.62+.12*Math.sin(10*t)+.18*Math.sin(5*t))/(1+Math.exp((t-2.53)*4.6));
     data[i]=flow*(low*1.55+(mid-low)*.5)+mid*(.14*peak(t-3,.42)+.32*peak(t-.075,.03));
    }
   }
   function bubble(start,hz,life,gain){
    const index=Math.floor(start*rate);
    for(let i=0;i<life*rate&&index+i<data.length;i++){
     const t=i/rate,k=t/life,phase=2*Math.PI*t*hz*(.73+.5*k);
     data[index+i]+=gain*Math.sin(Math.PI*k)*Math.exp(-2*k)*(Math.sin(phase)+.25*Math.sin(phase*2.01));
    }
   }
   {
    for(let i=0;i<170;i++){
     const t=.14+random()*2.82;
     bubble(t,68+random()*280,.036+random()*.095,.04+.17*peak(t-2.44,.44));
    }
   }
   effects.set(cue,buffer);
  }
  const sound=context.createBufferSource(),gain=context.createGain();
  sound.buffer=effects.get(cue);
  gain.gain.value=volume*.76;
  sound.connect(gain);gain.connect(context.destination);
  sound.onended=()=>{sound.disconnect();gain.disconnect();};
  sound.start();
 }

 function playSound(cue,level=20){
  const audio=window.gameAudio,context=audio?.context;
  if(context?.state!=='running')return;
  const volume=audio.debug.volumes.sfx;
  if(!(volume>0))return;
  if(cue==='drink')return audio.playWhenReady('drink-water',{volume:.74,ui:true},()=>frontEnd.phase==='game');
  if(cue==='toilet')return waterSound(context,cue,volume);
  const notes=cue==='defeat'?[[146.83,0,1.4,.13],[220,.08,1.25,.07],[174.61,.14,1.16,.07],[130.81,.52,1.2,.1],[98,.74,.9,.07]]:
   cue==='alert'?[[level<=10?550:440,0,.2,.09],[level<=10?370:330,.16,.26,.062]]:
   [[420,0,.16,.06],[620,.10,.24,.05]];
  const now=context.currentTime+.023;
  for(const [frequency,offset,length,gain] of notes){
   const voice=context.createOscillator(),envelope=context.createGain(),start=now+offset;
   voice.type=frequency<240?'sine':'triangle';voice.frequency.setValueAtTime(frequency,start);
   envelope.gain.setValueAtTime(.0001,start);
   envelope.gain.exponentialRampToValueAtTime(Math.max(.0001,volume*gain),start+.038);
   envelope.gain.exponentialRampToValueAtTime(.0001,start+length);
   voice.connect(envelope);envelope.connect(context.destination);
   voice.start(start);voice.stop(start+length+.01);voice.onended=()=>{voice.disconnect();envelope.disconnect();};
  }
 }
 function refresh(){
  const {readings}=state.snapshot();
  for(const [name,amount] of Object.entries(readings)){
   const value=Math.ceil(amount),indicator=indicators[name];if(indicator.value===value)continue;
   indicator.value=value;indicator.text.textContent=value+'%';indicator.row.toggleAttribute('data-low',value<=20);
   indicator.row.style.setProperty('--need-value',value+'%');
  }
 }
 function clearWarnings(){clearTimeout(noticeTimer);noticeTimer=null;notices=[];warning.hidden=true;}
 function notifyNext(){
  const next=notices.shift();
  if(!next){noticeTimer=null;warning.hidden=true;return;}
  warning.textContent=NEEDS_NAMES[next.key]+' · '+next.level+'%'+(next.level<=10?' — критично':'');
  warning.hidden=false;playSound('alert',next.level);noticeTimer=setTimeout(notifyNext,2300);
 }
 function consume(name){
  if(gameMode!=='story'||defeated||pending)return;
  state.consume(name);refresh();playSound(Object.hasOwn(NEEDS_DRINKS,name)?'drink':'use');
 }
 function stationTarget(){
  if(gameMode!=='story'||defeated||pending)return null;
  const stations=activeWorld.scene.needsStations??[];
  const station=stations.find(({kind,position:[x,y,z]})=>{
   if(kind==='toilet'&&activeWorld.bathroomDoor?.occupied)return false;
   const dx=x-C.position.x,dz=z-C.position.z,distance=Math.hypot(dx,dz);
   if(Math.abs(feetY-y)>.2||distance>1.18)return false;
   if(distance>.25&&-Math.sin(yaw)*dx-Math.cos(yaw)*dz<distance*.35)return false;
   for(const t of [.3,.65,1])if(hit(C.position.x+dx*t,C.position.z+dz*t,feetY))return false;
   return true;
  });
  if(!station)return null;
  const label=station.kind==='water'?'Попить воды':'Воспользоваться туалетом';
  return {id:'needs-'+station.kind,action:'useNeedsStation',allowed:true,caption:station.kind==='water'?'Попить':'Туалет',hint:label+' · E или кнопка'};
 }
 function useStation(target){
  if(stationTarget()?.id!==target.id)return false;
  if(target.id==='needs-water'){state.consume('water');showNotice('Вы попили воды.',2000);playSound('drink');}
  else{state.useToilet();showNotice('Туалет · 100%',2000);playSound('toilet');}
  refresh();return true;
 }

 function validStory(story){
  if(!story)return false;
  if(story.chapter===3)return Object.hasOwn(dayThreeGoals,story.step);
  if(story.chapter===2)return Object.hasOwn(dayTwoGoals,story.step);
  return Object.hasOwn(dayOneGoals,story.step)||story.step==='classroom';
 }
 function read(){
  let value=memory;
  if(!value)try{value=JSON.parse(localStorage.getItem(key));}catch{}
  if(value?.version!==1||!Object.hasOwn(locations,value.location)||!validNeedsState(value.needs,['restroom','cafeteria','queue','counter','eat','restroom3'].includes(value.story?.step))||
   !Number.isSafeInteger(value.time)||value.time<0||!validStory(value.story)||
   !Array.isArray(value.spawn?.position)||value.spawn.position.length!==3||!value.spawn.position.every(Number.isFinite)||
   ![value.spawn.yaw,value.spawn.pitch,value.spawn.feetY].every(Number.isFinite)||!Number.isSafeInteger(value.cash)||value.cash<0||
   !Number.isSafeInteger(value.bank)||value.bank<0||!value.inventory||!value.clothes||!Array.isArray(value.clothes.slots)||!Array.isArray(value.clothes.owned)||
   ![value.clothes.equipped,...value.clothes.slots,...value.clothes.owned].every(outfit=>Object.hasOwn(PLAYER_OUTFITS,outfit)))return null;
  return value;
 }
 function updateControls(){menuContinue.hidden=!read();}
 function capture(story=frontEnd.story){
  return {version:1,location:currentLocation,time:Math.floor(clockElapsedMs/REAL_MS_PER_GAME_MINUTE),
   spawn:{position:C.position.toArray(),yaw,pitch,feetY,fly:0},story,needs:state.snapshot(),cash:gameCash.balance,bank:clothingStore.balance,
   inventory:playerInventory.snapshot(),clothes:{equipped:playerClothing.equipped,slots:[...playerClothing.slots],owned:[...playerClothing.owned]},
   attendance:irinaAttendance.get(),alarm:gamePhone.alarm.snapshot()};
 }
 function save(manual=false){
  if((window.firstDay?.busy&&!window.firstDay.testing)||gameMode!=='story'||!['game','pause'].includes(frontEnd?.phase)||defeated||pending||sceneLoading.active||renderingRecovery.blocked||
   busTransit.aboard||busTransit.fade||collegeAdmission.pending||window.gameWeather?.ending||window.gameWeather?.falling||activeWorld.dining?.occupied||activeWorld.playground?.occupied)return false;
  const snapshot=capture();
  if(manual!==true&&!window.firstDay?.active&&Object.values(snapshot.needs.readings).some(value=>value<=20))return false;
  if(frontEnd.testingStory){
   previewSave=snapshot;lastSavedLocation=currentLocation;return true;
  }
  memory=snapshot;
  try{localStorage.setItem(key,JSON.stringify(memory));}catch{}
  lastSavedLocation=currentLocation;updateControls();return true;
 }
 function arm(mode,saved){
  previewSave=null;
  defeated=false;pending=null;screen.hidden=true;clearWarnings();
  state.restore(saved?.needs);hud.hidden=mode!=='story';lastSavedLocation=saved?.location??null;refresh();
 }
 function restoreProgress(saved){
  playerInventory.restore(saved.inventory);
  playerClothing.equipped=saved.clothes.equipped;playerClothing.slots=[...saved.clothes.slots];playerClothing.owned=new Set(saved.clothes.owned);
  playerAvatar.setOutfit(saved.clothes.equipped);locations.apartment?.wardrobe.refreshClothes();
  if(saved.cash)gameCash.credit(saved.cash,'checkpoint');clothingStore.restoreBalance(saved.bank);
  irinaAttendance.restore(saved.attendance);
  gamePhone.alarm.restore(saved.alarm);
 }
 function beginFromSave(){
  const checkpoint=frontEnd.phase==='game'&&frontEnd.testingStory?previewSave:read();if(!checkpoint||sceneLoading.active)return;
  screen.hidden=true;frontEnd.start('story',true,checkpoint);
 }
 function showDefeat(){
  if(!pending||defeated)return;
  const cause=pending;pending=null;defeated=true;clearWarnings();
  resetInput();cancelInteraction();closeDoorChoices();updateInteraction(performance.now());clockFrame=null;gameAudio?.pause();momFamily.pause();
  window.gameWeather?.pause();activeWorld.pauseMedia?.();
  const backdrop=currentLocation.startsWith('college')?'college':'home';
  screen.querySelector('img').src=MAIN_MENU_BACKGROUNDS[backdrop];
  screen.querySelector('.needsCause').textContent=NEEDS_CAUSES[cause];
  const saved=read();loadButton.hidden=!saved;
  screen.querySelector('.needsCheckpoint').textContent=saved?
   'Сохранение · '+gameDate(Math.floor(saved.time/NEEDS_DAY)+1).label+' · '+LOCATION_LOADING[saved.location][0]:
   'Сохранение пока недоступно.';
  screen.hidden=false;(saved?loadButton:restartButton).focus({preventScroll:true});playSound('defeat');
 }
 function advance(before,after){
  if(gameMode!=='story'||frontEnd?.phase!=='game'||defeated||pending||after<=before)return after;
  if(window.firstDay?.lesson)return after;
  const result=state.advance((after-before)/REAL_MS_PER_GAME_MINUTE);
  refresh();
  if(result.breakdown){pending=result.breakdown;return before+result.time*REAL_MS_PER_GAME_MINUTE;}
  notices.push(...result.warnings);if(notices.length&&noticeTimer===null)notifyNext();
  return after;
 }
 loadButton.onclick=menuContinue.onclick=beginFromSave;
 restartButton.onclick=()=>{if(!sceneLoading.active){screen.hidden=true;frontEnd.start('story',true,null,frontEnd.testingStory?frontEnd.story.chapter:0);}};
 saveButton.onclick=()=>{saveStatus.textContent=save(true)?'Игра сохранена.':'Сохранение доступно, когда герой может свободно двигаться.';};
 addEventListener('game:story-step',save);
 addEventListener('game:meal-complete',()=>consume('meal'));
 addEventListener('game:item-used',event=>{if(event.detail.id.startsWith('food-'))consume(event.detail.id.slice(5));});
 for(const type of ['pointerdown','pointermove','pointerup','pointercancel','click'])screen.addEventListener(type,event=>event.stopPropagation());
 addEventListener('keydown',event=>{
  if(!defeated||screen.hidden)return;
  event.stopImmediatePropagation();
  if(event.code==='Tab'){
   const other=document.activeElement===loadButton?restartButton:loadButton;
   event.preventDefault();(other.hidden?restartButton:other).focus();
  }else if(!['Enter','Space'].includes(event.code))event.preventDefault();
 },true);
 addEventListener('keyup',event=>{if(defeated&&!screen.hidden)event.stopImmediatePropagation();},true);
 updateControls();refresh();
 return {arm,advance,showDefeat,restoreProgress,save,capture,stationTarget,useStation,
  tutorial(kind){state.tutorial(kind);refresh();clearWarnings();},
  afterFrame(){if(lastSavedLocation!==currentLocation)save();},
  pauseMenu(){saveButton.hidden=saveStatus.hidden=gameMode!=='story';saveStatus.textContent='';},
  get stopped(){return defeated||!!pending;},get readings(){return state.snapshot().readings;}};
}

function addNeedsStation(scene,kind,x,y,z){(scene.needsStations??=[]).push({kind,position:[x,y,z]});}
