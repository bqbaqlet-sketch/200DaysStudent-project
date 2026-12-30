const KIRA=Object.freeze({id:'kira-108',characterName:'Кира',walkSpeed:1.20,stride:1.04,afterMishaSeconds:1.2,seat:{tableX:6.65,tableZ:13.32,side:1}});
function buildKiraModel(){
 const model=applyFemaleMotion(buildClassroomCharacter(kiraAsset,KIRA.id,kiraAsset.joints[0][2][1],KIRA.stride),kiraAsset,'student');
 model.mesh.material.normalScale.set(.45,.45);
 model.root.scale.x=1;model.root.updateMatrixWorld(true);
 const eyes=buildFittedCharacterEyes(model,kiraEyes,{id:'kira',width:kiraEyes.eyeWidth,upper:kiraEyes.upper,lower:kiraEyes.lower,irisRadius:kiraEyes.irisRadius,pupilRadius:kiraEyes.pupilRadius,centerOffset:.0007,blinkPhase:2.11,blinkPeriod:4.6,naturalLids:true,corneaBulge:.0011,catchlightScale:2.3,irisColors:['#3e2d1b','#57422a','#352d21','#171e17'],scleraColors:['#e2d8c9','#c9baa5','#9a8570']});
 model.root.scale.x=-1;
 const basePose=model.pose;let seatedAt=Infinity,attention=0;
 const animation={mode:'idle',closed:0,look:0};
 model.pose=state=>{
  let sample=state;
  if(state.sitting>.999&&state.time>=seatedAt){
   const t=state.time-seatedAt,cycle=((t%30)+30)%30;
   const pulse=(a,b)=>characterEase(THREE.MathUtils.clamp(Math.min((cycle-a)/.8,(b-cycle)/.8),0,1));
   const aside=pulse(7,11),nod=pulse(15,17),settle=pulse(22,26);
   sample={...state,lean:.055-settle*.014,leanSide:.009*settle,torsoTurn:.018*settle,
    look:attention-.17*aside,headPitch:.035*nod*Math.sin((cycle-15)*Math.PI/2),
    handTargets:[{x:-.135,y:.79,z:.26,flex:.05},{x:.135,y:.79,z:.26,flex:.05}]};
   animation.mode=aside>.1?'look-at-misha':nod>.1?'attentive-nod':settle>.1?'settle':'seated-idle';
  }else animation.mode=state.walking>.05?'walk':state.grip>.05?'door':state.sitting>0?'sit-down':state.reach>.05?'pull-chair':'idle';
  basePose(sample);eyes.sample(state.time||0,THREE.MathUtils.clamp((sample.look||0)*1.4,-1,1));animation.closed=eyes.closed;animation.look=sample.look||0;
 };
 model.setSeatedAt=seconds=>seatedAt=seconds;model.setAttention=value=>attention=value;model.eyes=eyes;model.animation=animation;
 model.root.userData={characterId:KIRA.id,characterName:KIRA.characterName,role:'Студентка',reference:'kira/reference.jpg',locomotion:model.motion.style};
 return model;
}
function buildKiraRoutine(anchor,chair,crossing,doorX,doorZ,misha){
 const model=buildKiraModel();
 // A nominal time is only used to reconstruct an unobserved morning on a time seek.
 // During play the start is released by Misha's actual seating, including any wait.
 const nominalStart=misha.arrivalMinute*REAL_MS_PER_GAME_MINUTE+misha.sequence.duration*1000+KIRA.afterMishaSeconds*1000;
 const routine=buildStudent108Routine(anchor,chair,crossing,doorX,doorZ,{model,arrivalMinute:nominalStart/REAL_MS_PER_GAME_MINUTE,walkSpeed:KIRA.walkSpeed,entranceRoute:classroom108EntranceRoute.slice(3),seatSide:1,aisleOffset:.82,passingOffset:.285});
 model.setSeatedAt(routine.sequence.duration);
 const update=routine.update,dependency={characterId:'misha-108',phase:'seated',releasedAt:null,day:-1};
 let lastClock=null,day=-1,attention=0;
 routine.update=(clockMs,player,sync=false)=>{
  const dayMs=GAME_DAY_MINUTES*REAL_MS_PER_GAME_MINUTE,currentDay=Math.floor(clockMs/dayMs),dayBase=currentDay*dayMs;
  const reset=day!==currentDay||lastClock===null||clockMs<lastClock,seek=reset||sync||clockMs-lastClock>1500;
  if(reset){dependency.releasedAt=null;dependency.day=currentDay;day=currentDay;attention=0;}
  const dt=lastClock===null||seek?0:Math.min(.1,(clockMs-lastClock)/1000);lastClock=clockMs;
  if(misha.root.userData.sick108)dependency.releasedAt=dayBase+nominalStart;
  if(dependency.releasedAt===null&&misha.state.phase==='seated')dependency.releasedAt=seek?dayBase+nominalStart:clockMs+KIRA.afterMishaSeconds*1000;
  const waiting=dependency.releasedAt===null||clockMs<dependency.releasedAt;
  const virtualClock=dayBase+nominalStart+(waiting?-1:clockMs-dependency.releasedAt);
  let target=0;
  if(routine.state.phase==='seated'&&player&&Math.abs(player.feet)<.55){
   model.root.updateWorldMatrix(true,false);const p=model.root.worldToLocal(new THREE.Vector3(player.x,1.55,player.z));
   if(Math.hypot(p.x,p.z)<2.6&&p.z>-.2)target=THREE.MathUtils.clamp(Math.atan2(p.x,Math.max(.25,p.z)),-.38,.38);
  }
  attention=seek?target:THREE.MathUtils.lerp(attention,target,1-Math.exp(-dt*3.5));model.setAttention(attention);
  update(virtualClock,player,waiting||seek);
  if(waiting){routine.state.waitingFor='misha-108';model.root.userData.waitingFor='misha-108';}
 };
 return {name:KIRA.characterName,...routine,dependency,eyes:model.eyes,animation:model.animation};
}
