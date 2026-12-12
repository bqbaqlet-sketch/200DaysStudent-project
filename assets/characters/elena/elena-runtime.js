const ELENA=Object.freeze({id:'elena-110',characterName:'Елена',height:1.69,role:'Куратор',subject:'Дизайнерское обучение',room:'110',arrivalMinute:7*60+8,walkSpeed:1.18,stride:1.00});
function buildElenaModel(){
 const model=applyFemaleMotion(buildClassroomCharacter(elenaAsset,ELENA.id,elenaAsset.joints[0][2][1],ELENA.stride),elenaAsset,'irina');
 model.mesh.material.normalScale.set(.22,.22);
 model.root.scale.x=1;model.root.updateMatrixWorld(true);
 const eyes=buildFittedCharacterEyes(model,elenaEyes,{id:'elena',width:elenaEyes.eyeWidth,upper:elenaEyes.upper,lower:elenaEyes.lower,irisRadius:elenaEyes.irisRadius,pupilRadius:elenaEyes.pupilRadius,centerOffset:.0003,blinkPhase:1.67,blinkPeriod:5.7,naturalLids:true,fadeVertical:true,corneaBulge:.00065,catchlightScale:1.4,outerTilt:.0004,softMakeup:true,irisColors:['#392a20','#564032','#2f241c','#17130f'],scleraColors:['#c3b4a6','#aa9988','#837262']});
 model.root.scale.x=-1;
 const basePose=model.pose;let seatedAt=Infinity,attention=0;const animation={mode:'idle',closed:0,look:0};
 model.pose=state=>{
  let sample=state;
  if(state.sitting>.999&&state.time>=seatedAt){
   const cycle=((state.time-seatedAt)%47+47)%47;
   const pulse=(a,b)=>characterEase(THREE.MathUtils.clamp(Math.min((cycle-a)/.9,(b-cycle)/.9),0,1));
   const aside=pulse(10,16),nod=pulse(26,29),settle=pulse(37,43);
   sample={...state,lean:.045-.012*settle,leanSide:.006*settle,torsoTurn:.018*aside,look:attention+.15*aside,headPitch:.022*nod*Math.sin((cycle-26)*Math.PI/3),
    handTargets:[{x:-.15,y:.815,z:.39,flex:.04},{x:.15,y:.815,z:.39,flex:.04}]};
   animation.mode=aside>.1?'look-at-colleagues':nod>.1?'attentive-nod':settle>.1?'settle':'seated-idle';
  }else animation.mode=state.walking>.05?'walk':state.grip>.05?'door':state.sitting>0?'sit-down':state.reach>.05?'pull-chair':'idle';
  basePose(sample);eyes.sample(state.time||0,THREE.MathUtils.clamp((sample.look||0)*1.4,-1,1));animation.closed=eyes.closed;animation.look=sample.look||0;
 };
 model.setSeatedAt=seconds=>seatedAt=seconds;model.setAttention=value=>attention=value;model.eyes=eyes;model.animation=animation;
 model.root.userData={characterId:ELENA.id,characterName:ELENA.characterName,height:ELENA.height,role:ELENA.role,subject:ELENA.subject,room:ELENA.room,reference:'elena/source/original.glb',locomotion:model.motion.style};return model;
}
function buildElena110Routine(anchor,chair,crossing){
 return buildStaff110Routine(anchor,chair,crossing,ELENA,buildElenaModel());
}
function buildStaff110Routine(anchor,chair,crossing,teacher,model){
 const {standingHeight,cycleLength}=model;
 anchor.updateMatrix();const fromPlan=anchor.matrix.clone().invert();
 const narrowRow=teacher.aisleOffset<0;
 const entrance=[[.55,.68],[.55,3.48],[.85,4.28],[.85,8.975]].map(([x,z])=>new THREE.Vector3(-x,0,z).applyMatrix4(fromPlan));
 const first=entrance[0],second=entrance[1],seatX=chair.position.x,chairHome=chair.position.z,restZ=chairHome-.058;
 const sequence=buildClassroomSequence({x:first.x,z:first.z,yaw:Math.atan2(second.x-first.x,second.z-first.z),chairPosition:chairHome},cycleLength,standingHeight,true);
 const {clip,state,turn,setPosition,walkRoute}=sequence,ease=characterEase,mix=THREE.MathUtils.lerp;
 walkRoute([...entrance.slice(1).map(p=>[p.x,p.z]),[-.82,-1.10]],teacher.walkSpeed,.22);
 const directorGateAt=sequence.duration;sequence.walk(0,-.94,teacher.walkSpeed);turn(0);
 const queueAt=sequence.duration-.45,handle=state();
 clip(.34,t=>({...handle,grip:ease(t),lean:.08*ease(t)}));const openAt=sequence.duration;
 clip(classroomDoorSwingSeconds+.05,t=>({...handle,grip:1-ease(t),lean:.08*(1-ease(t))}));
 const enterAt=sequence.duration;sequence.walk(0,1.14,teacher.walkSpeed);const clearAt=sequence.duration;
 // Approach along the front aisle, clear of both end chairs and seated colleagues.
 const aisleX=seatX+(teacher.aisleOffset??.535),pulledZ=chairHome-(narrowRow?.57:.43);
 walkRoute(aisleX<.25?[[aisleX,1.39]]:[[.25,1.39],[aisleX,1.39]],teacher.walkSpeed,.18);
 if(narrowRow){
  // Between two adjacent chairs, take a short step back with the backrest,
  // then turn into the gap between the seat and the table.
  turn(0);sequence.walk(aisleX,1.61,.78);
  const pull=state();
  clip(1.32,t=>{
   const k=ease(THREE.MathUtils.clamp((t-.18)/.62,0,1)),reach=ease(Math.min(1,t/.18,(1-t)/.20));
   const z=pull.z-.35*k,chairPosition=mix(chairHome,pulledZ,k);
   return {...pull,z,chairPosition,reach,lean:.21*reach,look:-.16*reach,headPitch:.23*reach,
    handTargets:[{x:aisleX-seatX+.135,y:.916,z:chairPosition-z-.26,weight:reach,flex:.17},null]};
  });
  setPosition({chairPosition:pulledZ,z:pull.z-.35});
  walkRoute([[aisleX,1.68],[seatX,2.05]],.78,.12);turn(0);
 }else{
  turn(-Math.PI/2);
  const pull=state();clip(.92,t=>({...pull,chairPosition:mix(chairHome,pulledZ,ease(Math.max(0,(t-.17)/.83))),reach:.62*Math.sin(Math.PI*t),lean:.20*Math.sin(Math.PI*t)}));
  setPosition({chairPosition:pulledZ});sequence.walk(aisleX,2.05,.96);sequence.walk(seatX,2.05,.88);turn(0);
 }
 const sitAt=sequence.duration,sit=state(),sitZ=pulledZ+.018;
 clip(1.16,t=>{const k=ease(t);return {...sit,z:mix(sit.z,sitZ,k),height:mix(standingHeight,.54,k),sitting:k,lean:.25*Math.sin(Math.PI*t)+.045*k}});
 const seated={...sit,z:restZ,chairPosition:restZ-.018,height:.54,sitting:1,lean:.045};
 clip(.78,t=>({...seated,z:mix(sitZ,restZ,ease(t)),chairPosition:mix(pulledZ,seated.chairPosition,ease(t))}));
 model.setSeatedAt(sequence.duration);
 const routine=buildScheduledClassroomRoutine({anchor,model,chair,chairAxis:'z',crossing,arrivalMinute:teacher.arrivalMinute,sequence,seated,openAt,enterAt,clearAt,sitAt,queueAt,gripDoor:true});
 const update=routine.update;let lastClock=null,attention=0,waitOffsetMs=0,routineDay=-1;
 routine.update=(clockMs,player,sync=false)=>{
  const day=Math.floor(clockMs/(GAME_DAY_MINUTES*REAL_MS_PER_GAME_MINUTE));
  const seek=sync||lastClock===null||day!==routineDay||clockMs<lastClock||clockMs-lastClock>1500;
  const delta=seek?0:(clockMs-lastClock)/1000,dt=Math.min(.1,delta);lastClock=clockMs;routineDay=day;if(seek)waitOffsetMs=0;
  // Larisa's existing patrol follows the clock. Wait to one side before the
  // door during her departure/return, including arrivals delayed by the player.
  const minute=(clockMs/REAL_MS_PER_GAME_MINUTE)%GAME_DAY_MINUTES,hour=Math.floor(minute/60),withinHour=minute%60;
  const directorPassing=hour%2===0?(withinHour<8||withinHour>=52):withinHour>=55||withinHour<1;
  let yielding=false;
  if(!seek&&directorPassing&&routine.root.visible&&routine.state.elapsed<=directorGateAt+.001&&routine.state.elapsed+delta>=directorGateAt){
   waitOffsetMs+=Math.max(0,delta-Math.max(0,directorGateAt-routine.state.elapsed))*1000;yielding=true;
  }
  let target=0;
  if(routine.state.phase==='seated'&&player&&Math.abs(player.feet)<.55){
   model.root.updateWorldMatrix(true,false);const p=model.root.worldToLocal(new THREE.Vector3(player.x,1.50,player.z));
   if(Math.hypot(p.x,p.z)<2.6&&p.z>-.2)target=THREE.MathUtils.clamp(Math.atan2(p.x,Math.max(.25,p.z)),-.35,.35);
  }
  attention=seek?target:mix(attention,target,1-Math.exp(-dt*3.5));model.setAttention(attention);update(clockMs-waitOffsetMs,player,sync);
  if(yielding){
   routine.state.waitingFor='director-110';routine.root.userData.waitingFor='director-110';
   model.pose({...sequence.sample(routine.state.elapsed,seated),walking:0,look:-.12,time:(minute-teacher.arrivalMinute)*REAL_MS_PER_GAME_MINUTE/1000});
  }
 };
 routine.schedule.directorGateAt=directorGateAt;
 return {...routine,name:teacher.characterName,role:teacher.role,subject:teacher.subject,room:teacher.room,eyes:model.eyes,animation:model.animation};
}
