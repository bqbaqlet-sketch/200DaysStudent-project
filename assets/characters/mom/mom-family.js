function createMomFamily(){
 const days=new Map(),counts={meal:0,farewell:0,bathroom:0};
 let speech=null,lineId=null,carry=false,retry=null,lastBathroom=-Infinity,focused=true;
 let snore=null,snoreWanted=false,snorePending=false,snoreBlocked=false,snoreVolume=0;
 const dayAt=ms=>Math.floor(ms/(GAME_DAY_MINUTES*REAL_MS_PER_GAME_MINUTE))+1;
 const minuteAt=ms=>Math.floor(ms/REAL_MS_PER_GAME_MINUTE)%GAME_DAY_MINUTES;
 function daily(ms){const day=dayAt(ms);if(!days.has(day))days.set(day,{breakfast:false,dinner:false,farewell:false});return days.get(day);}
 function playable(){return focused&&!document.hidden&&sh<=sw&&frontEnd?.phase==='game'&&!timeControls.opened;}
 function clearRetry(){retry?.remove();retry=null;}
 function pauseSpeech(){speech?.pause();speech=null;lineId=null;carry=false;clearRetry();}
 function stopSnore(){snoreWanted=false;snoreVolume=0;if(snore){snore.pause();snore.volume=0;}}
 function subtitle(){if(speech&&!speech.paused&&lineId){const line=apartmentMomDialogue[lineId];if(notice.textContent!==line.text||noticeUntil<performance.now()+100)showSpokenLine(line.text,Math.max(0,line.ms-speech.currentTime*1000)+650);}}
 function speak(id,keepOnExit=false){
  if(!playable())return false;
  pauseSpeech();const line=apartmentMomDialogue[id],audio=new Audio(line.audio);speech=audio;lineId=id;carry=keepOnExit;counts[id]++;
  audio.volume=.94;showSpokenLine(line.text,line.ms+650);
  audio.addEventListener('playing',()=>{if(speech===audio)showSpokenLine(line.text,Math.max(0,line.ms-audio.currentTime*1000)+650);});
  audio.addEventListener('ended',()=>{if(speech===audio){if(notice.textContent===line.text)noticeUntil=Math.max(noticeUntil,performance.now()+650);speech=null;lineId=null;carry=false;clearRetry();}},{once:true});
  Promise.resolve(audio.play()).catch(()=>{
   if(speech!==audio||!playable())return;
   retry=document.createElement('button');retry.id='mom-voice-retry';retry.textContent='Включить голос мамы';
   retry.style.cssText='position:fixed;left:50%;top:100px;transform:translateX(-50%);z-index:25;min-height:44px;padding:10px 16px;border:0;border-radius:10px;background:#20436b;color:white;font:600 15px system-ui';
   retry.onclick=()=>Promise.resolve(audio.play()).then(clearRetry).catch(()=>{});document.body.append(retry);
  });return true;
 }
 function startSnore(){
  if(!snoreWanted||snorePending||snoreBlocked||!snore.paused)return;
  snorePending=true;Promise.resolve(snore.play()).then(()=>{if(!snoreWanted)snore.pause();}).catch(error=>{if(error.name!=='AbortError')snoreBlocked=true;}).finally(()=>{snorePending=false;if(snoreWanted&&!snoreBlocked&&snore.paused)startSnore();});
 }
 function updateSnore(mom){
  const asleep=mom.state?.activity==='sleep'&&mom.state?.settled;
  if(!playable()||currentLocation!=='apartment'||!asleep){stopSnore();return;}
  const illness=!!window.firstDay?.second?.momSick;
  if(snore&&snore.illness!==illness){stopSnore();snore=null;}
  if(!snore){snore=new Audio(illness?'assets/story/day-five/friday/snore.mp3':apartmentMomSnore);snore.illness=illness;snore.loop=true;snore.preload='auto';snore.volume=0;}
  const head=mom.model.names.head.getWorldPosition(new THREE.Vector3()),distance=head.distanceTo(C.position),room=activeWorld.roomAt(C.position.x,C.position.z);
  const muffle=room==='Комната'?1:room==='Коридор'?.40:.16;
  const volume=.46/(1+(distance/2.5)**2)*muffle;
  snoreVolume=THREE.MathUtils.lerp(snoreVolume,volume,.17);snore.volume=snoreVolume;snoreWanted=true;startSnore();
 }
 function updateHome(ms,mom){
  updateSnore(mom);if(window.firstDay?.second?.momSick||!playable()||currentLocation!=='apartment'||playerAvatar?.state.sleeping)return;
  const minute=minuteAt(ms),slot=minute===440?'breakfast':minute===1125?'dinner':null;
  if(slot&&!daily(ms)[slot]){daily(ms)[slot]=true;speak('meal');}
 }
 function leave(ms,mom){
  if(window.firstDay?.second?.momSick)return false;
  const gettingUp=mom.state?.events?.wakeEnd!==undefined&&mom.state.elapsed<mom.state.events.wakeEnd;
  if(!playable()||minuteAt(ms)<420||mom.state?.activity==='sleep'||mom.state?.sleeping>.05||gettingUp||daily(ms).farewell)return false;
  daily(ms).farewell=true;return speak('farewell',true);
 }
 function bathroomAttempt(){
  if(!playable()||currentLocation!=='apartment'||!activeWorld.bathroomDoor.occupied)return false;
  const now=performance.now();if(now-lastBathroom<5000)return false;lastBathroom=now;return speak('bathroom');
 }
 function pause(options={}){stopSnore();if(!(options.nextLocation&&carry&&lineId==='farewell'))pauseSpeech();}
 function tick(){if(!playable()){pause();return;}if(currentLocation!=='apartment')stopSnore();subtitle();}
 function reset(){pause();days.clear();Object.keys(counts).forEach(key=>counts[key]=0);lastBathroom=-Infinity;locations.apartment?.dining?.reset();}
 const unlock=()=>{snoreBlocked=false;if(snoreWanted)startSnore();};
 addEventListener('pointerdown',unlock,true);addEventListener('keydown',unlock,true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
 addEventListener('blur',()=>{focused=false;pause();});addEventListener('focus',()=>focused=true);
 return {updateHome,leave,bathroomAttempt,pause,tick,reset,
  get speech(){return speech;},get snore(){return snore;},get line(){return lineId;},
  get state(){return {counts:{...counts},daily:days.has(dayAt(clockElapsedMs))?{...days.get(dayAt(clockElapsedMs))}:null,voicePlaying:!!speech&&!speech.paused,line:lineId,snoring:!!snore&&!snore.paused,volume:snoreVolume};}};
}
const momFamily=createMomFamily();window.momFamily=momFamily;
