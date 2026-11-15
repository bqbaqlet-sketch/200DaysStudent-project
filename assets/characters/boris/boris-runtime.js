const BORIS=Object.freeze({id:'boris-108',characterName:'Борис',height:1.74,arrivalMinute:7*60+17,walkSpeed:1.28,stride:1.32,seat:{tableX:4.95,tableZ:15.51,side:-1}});
function fitBorisSeatedHands(model){
 const mesh=model.mesh,g=mesh.geometry,p=g.attributes.position,relaxed=p.array.slice(),affected=[];
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),ax=Math.abs(x),sign=Math.sign(x);
  if(ax<.40||y>1.12||y<.75)continue;
  const along=(ax-.465)*.606-(y-.995)*.795,blend=THREE.MathUtils.smoothstep(along,.02,.10);
  if(!blend)continue;
  // Relax the source model's downward-curled fingers into the palm plane.
  // A smooth floor avoids a crease; the cuff and walking hand stay original.
  const height=(ax-.465)*.795+(y-.995)*.606,d=height+.020;
  const lift=blend*((d+Math.sqrt(d*d+.000064))*.5-.020-height);
  relaxed[i*3]+=sign*.795*lift;relaxed[i*3+1]+=.606*lift;affected.push(i);
 }
 const normal=Float32Array.from(g.attributes.normal.array,value=>g.attributes.normal.normalized?value/127:value),temp=g.clone();
 temp.setAttribute('position',new THREE.Float32BufferAttribute(relaxed,3));temp.deleteAttribute('normal');temp.computeVertexNormals();
 for(const i of affected)for(let k=0;k<3;k++)normal[i*3+k]=temp.attributes.normal.array[i*3+k];temp.dispose();
 g.morphAttributes.position=[new THREE.Float32BufferAttribute(relaxed,3)];g.morphAttributes.normal=[new THREE.Float32BufferAttribute(normal,3)];
 mesh.material.morphTargets=mesh.material.morphNormals=true;mesh.material.needsUpdate=true;mesh.updateMorphTargets();
 return sitting=>{mesh.morphTargetInfluences[0]=characterEase(THREE.MathUtils.clamp((sitting-.72)/.28,0,1));};
}
function buildBorisModel(){
 const model=buildClassroomCharacter(borisAsset,BORIS.id,borisAsset.joints[0][2][1],BORIS.stride,undefined,{phase:.56,armSwing:.87,bodySway:.90});
 model.mesh.material.normalScale.set(.22,.22);
 model.root.scale.x=1;model.root.updateMatrixWorld(true);
 const eyes=buildFittedCharacterEyes(model,borisEyes,{id:'boris',width:borisEyes.eyeWidth,upper:borisEyes.upper,lower:borisEyes.lower,irisRadius:borisEyes.irisRadius,pupilRadius:borisEyes.pupilRadius,centerOffset:.0003,blinkPhase:.87,blinkPeriod:4.9,naturalLids:true,fadeVertical:true,corneaBulge:.00065,catchlightScale:1.2,irisColors:['#30271e','#4a3929','#28221b','#13120f'],scleraColors:['#c2b6a4','#a1927e','#7c6b58']});
 model.root.scale.x=-1;
 const poseHands=fitBorisSeatedHands(model),basePose=model.pose;let seatedAt=Infinity,attention=0;const animation={mode:'idle',closed:0,look:0};
 model.pose=state=>{
  let sample=state;
  if(state.sitting>.999&&state.time>=seatedAt){
   const t=state.time-seatedAt,cycle=((t%41)+41)%41;
   const pulse=(a,b)=>characterEase(THREE.MathUtils.clamp(Math.min((cycle-a)/.8,(b-cycle)/.8),0,1));
   const aside=pulse(8,12),nod=pulse(18,21),settle=pulse(29,35),tap=pulse(36,39);
   sample={...state,lean:.06-.014*settle,leanSide:.008*settle,torsoTurn:.015*settle,look:attention+.15*aside,headPitch:.045*nod*Math.sin((cycle-18)*Math.PI/3),
    handTargets:[{x:-.15,y:.8095,z:.275,flex:.08},{x:.15,y:.8095+tap*.003*Math.sin(t*7),z:.275,flex:.08}]};
   animation.mode=aside>.1?'look-aside':nod>.1?'attentive-nod':settle>.1?'settle':tap>.1?'finger-tap':Math.abs(attention)>.08?'notice-player':'seated-idle';
  }else animation.mode=state.walking>.05?'walk':state.grip>.05?'door':state.sitting>0?'sit-down':state.reach>.05?'pull-chair':'idle';
  poseHands(sample.sitting||0);basePose(sample);eyes.sample(state.time||0,THREE.MathUtils.clamp((sample.look||0)*1.3,-1,1));animation.closed=eyes.closed;animation.look=sample.look||0;
 };
 model.setSeatedAt=seconds=>seatedAt=seconds;model.setAttention=value=>attention=value;model.eyes=eyes;model.animation=animation;
 model.root.userData={characterId:BORIS.id,characterName:BORIS.characterName,height:BORIS.height,role:'Студент',reference:'boris/source/original.glb',walkSource:studentWalkMotion.sourceClip,locomotion:'retargeted-native-walk'};return model;
}
function buildBorisRoutine(anchor,chair,crossing,doorX,doorZ,alan){
 const model=buildBorisModel(),routine=buildStudent108Routine(anchor,chair,crossing,doorX,doorZ,{model,arrivalMinute:BORIS.arrivalMinute,walkSpeed:BORIS.walkSpeed,entranceRoute:classroom108EntranceRoute.slice(3),seatSide:-1,aisleOffset:.82,passingOffset:.27});
 model.setSeatedAt(routine.sequence.duration);const update=routine.update;let lastClock=null,attention=0;
 routine.update=(clockMs,player,sync=false)=>{
  const seek=sync||lastClock===null||clockMs<lastClock||clockMs-lastClock>1500,dt=seek?0:Math.min(.1,(clockMs-lastClock)/1000);lastClock=clockMs;let target=0;
  if(routine.state.phase==='seated'&&player&&Math.abs(player.feet)<.55){
   model.root.updateWorldMatrix(true,false);const p=model.root.worldToLocal(new THREE.Vector3(player.x,1.55,player.z));
   if(Math.hypot(p.x,p.z)<2.6&&p.z>-.2)target=THREE.MathUtils.clamp(Math.atan2(p.x,Math.max(.25,p.z)),-.4,.4);
  }
  attention=seek?target:THREE.MathUtils.lerp(attention,target,1-Math.exp(-dt*3.5));model.setAttention(attention);update(clockMs,player,sync);
 };
 return gateStudentArrivalAfter({name:BORIS.characterName,...routine,eyes:model.eyes,animation:model.animation},alan,1.2);
}
