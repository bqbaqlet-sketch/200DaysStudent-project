function createGameWeather(){
 const worlds=new Map(),audio=createSeasonAudio();let state=seasonalState(gameTime.get().absoluteMinute),previousLocation=null,fall=0,cooldown=0,iceTime=0,slips=0,drop=0,ending=false;
 const velocity=new THREE.Vector2(),motion=new THREE.Vector2();
 const badge=document.createElement('div');badge.id='weatherBadge';badge.setAttribute('aria-label','Сезон и погода');document.getElementById('hudPanel').append(badge);
 const final=makeGameDialogue('seasonEndingTitle','До встречи, студент');
 final.id='seasonEnding';final.hidden=true;
 final.querySelector('.dialoguePrompt').insertAdjacentHTML('afterend','<p class="dialogueDetail">15 июля · История завершается в середине лета.<br>Спасибо за этот учебный год.</p>');
 dialogueButtons(final,[[true,'В главное меню']],()=>{ending=false;final.hidden=true;audio.pause();mainMenu.returnToMenu();});
 final.addEventListener('keydown',event=>gameDialogueKey(final,event));
 document.body.append(final);
 const preview=document.createElement('div');preview.id='seasonPreview';preview.innerHTML='<p>Проверка сезонов</p><div>'+[['Первый снег',11,1],['Зима',11,15],['Весна',3,22],['Лето',6,10],['Осень',9,18]].map(([label,month,date])=>'<button type="button" data-season-date="'+month+','+date+'">'+label+'</button>').join('')+'</div>';
 document.querySelector('#timeControls .timeCard').append(preview);
 for(const button of preview.querySelectorAll('button'))inventoryUI.bindPress(button,()=>{if(gameMode!=='tester')return;const [month,date]=button.dataset.seasonDate.split(',').map(Number);window.gameWeather.preview(month,date);const clock=gameTime.get();document.getElementById('timeDay').value=clock.day;document.getElementById('timeValue').value=String(clock.hour).padStart(2,'0')+':'+String(clock.minute).padStart(2,'0');document.getElementById('timeReadout').textContent=gameDate().label+' · '+SEASON_NAMES[gameWeather.state.season];});
 for(const event of ['pointerdown','pointerup','click','keydown'])final.addEventListener(event,event=>event.stopPropagation());
 function attach(world=activeWorld,id=currentLocation){
  if(!worlds.has(world))worlds.set(world,createSeasonVisuals(world,id));
  const visual=worlds.get(world);visual?.refresh(state);return visual;
 }
 function forecast(){
  return {place:currentLocation==='home'?'Жилой двор':'Рядом с колледжем',temperature:state.temperature,description:state.description+' · '+SEASON_NAMES[state.season],
   days:Array.from({length:5},(_,i)=>{const next=seasonalState((state.day+i)*1440+720);return {label:i===0?'Завтра':new Intl.DateTimeFormat('ru-RU',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'}).format(next.date),temperature:next.temperature,description:next.type==='snow'?'Снег':seasonalRain(next.day)?'Дождь':next.description};})};
 }
 function sync(){
  state=seasonalState(gameTime.get().absoluteMinute);
  badge.textContent=SEASON_NAMES[state.season]+' · '+state.description+' · '+(state.temperature>0?'+':'')+state.temperature+'°';badge.title=gameDate().label;
  for(const visual of worlds.values())visual?.refresh(state);
  window.gamePhone?.setWeather(forecast());
 }
 function restoreView(){if(drop){C.position.y-=drop;drop=0;}C.rotation.z=0;}
 function cancelMotion(){restoreView();fall=0;cooldown=0;iceTime=0;velocity.set(0,0);}
 function active(){return frontEnd?.phase==='game'&&!document.hidden&&sw>=sh&&!renderingRecovery.blocked&&!timeControls.opened&&!gameCalendar.opened&&!clothingStore.opened&&!window.inventoryUI?.opened&&!window.gamePhone?.opened&&!collegeAdmission.pending&&!ending;}
 function endStory(){
  if(!ending&&state.ended&&gameMode==='story'&&frontEnd?.phase==='game'){
   ending=true;restoreView();resetInput();clockFrame=null;audio.pause();gameAudio?.pause();activeWorld.pauseMedia?.();window.gamePhone?.close();window.inventoryUI?.close();final.hidden=false;final.querySelector('button').focus();
  }
 }
 function preFrame(dt){
  audio.tick(dt,state.season);endStory();
  if(previousLocation!==currentLocation){cancelMotion();previousLocation=currentLocation;attach();window.gamePhone?.setWeather(forecast());}
  if(!active())return;
  attach()?.animate(dt,state);
  cooldown=Math.max(0,cooldown-dt);if(fall>0)fall=Math.max(0,fall-dt);
 }
 function surface(world,x,z,feet,base){return worlds.get(world)?.surface(x,z,feet,base)||base;}
 function move(dt,dx,dz,running){
  motion.set(dx,dz);if(dt<=0||!active()||fly||busTransit?.aboard||activeWorld.dining?.occupied||activeWorld.playground?.occupied){velocity.set(0,0);return motion;}
  const base=getPlayerStepSurfaceBase(activeWorld,C.position.x,C.position.z,feetY),kind=surface(activeWorld,C.position.x,C.position.z,feetY,base),onIce=kind==='ice';
  if(!onIce&&!fall){velocity.set(dx/dt,dz/dt);iceTime=0;return motion;}
  const wish=new THREE.Vector2(dx/dt,dz/dt),speed=velocity.length(),turn=speed>1&&wish.length()>1?velocity.clone().normalize().dot(wish.clone().normalize()):1;
  if(onIce&&!fall){
   iceTime+=Math.hypot(dx,dz);velocity.lerp(wish,Math.min(1,dt*1.55));
   if(!cooldown&&speed>1.8&&iceTime>(running?.5:1.25)&&(running||turn<.55||seasonHash(++slips)>.55)){
    fall=2.25;cooldown=12;resetInput();cancelInteraction();gameAudio?.play('weather-fall',{volume:.48});showNotice('Ты поскользнулся на льду. Осторожнее — здесь скользко.',3500);
   }
  }
  if(fall)velocity.multiplyScalar(Math.exp(-dt*3.5));
  motion.copy(velocity).multiplyScalar(dt);return motion;
 }
 function present(){
  if(!fall)return;const age=2.25-fall,k=age<.4?Math.sin(age/.4*Math.PI/2):fall<.7?Math.sin(fall/.7*Math.PI/2):1;
  drop=-.92*k;C.position.y+=drop;C.rotation.z=.38*k;
 }
 function tint(world){
  const visual=worlds.get(world);if(!visual)return;
  const light=lightingStates.get(world),overcast=state.type==='rain'?.67:state.type==='snow'?.48:state.type==='cloudy'?.35:0;
  if(light?.horizon){const haze=new THREE.Color(state.season==='winter'?0xa5bbc9:0x8e9faa);light.horizon.lerp(haze,overcast);light.zenith.lerp(haze,overcast*.85);world.scene.background.copy(light.horizon);world.scene.fog.color.copy(light.horizon);}
  if(world.scene.fog){world.scene.fog.near=state.type==='rain'?38:state.type==='snow'?32:72;world.scene.fog.far=state.type==='rain'?105:state.type==='snow'?100:185;}
 }
 addEventListener('game:timechange',sync);document.addEventListener('visibilitychange',()=>{if(document.hidden)audio.pause();});
 sync();attach();
 return {sync,attach,preFrame,move,present,restoreView,cancelMotion,tint,surface,audio,
  pause(){audio.pause();},
  reset(){cancelMotion();ending=false;final.hidden=true;audio.reset();sync();},
  get state(){return {...state};},get ending(){return ending;},get falling(){return fall>0;},get sheltered(){return !!busTransit?.aboard||!['college','home'].includes(currentLocation)||!!worlds.get(activeWorld)?.sheltered(C.position.x,C.position.z,C.position.y);},
  get fallPose(){if(!fall)return null;const k=Math.min(1,fall/.6,(2.25-fall)/.35);return {position:new THREE.Vector3(C.position.x,feetY,C.position.z),yaw:yaw+Math.PI,height:1.85-.92*k,sitting:.75*k,lean:.65*k,leanSide:.5*k};},
  get debug(){return {state:{...state,date:state.date.toISOString()},fall,velocity:velocity.toArray(),music:audio.debug,worlds:[...worlds].filter(([,v])=>v).map(([w,v])=>({name:w.name,...v.debug})),patches:worlds.get(activeWorld)?{water:worlds.get(activeWorld).puddles,ice:worlds.get(activeWorld).ice}:null};},
  // Deterministic previews are confined to tester mode and use the real game clock.
  preview(month,date,hour=12){if(gameMode!=='tester')return false;const stamp=Date.UTC(month<8?2026:2025,month,date),day=1+Math.round((stamp-Date.UTC(2025,8,1))/86400000);gameTime.set(day,hour,0);sync();attach()?.animate(0,state);return true;}
 };
}
