const MASHA=Object.freeze({id:'masha-108',characterName:'Маша',height:1.68,arrivalMinute:7*60+15,walkSpeed:1.20,stride:1.01,seat:{tableX:1.55,tableZ:13.32,side:1}});
function buildMashaModel(){
 const model=applyFemaleMotion(buildClassroomCharacter(mashaAsset,MASHA.id,mashaAsset.joints[0][2][1],MASHA.stride),mashaAsset,'student');
 model.mesh.material.normalScale.set(.22,.22);
 model.root.scale.x=1;model.root.updateMatrixWorld(true);
 const eyes=buildFittedCharacterEyes(model,mashaEyes,{id:'masha',width:mashaEyes.eyeWidth,upper:mashaEyes.upper,lower:mashaEyes.lower,irisRadius:mashaEyes.irisRadius,pupilRadius:mashaEyes.pupilRadius,centerOffset:.0003,blinkPhase:2.31,blinkPeriod:5.3,naturalLids:true,fadeVertical:true,corneaBulge:.00065,catchlightScale:1.6,outerTilt:.0006,softMakeup:true,irisColors:['#30221b','#483126','#2a211b','#13120f'],scleraColors:['#c0aea0','#a18c79','#796557']});
 model.root.scale.x=-1;
 const basePose=model.pose;let seatedAt=Infinity,attention=0;const animation={mode:'idle',closed:0,look:0};
 model.pose=state=>{
  let sample=state;
  if(state.sitting>.999&&state.time>=seatedAt){
   const t=state.time-seatedAt,cycle=((t%43)+43)%43;
   const pulse=(a,b)=>characterEase(THREE.MathUtils.clamp(Math.min((cycle-a)/.85,(b-cycle)/.85),0,1));
   const aside=pulse(9,14),nod=pulse(22,25),settle=pulse(33,39);
   sample={...state,lean:.045-.012*settle,leanSide:-.007*settle,torsoTurn:-.012*settle,look:attention-.13*aside,headPitch:.030*nod*Math.sin((cycle-22)*Math.PI/3),
    handTargets:[{x:-.13,y:.809,z:.255,flex:.06},{x:.13,y:.809,z:.255,flex:.06}]};
   animation.mode=aside>.1?'look-at-valya':nod>.1?'attentive-nod':settle>.1?'settle':'seated-idle';
  }else animation.mode=state.walking>.05?'walk':state.grip>.05?'door':state.sitting>0?'sit-down':state.reach>.05?'pull-chair':'idle';
  basePose(sample);eyes.sample(state.time||0,THREE.MathUtils.clamp((sample.look||0)*1.4,-1,1));animation.closed=eyes.closed;animation.look=sample.look||0;
 };
 model.setSeatedAt=seconds=>seatedAt=seconds;model.setAttention=value=>attention=value;model.eyes=eyes;model.animation=animation;
 model.root.userData={characterId:MASHA.id,characterName:MASHA.characterName,height:MASHA.height,role:'Студентка',reference:'masha/source/original.glb',locomotion:model.motion.style};return model;
}
function buildMashaRoutine(anchor,chair,crossing,doorX,doorZ){
 const model=buildMashaModel(),routine=buildStudent108Routine(anchor,chair,crossing,doorX,doorZ,{model,arrivalMinute:MASHA.arrivalMinute,walkSpeed:MASHA.walkSpeed,entranceRoute:classroom108EntranceRoute.slice(3),seatSide:1,aisleOffset:.78,passingOffset:.285});
 model.setSeatedAt(routine.sequence.duration);const update=routine.update;let lastClock=null,attention=0;
 routine.update=(clockMs,player,sync=false)=>{
  const dt=lastClock===null||sync||clockMs<lastClock?0:Math.min(.1,(clockMs-lastClock)/1000);lastClock=clockMs;let target=0;
  if(routine.state.phase==='seated'&&player&&Math.abs(player.feet)<.55){
   model.root.updateWorldMatrix(true,false);const p=model.root.worldToLocal(new THREE.Vector3(player.x,1.50,player.z));
   if(Math.hypot(p.x,p.z)<2.6&&p.z>-.2)target=THREE.MathUtils.clamp(Math.atan2(p.x,Math.max(.25,p.z)),-.4,.4);
  }
  attention=sync?target:THREE.MathUtils.lerp(attention,target,1-Math.exp(-dt*3.5));model.setAttention(attention);update(clockMs,player,sync);
 };
 return {name:MASHA.characterName,...routine,eyes:model.eyes,animation:model.animation};
}
