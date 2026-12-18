const IRINA=Object.freeze({id:'irina-duty',name:'Ирина',arrivalMinute:7*60,lateAfterMinute:8*60+15,stride:.74});

// Attendance belongs to the playthrough, rather than to a cached scene or an
// NPC update. The first arrival is final even after leaving or rewinding time.
const irinaAttendance=(()=>{
 const days=new Map();let previousClock=null;
 const dayAt=ms=>Math.floor(ms/(GAME_DAY_MINUTES*REAL_MS_PER_GAME_MINUTE))+1;
 function arrive(ms){
  const day=dayAt(ms),minute=Math.floor(ms/REAL_MS_PER_GAME_MINUTE)%GAME_DAY_MINUTES;
  if(!days.has(day))days.set(day,{day,firstArrivalMinute:minute,late:minute>IRINA.lateAfterMinute,reprimanded:false});
  return days.get(day);
 }
 return {
  arrive,
  get(day=dayAt(clockElapsedMs)){const record=days.get(day);return record?{...record}:null;},
  claim(ms){const record=days.get(dayAt(ms));if(!record?.late||record.reprimanded)return false;record.reprimanded=true;return true;},
  dismiss(ms,outfit){const record=arrive(ms);if(record.dismissed)return false;record.dismissed=true;record.outfit=outfit;return true;},
  blocked(ms=clockElapsedMs){return !!days.get(dayAt(ms))?.dismissed;},
  restriction(){return 'Сегодня ты отстранён от занятий за отсутствие формы. Приходи завтра в школьной форме.';},
  observe(ms){
   // Occupancy across midnight counts even after a slow frame. An existing
   // entrance record wins, including an entrance immediately after a time jump.
   if(previousClock!==null&&ms>=previousClock&&dayAt(ms)!==dayAt(previousClock)&&isCollegeInterior(currentLocation))arrive((dayAt(ms)-1)*GAME_DAY_MINUTES*REAL_MS_PER_GAME_MINUTE);
   previousClock=ms;
  },
  reset(){days.clear();previousClock=null;dispatchEvent(new CustomEvent('game:irina-reset'));},
  restore(record){if(Number.isSafeInteger(record?.day)&&record.day>=1)days.set(record.day,{...record});}
 };
})();
window.irinaAttendance=irinaAttendance;

// A short entrance dialogue locks movement, then returns the player outside.
// Count only active frames: pausing, hiding the tab and graphics recovery wait.
const collegeAdmission=(()=>{
 let pending=null,previousFrame=null;
 const day=()=>Math.floor(clockElapsedMs/(GAME_DAY_MINUTES*REAL_MS_PER_GAME_MINUTE))+1;
 const playable=()=>frontEnd?.phase==='game'&&!document.hidden&&sh<=sw&&!renderingRecovery.blocked&&!timeControls.opened&&!gameCalendar.opened&&!clothingStore.opened&&!window.inventoryUI?.opened&&!window.gamePhone?.opened;
 const style=document.createElement('style');style.textContent='html.collegeDismissal #utilityDock{visibility:hidden}html.collegeDismissal #gameClock{pointer-events:none}';document.head.append(style);
 function clear(){pending=null;previousFrame=null;document.documentElement.classList.remove('collegeDismissal');}
 addEventListener('game:irina-reset',clear);
 document.addEventListener('visibilitychange',()=>{previousFrame=null;});
 addEventListener('blur',()=>{previousFrame=null;});
 document.addEventListener('webglcontextlost',()=>{previousFrame=null;},true);
 return {
  begin(ms,outfit){
   if(!irinaAttendance.dismiss(ms,outfit))return false;
   pending={day:day(),remaining:irinaDialogue.uniform.ms+350};previousFrame=null;
   resetInput();cancelInteraction();closeDoorChoices();window.inventoryUI?.close();window.gamePhone?.close();
   document.documentElement.classList.add('collegeDismissal');return true;
  },
  update(now){
   if(!pending)return false;
   if(pending.day!==day()||currentLocation!=='college1'){clear();return false;}
   if(!playable()){previousFrame=null;return false;}
   if(previousFrame!==null)pending.remaining-=Math.max(0,Math.min(250,now-previousFrame));previousFrame=now;
   if(pending.remaining<=0){clear();resetInput();exitCollegeInterior(true,()=>showNotice(irinaAttendance.restriction(),6500));}
   return true;
  },
  waitForSpeech(remaining){if(pending)pending.remaining=Math.max(pending.remaining,remaining+350);},
  speechEnded(){if(pending)pending.remaining=Math.min(pending.remaining,350);},
  suspend(){previousFrame=null;},
  hold(now){
   if(!this.update(now))return false;
   if(sceneLoading.active)return true;
   resetInput();clockFrame=null;playerSprint.update(0,false,false);
   activeWorld.irina?.update(clockElapsedMs,{x:C.position.x,z:C.position.z,feet:feetY},false);
   frontEnd?.updateStory();updateInteraction(now);R.render(activeWorld.scene,C);return true;
  },
  leave(id){if(id!=='college1')clear();},
  get pending(){return !!pending&&pending.day===day()&&currentLocation==='college1';}
 };
})();
window.collegeAdmission=collegeAdmission;

function buildIrinaDuty(scene){
 const model=applyFemaleMotion(buildClassroomCharacter(irinaAsset,IRINA.id,irinaAsset.joints[0][2][1],IRINA.stride),irinaAsset,'irina');
 const {root}=model;scene.add(root);
 root.userData={characterId:IRINA.id,characterName:IRINA.name,role:'Дежурная',arrivalMinute:IRINA.arrivalMinute,locomotion:model.motion.style};
 const shadow=createClassroomCharacterShadow(scene),height=model.standingHeight;
 const seated={x:4.51,z:4.08,yaw:-Math.PI/2,height:.545,sitting:1,lean:.035};
 const sequence=buildClassroomSequence({x:0,z:1.8,yaw:0},IRINA.stride,height,true);
 // Use the open turnstile lane, go around the rail, then approach the free
 // side of the first chair. Neither the desk nor the second chair is crossed.
 for(const [x,z]of [[0,3.5],[.82,4.15],[.82,6.35],[5.30,6.35],[5.30,4.61],[4.51,4.61]])sequence.walk(x,z,1.12);
 sequence.turn(-Math.PI/2);
 const sitAt=sequence.duration,beforeSit=sequence.state();
 sequence.clip(1.1,t=>{const k=characterEase(t);return {...beforeSit,z:THREE.MathUtils.lerp(beforeSit.z,seated.z,k),height:THREE.MathUtils.lerp(height,seated.height,k),sitting:k,lean:.14*Math.sin(Math.PI*t)+seated.lean*k};});
 const state={phase:'off-duty',day:1,elapsed:0,waitingFor:null,lineCount:0,voicePlaying:false,lastLine:null};
 let elapsed=0,lastClock=null,lastDay=-1,audio=null,spokenUntil=0,retry=null,attention=0,resumeRequested=false;
 function clearRetry(){retry?.remove();retry=null;}
 function pauseDialogue(options={}){
  if(collegeAdmission.pending)collegeAdmission.suspend();
  audio?.pause();spokenUntil=0;state.voicePlaying=false;clearRetry();
  if(!options.discard&&!options.nextLocation&&state.lastLine==='uniform'&&collegeAdmission.pending&&audio){resumeRequested=true;return;}
  audio=null;resumeRequested=false;
 }
 function playable(){return currentLocation==='college1'&&frontEnd?.phase==='game'&&!document.hidden&&sh<=sw&&!timeControls.opened&&!gameCalendar.opened&&!clothingStore.opened&&!window.inventoryUI?.opened&&!window.gamePhone?.opened&&!renderingRecovery.blocked;}
 function play(spoken,line){
  if(audio!==spoken)return;resumeRequested=false;
  spoken.play().catch(()=>{
   if(audio!==spoken||!playable())return;
   state.voicePlaying=false;clearRetry();retry=document.createElement('button');retry.id='irina-voice-retry';retry.textContent='Включить голос Ирины';
   retry.style.cssText='position:fixed;left:50%;top:100px;transform:translateX(-50%);z-index:25;min-height:44px;padding:10px 16px;border:0;border-radius:10px;background:#20436b;color:white;font:600 15px system-ui';
   retry.onclick=()=>{if(!playable())return;play(spoken,line);};document.body.append(retry);
  });
 }
 function speak(id='late'){
  pauseDialogue({discard:true});const line=irinaDialogue[id];state.lineCount++;state.lastLine=id;spokenUntil=performance.now()+line.ms;
  showSpokenLine(line.text,line.ms+650);
  const spoken=new Audio(line.audio);audio=spoken;spoken.volume=.9;state.voicePlaying=true;
  spoken.addEventListener('playing',()=>{
   if(audio!==spoken)return;
   const remaining=Math.max(0,line.ms-spoken.currentTime*1000);clearRetry();state.voicePlaying=true;spokenUntil=performance.now()+remaining;
   if(id==='uniform')collegeAdmission.waitForSpeech(remaining);
   showSpokenLine(line.text,remaining+650);
  });
  spoken.addEventListener('ended',()=>{if(audio===spoken){audio=null;state.voicePlaying=false;clearRetry();if(id==='uniform')collegeAdmission.speechEnded();if(notice.textContent===line.text)noticeUntil=Math.max(noticeUntil,performance.now()+650);}},{once:true});
  play(spoken,line);
 }
 function update(ms,player=null,sync=false){
  const dayMs=GAME_DAY_MINUTES*REAL_MS_PER_GAME_MINUTE,day=Math.floor(ms/dayMs)+1,within=ms%dayMs;
  const scheduled=(within-IRINA.arrivalMinute*REAL_MS_PER_GAME_MINUTE)/1000;
  const delta=lastClock===null?0:Math.max(0,(ms-lastClock)/1000),seek=sync||lastClock===null||day!==lastDay||ms<lastClock||ms-lastClock>1500;
  lastClock=ms;lastDay=day;Object.assign(state,{day,waitingFor:null});
  const atEntrance=player&&Math.abs(player.feet)<.4&&player.x>=-6&&player.x<=6&&player.z>=0&&player.z<6.4;
  if(!sync&&playable()&&atEntrance&&playerClothing.equipped!=='uniform'&&collegeAdmission.begin(ms,playerClothing.equipped))speak('uniform');
  if(resumeRequested&&playable()&&audio)play(audio,irinaDialogue[state.lastLine]);
  if(scheduled<0&&!collegeAdmission.pending){root.visible=shadow.visible=false;elapsed=0;state.phase='off-duty';state.elapsed=0;pauseDialogue();return;}
  let next=seek?Math.min(scheduled,sequence.duration):Math.min(elapsed+delta,sequence.duration);
  let sample=scheduled<0&&collegeAdmission.pending?{...seated,walking:0}:sequence.sample(next,seated);
  if(!seek&&next<sitAt&&player&&Math.abs(player.feet)<.55&&Math.hypot(-player.x-sample.x,player.z-sample.z)<.58){
   next=elapsed;sample={...sequence.sample(next,seated),walking:0};state.waitingFor='player';
  }
  elapsed=next;root.visible=shadow.visible=true;root.position.set(sample.x,0,sample.z);root.rotation.y=sample.yaw;
  state.phase=scheduled<0&&collegeAdmission.pending?'working':elapsed>=sequence.duration?'working':elapsed>=sitAt?'sitting':'arriving';state.elapsed=elapsed;
  const isSeated=state.phase==='working',seconds=ms/1000;
  if(!sync&&isSeated&&playable()&&atEntrance&&!irinaAttendance.blocked(ms)&&irinaAttendance.claim(ms))speak();
  const speaking=performance.now()<spokenUntil;let target=0;
  if(isSeated&&speaking&&player){root.updateWorldMatrix(true,false);const point=root.worldToLocal(new THREE.Vector3(player.x,1.6,player.z));target=THREE.MathUtils.clamp(Math.atan2(point.x,point.z),-.65,.65);}
  attention=seek?target:THREE.MathUtils.lerp(attention,target,1-Math.exp(-Math.min(delta,.1)*5));
  const hands=isSeated?[-1,1].map((sign,i)=>({x:sign*.105,y:.811+.004*Math.sin(seconds*(i?8.1:9.3)),z:.455,flex:.04})):undefined;
  model.pose({...sample,time:seconds,typing:isSeated&&!speaking?.38:0,headPitch:speaking?.025*Math.sin(seconds*4):0,look:attention,handTargets:hands});
  shadow.position.set(sample.x,.008,sample.z);
  if(!playable()&&audio)pauseDialogue();
 }
 function blocks(x,z,feet=0){return root.visible&&Math.abs(feet)<1.7&&Math.hypot(x+root.position.x,z-root.position.z)<.30;}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseDialogue();});
 addEventListener('blur',pauseDialogue);
 addEventListener('game:irina-reset',()=>{pauseDialogue({discard:true});state.lineCount=0;state.lastLine=null;});
 document.addEventListener('webglcontextlost',()=>pauseDialogue(),true);
 root.visible=shadow.visible=false;
 return {name:IRINA.name,root,model,shadow,state,update,blocks,pauseDialogue,sequence,seated,
  schedule:{arrivalMinute:IRINA.arrivalMinute,lateAfterMinute:IRINA.lateAfterMinute,sitAt,duration:sequence.duration},
  get attendance(){return irinaAttendance.get();}};
}
