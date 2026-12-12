// The FBX clips supply motion local to the actor. The authored routes still
// drive scene position, timing, and world-space foot contacts.
const decodedFemaleClips=new WeakMap();
function sampleFemaleClip(clip,progress,mirror=false){
 if(!decodedFemaleClips.has(clip))decodedFemaleClips.set(clip,new Float32Array(Uint8Array.from(atob(clip.samples),c=>c.charCodeAt(0)).buffer));
 const values=decodedFemaleClips.get(clip),at=progress*clip.frames;
 const i=Math.min(clip.frames-1,Math.floor(at)),a=i*clip.channels,b=a+clip.channels,f=at-i;
 return {
  value:k=>THREE.MathUtils.lerp(values[a+k],values[b+k],f),
  rotation:k=>{
   const rotation=new THREE.Quaternion().fromArray(values,a+k).slerp(new THREE.Quaternion().fromArray(values,b+k),f);
   return mirror?rotation.set(rotation.x,-rotation.y,-rotation.z,rotation.w):rotation;
  }
 };
}
const FEMALE_MOTION_PROFILES=Object.freeze({
 student:{sway:.59,body:.53,arm:.87,lift:.077,width:.93,idle:.004},
 mom:{sway:.48,body:.44,arm:.74,lift:.070,width:.99,idle:.003},
 irina:{sway:.46,body:.42,arm:.72,lift:.065,width:.97,idle:.0025},
 larisa:{sway:.44,body:.40,arm:.68,lift:.064,width:.98,idle:.0025}
});
function createFemaleMotion(model,asset,profileId='student'){
 const weights=model.mesh.geometry.attributes.skinWeight;
 // Three r128's CPU boneTransform reads byte attributes without applying the
 // normalized flag. Use the same float weights for CPU and GPU skinning.
 if(weights.normalized)model.mesh.geometry.setAttribute('skinWeight',new THREE.Float32BufferAttribute(Float32Array.from(weights.array,v=>v/255),4));
 const profile={...FEMALE_MOTION_PROFILES[profileId]},basePose=model.pose,{root,names}=model,hips=names.hips;
 const limbs=['L','R'].map((side,i)=>({sign:i?1:-1,thigh:names['thigh'+side],shin:names['shin'+side],foot:names['foot'+side],arm:names['arm'+side],elbow:names['elbow'+side],hand:names['hand'+side],ankle:new THREE.Vector3(...asset.joints.find(j=>j[0]==='foot'+side)[2]),contact:null,contactTurn:null,stance:false}));
 const clamp=THREE.MathUtils.clamp,mix=THREE.MathUtils.lerp;
 let priorGait=null,previousRoot=null,previousPelvis=null,previousSeconds=null,previousWalking=0,previousYaw=null;
 function solve(upperOffset,lowerOffset,target,pole){
  const upper=upperOffset.length(),lower=lowerOffset.length(),distance=clamp(target.length(),Math.abs(upper-lower)+.0002,upper+lower-.0002),direction=target.normalize();
  pole.addScaledVector(direction,-pole.dot(direction)).normalize();const along=(upper*upper+distance*distance-lower*lower)/(2*distance);
  const upperVector=direction.clone().multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,upper*upper-along*along))),lowerVector=direction.multiplyScalar(distance).sub(upperVector);
  const a=new THREE.Quaternion().setFromUnitVectors(upperOffset.clone().normalize(),upperVector.normalize());
  const b=new THREE.Quaternion().setFromUnitVectors(lowerOffset.clone().normalize(),lowerVector.normalize().applyQuaternion(a.clone().invert()));return {a,b};
 }
 function pose(sample){
  const sitting=clamp(sample.sitting||0,0,1),sleeping=sample.sleeping||sample.bedRest||0,walking=clamp((sample.walking||0)*(1-sitting),0,1),gait=sample.gait||0,t=sample.time||0;
  const frameSeconds=previousSeconds===null?0:t-previousSeconds;
  // Explicit grips have already been converted from world space by the caller;
  // keep that root frame while carrying or reaching for an authored object.
  if(previousYaw!==null&&previousWalking>.5&&walking>.5&&frameSeconds>0&&frameSeconds<.15&&!sample.turning&&!sample.handTargets&&!(sample.grip>.01)){
   const turn=Math.atan2(Math.sin(root.rotation.y-previousYaw),Math.cos(root.rotation.y-previousYaw));root.rotation.y=previousYaw+clamp(turn,-6*frameSeconds,6*frameSeconds);
  }
  hips.quaternion.identity();basePose(sample);
  // Bed poses and precise gestures retain their existing authored motion.
  if(sleeping>.01){priorGait=null;previousRoot=null;previousPelvis=null;previousSeconds=null;previousWalking=0;previousYaw=null;for(const l of limbs){l.contact=null;l.stance=false;}return;}
  root.updateWorldMatrix(true,true);
  const palms=limbs.map(l=>l.hand.getWorldQuaternion(new THREE.Quaternion()));
  const handPoints=limbs.map((l,i)=>sample.handTargets?.[i]||(i===1&&sample.gripTarget?{x:sample.gripTarget.x,y:sample.gripTarget.y+.014,z:sample.gripTarget.z-.078,flex:-.10,weight:sample.grip||0}:null));
  const walkClip=femaleMotionClips.walk,turnClip=femaleMotionClips.turn;
  const capture=walking>.01?sampleFemaleClip(walkClip,((gait+walkClip.phase)%1+1)%1):null;
  const turn=sample.turning;
  const mirrored=turn&&Math.sign(turn.delta)===Math.sign(root.scale.x);
  const pivot=turn&&sampleFemaleClip(turnClip,turn.progress,mirrored);
  const turnWeight=turn?characterEase(Math.min(turn.progress/.19,(1-turn.progress)/.19))*
   mix(.40,1,clamp((Math.abs(turn.delta)-.6)/2.5,0,1)):0;
  if(pivot){
   const sign=mirrored?-1:1;
   hips.position.x+=sign*pivot.value(0)*turnWeight*.46;
   hips.position.y+=pivot.value(1)*turnWeight*.52;
   hips.quaternion.slerp(pivot.rotation(2),turnWeight*.75);
   names.body.quaternion.slerp(pivot.rotation(6),turnWeight*.62);
  }else if(capture){
   hips.position.x=capture.value(0)*profile.sway*walking;
   hips.position.y+=capture.value(1)*.68*walking;
   hips.quaternion.slerp(capture.rotation(2),profile.body*walking);
   names.body.quaternion.slerp(capture.rotation(6),profile.body*walking);
   names.head.rotation.z-=hips.rotation.z*.3;
  }else if(!sample.turning){
   const quiet=1-clamp(Math.max(sample.reach||0,sample.grip||0,sample.carrying||0),0,1);
   const shift=sample.steady?0:quiet*(1-sitting)*(.74*Math.sin(t*.63)+.26*Math.sin(t*1.12));
   hips.position.x+=profile.idle*shift;
   names.body.rotation.z+=.014*shift;
   names.head.rotation.z-=.009*shift;
   names.body.rotation.x+=.007*quiet*Math.sin(t*1.57);
   names.head.rotation.x-=.004*quiet*Math.sin(t*1.57);
  }
  hips.updateMatrix();const inverse=hips.matrix.clone().invert();root.updateWorldMatrix(true,true);
  if(walking>.01){
   const world=root.getWorldPosition(new THREE.Vector3()),rootTurn=root.getWorldQuaternion(new THREE.Quaternion());
   const reset=priorGait===null||gait<priorGait||gait-priorGait>.5||previousRoot&&previousRoot.distanceTo(world)>.4;
   priorGait=gait;previousRoot=world;
   const targets=limbs.map((l,i)=>{
    const phase=((gait+(i?.5:0))%1+1)%1,stance=.62,step=model.cycleLength*stance,swing=clamp((phase-stance)/(1-stance),0,1);
    let z=step/2-phase/stance*step;
    if(phase>=stance){const u=swing,u2=u*u,u3=u2*u,m=-model.cycleLength*(1-stance);z=(2*u3-3*u2+1)*(-step/2)+(u3-2*u2+u)*m+(-2*u3+3*u2)*(step/2)+(u3-u2)*m;}
    const target=l.ankle.clone();target.x*=profile.width;target.z+=z;
    const recordedLift=clamp(capture.value(17+i*4)/.15,0,1);
    if(phase>=stance)target.y+=profile.lift*Math.sin(Math.PI*swing)**1.3*(.35+.80*recordedLift);
    const nominal=target.clone(),planted=phase<stance;
    if(planted){
     if(reset||!l.stance||!l.contact){l.contact=root.localToWorld(target.clone());l.contactTurn=rootTurn.clone();}
     target.copy(root.worldToLocal(l.contact.clone()));
    }else{l.contact=null;l.contactTurn=null;}l.stance=planted;
    return {target,nominal,phase,swing,planted};
   });
   // A soft knee needs enough reach at the ends of a stride. Lower the pelvis
   // with the real foot targets instead of stretching a straight leg and
   // allowing a planted sole to skate above the floor.
   const baseHeight=sample.height??model.standingHeight;
   const maximumReach=()=>{let height=baseHeight;targets.forEach(({target},i)=>{
    const l=limbs[i],length=l.shin.position.length()+l.foot.position.length()-.006;
    const x=target.x-hips.position.x-l.thigh.position.x,z=target.z-hips.position.z-l.thigh.position.z;
    height=Math.min(height,target.y-l.thigh.position.y+Math.sqrt(Math.max(.02,length*length-x*x-z*z))-.004);
   });return height;};
   let reachHeight=maximumReach();
   if(reachHeight<baseHeight-.095){
    // A sharp route bend can leave an old stance behind the body. Take a new
    // short support step instead of crouching to reach that obsolete contact.
    targets.forEach((target,i)=>{if(!target.planted)return;const l=limbs[i];target.target.copy(target.nominal);l.contact=root.localToWorld(target.nominal.clone());l.contactTurn=rootTurn.clone();});
    reachHeight=maximumReach();
   }
   hips.position.y=mix(hips.position.y,Math.min(hips.position.y,reachHeight),walking);
   const dt=previousSeconds===null?0:t-previousSeconds;
   // A new support can allow the knees to straighten suddenly. Ease that
   // upward change while keeping the lower, reachable support on the floor.
   if(previousPelvis!==null&&previousWalking>.5&&walking>.5&&dt>0&&dt<.15)hips.position.y=Math.min(hips.position.y,previousPelvis+.8*dt);
   hips.updateMatrix();inverse.copy(hips.matrix).invert();root.updateWorldMatrix(true,false);
   for(const [i,l]of limbs.entries()){
    const {target,phase,swing,planted}=targets[i];
    const goal=target.applyMatrix4(inverse).sub(l.thigh.position),pole=new THREE.Vector3(l.sign*.022,0,1).applyQuaternion(hips.quaternion.clone().invert());
    const {a,b}=solve(l.shin.position,l.foot.position,goal,pole);
    l.thigh.quaternion.slerp(a,walking);l.shin.quaternion.slerp(b,walking);
    const roll=planted?-.15*Math.exp(-phase/.06)+.22*characterEase(clamp((phase-.40)/.22,0,1)):
     mix(.22,-.15,characterEase(swing))-.095*Math.sin(Math.PI*swing);
    const desired=new THREE.Quaternion().setFromEuler(new THREE.Euler(roll,0,0));
    if(planted)desired.premultiply(rootTurn.clone().invert().multiply(l.contactTurn));
    const footTurn=hips.quaternion.clone().multiply(a).multiply(b).invert().multiply(desired);l.foot.quaternion.slerp(footTurn,walking);
   }
  }else{
   priorGait=null;previousRoot=null;for(const l of limbs){l.contact=null;l.contactTurn=null;l.stance=false;}
   if(pivot&&turnWeight>0){
    for(const [i,l]of limbs.entries()){
     const side=mirrored?1-i:i,sign=mirrored?-1:1,k=16+side*4;
     const span=(l.shin.position.length()+l.foot.position.length())/turnClip.legLength[side];
     const target=root.worldToLocal(l.foot.getWorldPosition(new THREE.Vector3()));
     const heel=clamp(pivot.value(k+1)*span,0,.085);
     target.x=mix(target.x,l.ankle.x+clamp(pivot.value(k)*sign,-.075,.075),turnWeight*.43);
     target.y=mix(target.y,l.ankle.y+heel,turnWeight*.84);
     target.z+=clamp(pivot.value(k+2)*span,-.13,.13)*turnWeight*.54;
     const goal=target.applyMatrix4(inverse).sub(l.thigh.position),{a,b}=solve(l.shin.position,l.foot.position,goal,new THREE.Vector3(l.sign*.025,0,1));
     l.thigh.quaternion.copy(a);l.shin.quaternion.copy(b);
     const localYaw=sign*THREE.MathUtils.clamp(wrapMotionAngle(pivot.value(k+3)+Math.PI*pivot.value(24)),-.65,.65)*turnWeight;
     const feet=new THREE.Quaternion().setFromEuler(new THREE.Euler(-heel*1.5,localYaw,0,'YXZ'));
     l.foot.quaternion.slerp(hips.quaternion.clone().multiply(a).multiply(b).invert().multiply(feet),turnWeight);
    }
   }else if(sitting>.1&&!sample.turning){
    for(const l of limbs){
     const target=root.worldToLocal(l.foot.getWorldPosition(new THREE.Vector3()));target.x=mix(target.x,l.ankle.x*.82,sitting);
     const goal=target.applyMatrix4(inverse).sub(l.thigh.position),{a,b}=solve(l.shin.position,l.foot.position,goal,new THREE.Vector3(l.sign*.015,0,1));
     const turn=hips.quaternion.clone().multiply(a).multiply(b).invert();l.thigh.quaternion.copy(a);l.shin.quaternion.copy(b);l.foot.quaternion.copy(turn);
    }
   }else if(!sample.turning&&sitting===0&&Math.abs(hips.position.y-model.standingHeight)<.02){
    // Transfer weight above planted feet. Leave intentional bends and reaches alone.
    for(const l of limbs){
     const goal=l.ankle.clone().applyMatrix4(inverse).sub(l.thigh.position);
     const {a,b}=solve(l.shin.position,l.foot.position,goal,new THREE.Vector3(l.sign*.025,0,1));
     l.thigh.quaternion.copy(a);l.shin.quaternion.copy(b);
     l.foot.quaternion.copy(hips.quaternion).multiply(a).multiply(b).invert();
    }
   }
  }
  for(const [i,l]of limbs.entries()){
   const point=handPoints[i],weight=point?.weight??1;
   if(point&&weight>.001){
    // Re-solve hands after weight shifts, preserving the palm on a desk,
    // door handle, spoon or remote rather than letting it drift with the hips.
    hips.updateMatrix();names.body.updateMatrix();const inverseBody=new THREE.Matrix4().multiplyMatrices(hips.matrix,names.body.matrix).invert();
    const goal=new THREE.Vector3(point.x,point.y,point.z).applyMatrix4(inverseBody).sub(l.arm.position),{a,b}=solve(l.elbow.position,l.hand.position,goal,new THREE.Vector3(l.sign*.42,-1,-.20));
    l.arm.quaternion.slerp(a,weight);l.elbow.quaternion.slerp(b,weight);
    l.hand.parent.updateWorldMatrix(true,false);const local=l.hand.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(palms[i]);l.hand.quaternion.slerp(local,weight);
   }else if((capture||pivot)&&!(sample.reach>.01)&&!(sample.grip>.01)&&!(i===1&&sample.carrying>.01)){
    const motion=pivot||capture,clip=pivot?turnClip:walkClip,amount=pivot?turnWeight:walking,side=pivot&&mirrored?1-i:i;
    const k=10+side*3,span=l.elbow.position.length()+l.hand.position.length();
    const relative=new THREE.Vector3(l.sign*clamp(Math.abs(motion.value(k))*.71,.048,.105),motion.value(k+1),
     motion.value(k+2)*profile.arm).multiplyScalar(span/clip.armLength[side]);
    const {a,b}=solve(l.elbow.position,l.hand.position,relative,new THREE.Vector3(l.sign*.40,-.40,-.52));
    l.arm.quaternion.slerp(a,amount);l.elbow.quaternion.slerp(b,amount);
    l.hand.quaternion.slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(.038,l.sign*.055,l.sign*.024)),amount);
   }
   shareWristTwist(l.elbow,l.hand);
  }
  previousPelvis=hips.position.y;previousSeconds=t;previousWalking=walking;previousYaw=root.rotation.y;
 }
 return {pose,style:'female-soft-step-ik',profileId,profile,clips:[femaleMotionClips.walk.source,femaleMotionClips.turn.source],
  get contacts(){return limbs.map(l=>({stance:l.stance,point:l.contact?.toArray()||null}));}};
}
function wrapMotionAngle(angle){return Math.atan2(Math.sin(angle),Math.cos(angle));}
function applyFemaleMotion(model,asset,profileId='student'){
 const motion=createFemaleMotion(model,asset,profileId);model.pose=motion.pose;model.motion=motion;return model;
}
