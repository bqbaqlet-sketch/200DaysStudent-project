const KSYUSHA=Object.freeze({id:'ksyusha-108',characterName:'Ксюша',arrivalMinute:7*60+46,walkSpeed:1.22,stride:1.02,seat:{tableX:4.95,tableZ:13.32,side:-1}});
function buildKsyushaGlasses(model){
 const group=new THREE.Group();group.name='ksyusha-reference-glasses';
 model.names.head.add(group);
 const metal=new THREE.MeshStandardMaterial({color:0xa79a8a,metalness:.65,roughness:.33});
 function wire(points,radius=.0008){
  const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,48,radius,6,false),metal);
  mesh.name='ksyusha-glasses-frame';group.add(mesh);
 }
 for(const sign of [-1,1]){
  const points=[];for(let i=0;i<=40;i++){
   const a=i/40*Math.PI*2,x=Math.cos(a)*.028,y=Math.sin(a)*.014+sign*x*.075;
   points.push([sign*.035+x,1.544+y,.125-.40*Math.abs(x)**1.25]);
  }wire(points,.0008);
  wire([[sign*.061,1.548,.117],[sign*.074,1.548,.097],[sign*.082,1.542,.024]],.00075);
 }
 wire([[-.007,1.547,.124],[0,1.550,.127],[.007,1.547,.124]],.0007);
 group.position.copy(model.names.head.worldToLocal(new THREE.Vector3(0,0,0)));
 group.quaternion.copy(model.names.head.getWorldQuaternion(new THREE.Quaternion()).invert());
 return group;
}
function buildKsyushaModel(){
 const model=applyFemaleMotion(buildClassroomCharacter(ksyushaAsset,KSYUSHA.id,ksyushaAsset.joints[0][2][1],KSYUSHA.stride),ksyushaAsset,'student');
 model.mesh.material.normalScale.set(.26,.26);
 model.root.scale.x=1;model.root.updateMatrixWorld(true);
 const eyes=buildFittedCharacterEyes(model,ksyushaEyes,{id:'ksyusha',width:ksyushaEyes.eyeWidth,upper:ksyushaEyes.upper,lower:ksyushaEyes.lower,irisRadius:ksyushaEyes.irisRadius,pupilRadius:ksyushaEyes.pupilRadius,centerOffset:.0005,blinkPhase:.73,blinkPeriod:4.9,naturalLids:true,fadeVertical:true,corneaBulge:.00085,catchlightScale:1.9,irisColors:['#352a20','#564331','#30291f','#171b16'],scleraColors:['#dfd5c7','#c8b9a6','#998778']});
 const glasses=buildKsyushaGlasses(model);model.root.scale.x=-1;
 const basePose=model.pose;let seatedAt=Infinity,attention=0;const animation={mode:'idle',closed:0,look:0};
 model.pose=state=>{
  let sample=state;
  if(state.sitting>.999&&state.time>=seatedAt){
   const t=state.time-seatedAt,cycle=((t%34)+34)%34;
   const pulse=(a,b)=>characterEase(THREE.MathUtils.clamp(Math.min((cycle-a)/.85,(b-cycle)/.85),0,1));
   const aside=pulse(8,12),nod=pulse(17,20),settle=pulse(26,30);
   sample={...state,lean:.048-.015*settle,leanSide:.008*settle,torsoTurn:.012*settle,look:attention+.14*aside,headPitch:.033*nod*Math.sin((cycle-17)*Math.PI/3),
    handTargets:[{x:-.13,y:.79,z:.255,flex:.06},{x:.13,y:.79,z:.255,flex:.06}]};
   animation.mode=aside>.1?'look-aside':nod>.1?'attentive-nod':settle>.1?'settle':'seated-idle';
  }else animation.mode=state.walking>.05?'walk':state.grip>.05?'door':state.sitting>0?'sit-down':state.reach>.05?'pull-chair':'idle';
  basePose(sample);eyes.sample(state.time||0,THREE.MathUtils.clamp((sample.look||0)*1.4,-1,1));animation.closed=eyes.closed;animation.look=sample.look||0;
 };
 model.setSeatedAt=seconds=>seatedAt=seconds;model.setAttention=value=>attention=value;model.eyes=eyes;model.glasses=glasses;model.animation=animation;
 model.root.userData={characterId:KSYUSHA.id,characterName:KSYUSHA.characterName,role:'Студентка',reference:'ksyusha/reference.jpg',locomotion:model.motion.style};return model;
}
function buildKsyushaRoutine(anchor,chair,crossing,doorX,doorZ){
 const model=buildKsyushaModel(),routine=buildStudent108Routine(anchor,chair,crossing,doorX,doorZ,{model,arrivalMinute:KSYUSHA.arrivalMinute,walkSpeed:KSYUSHA.walkSpeed,entranceRoute:classroom108EntranceRoute.slice(3),seatSide:1,aisleOffset:.82,passingOffset:.285});
 model.setSeatedAt(routine.sequence.duration);const update=routine.update;let lastClock=null,attention=0;
 routine.update=(clockMs,player,sync=false)=>{
  const dt=lastClock===null||sync||clockMs<lastClock?0:Math.min(.1,(clockMs-lastClock)/1000);lastClock=clockMs;let target=0;
  if(routine.state.phase==='seated'&&player&&Math.abs(player.feet)<.55){
   model.root.updateWorldMatrix(true,false);const p=model.root.worldToLocal(new THREE.Vector3(player.x,1.55,player.z));
   if(Math.hypot(p.x,p.z)<2.6&&p.z>-.2)target=THREE.MathUtils.clamp(Math.atan2(p.x,Math.max(.25,p.z)),-.4,.4);
  }
  attention=sync?target:THREE.MathUtils.lerp(attention,target,1-Math.exp(-dt*3.5));model.setAttention(attention);update(clockMs,player,sync);
 };
 return {name:KSYUSHA.characterName,...routine,eyes:model.eyes,animation:model.animation};
}
