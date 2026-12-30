const EVA=Object.freeze({id:'eva-108',characterName:'Ева',height:1.67,afterKsyushaSeconds:2.2,walkSpeed:1.20,stride:1.01,seat:{tableX:4.95,tableZ:13.32,side:1}});
function buildEvaModel(){
 const model=applyFemaleMotion(buildClassroomCharacter(evaAsset,EVA.id,evaAsset.joints[0][2][1],EVA.stride),evaAsset,'student');
 model.mesh.material.normalScale.set(.18,.18);
 model.root.scale.x=1;model.root.updateMatrixWorld(true);
 const eyes=buildFittedCharacterEyes(model,evaEyes,{id:'eva',width:evaEyes.eyeWidth,upper:evaEyes.upper,lower:evaEyes.lower,irisRadius:evaEyes.irisRadius,pupilRadius:evaEyes.pupilRadius,centerOffset:.0003,blinkPhase:1.11,blinkPeriod:5.05,naturalLids:true,fadeVertical:true,corneaBulge:.00065,catchlightScale:1.6,outerTilt:.0006,softMakeup:true,irisColors:['#30221b','#483126','#2a211b','#13120f'],scleraColors:['#c0aea0','#a18c79','#796557']});
 model.root.scale.x=-1;
 const basePose=model.pose;let seatedAt=Infinity,attention=0;const animation={mode:'idle',closed:0,look:0};
 model.pose=state=>{
  let sample=state;
  if(state.sitting>.999&&state.time>=seatedAt){
   const t=state.time-seatedAt,cycle=((t%39)+39)%39;
   const pulse=(a,b)=>characterEase(THREE.MathUtils.clamp(Math.min((cycle-a)/.85,(b-cycle)/.85),0,1));
   const aside=pulse(8,13),nod=pulse(18,21),settle=pulse(28,34);
   sample={...state,lean:.045-.012*settle,leanSide:-.007*settle,torsoTurn:-.012*settle,look:attention-.13*aside,headPitch:.030*nod*Math.sin((cycle-18)*Math.PI/3),
    handTargets:[{x:-.13,y:.782,z:.255,flex:.06},{x:.13,y:.782,z:.255,flex:.06}]};
   animation.mode=aside>.1?'look-at-ksyusha':nod>.1?'attentive-nod':settle>.1?'settle':'seated-idle';
  }else animation.mode=state.walking>.05?'walk':state.grip>.05?'door':state.sitting>0?'sit-down':state.reach>.05?'pull-chair':'idle';
  basePose(sample);eyes.sample(state.time||0,THREE.MathUtils.clamp((sample.look||0)*1.4,-1,1));animation.closed=eyes.closed;animation.look=sample.look||0;
 };
 model.setSeatedAt=seconds=>seatedAt=seconds;model.setAttention=value=>attention=value;model.eyes=eyes;model.animation=animation;
 model.root.userData={characterId:EVA.id,characterName:EVA.characterName,height:EVA.height,role:'Студентка',reference:'eva/source/original.glb',locomotion:model.motion.style};return model;
}
function buildEvaRoutine(anchor,chair,crossing,doorX,doorZ,ksyusha){
 const model=buildEvaModel();
 // A nominal time is only used to reconstruct an unobserved morning on a time seek.
 // During play the start is released by Ksyusha's actual seating, including any wait.
 const nominalStart=ksyusha.arrivalMinute*REAL_MS_PER_GAME_MINUTE+ksyusha.sequence.duration*1000+EVA.afterKsyushaSeconds*1000;
 const routine=buildStudent108Routine(anchor,chair,crossing,doorX,doorZ,{model,arrivalMinute:nominalStart/REAL_MS_PER_GAME_MINUTE,walkSpeed:EVA.walkSpeed,entranceRoute:classroom108EntranceRoute.slice(3),seatSide:1,aisleOffset:.80,passingOffset:.285});
 model.setSeatedAt(routine.sequence.duration);
 const update=routine.update,dependency={characterId:'ksyusha-108',phase:'seated',releasedAt:null,day:-1};
 let lastClock=null,day=-1,attention=0;
 routine.update=(clockMs,player,sync=false)=>{
  const dayMs=GAME_DAY_MINUTES*REAL_MS_PER_GAME_MINUTE,currentDay=Math.floor(clockMs/dayMs),dayBase=currentDay*dayMs;
  const reset=day!==currentDay||lastClock===null||clockMs<lastClock,seek=reset||sync||clockMs-lastClock>1500;
  if(reset){dependency.releasedAt=null;dependency.day=currentDay;day=currentDay;attention=0;}
  const dt=lastClock===null||seek?0:Math.min(.1,(clockMs-lastClock)/1000);lastClock=clockMs;
  if(ksyusha.root.userData.sick108)dependency.releasedAt=dayBase+nominalStart;
  if(dependency.releasedAt===null&&ksyusha.state.phase==='seated')dependency.releasedAt=seek?dayBase+nominalStart:clockMs+EVA.afterKsyushaSeconds*1000;
  const waiting=dependency.releasedAt===null||clockMs<dependency.releasedAt;
  const virtualClock=dayBase+nominalStart+(waiting?-1:clockMs-dependency.releasedAt);
  let target=0;
  if(routine.state.phase==='seated'&&player&&Math.abs(player.feet)<.55){
   model.root.updateWorldMatrix(true,false);const p=model.root.worldToLocal(new THREE.Vector3(player.x,1.55,player.z));
   if(Math.hypot(p.x,p.z)<2.6&&p.z>-.2)target=THREE.MathUtils.clamp(Math.atan2(p.x,Math.max(.25,p.z)),-.38,.38);
  }
  attention=seek?target:THREE.MathUtils.lerp(attention,target,1-Math.exp(-dt*3.5));model.setAttention(attention);
  update(virtualClock,player,waiting||seek);
  if(waiting){routine.state.waitingFor='ksyusha-108';model.root.userData.waitingFor='ksyusha-108';}
 };
 return {name:EVA.characterName,...routine,dependency,eyes:model.eyes,animation:model.animation};
}
