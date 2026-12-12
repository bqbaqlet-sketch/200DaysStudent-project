// Executed in the running college scene after the shared morning traffic checks.
function runSubjectTeacherChecks(){
 const w=activeWorld;
 return [w.lyubov110,w.polina110].map(actor=>{
  const {model,root,chair,sequence,seated,schedule}=actor;
  const {skinWeight:weights,position}=model.mesh.geometry.attributes;
  const point=new THREE.Vector3(),blocked=[],modes=new Set();
  root.updateWorldMatrix(true,true);
  const center=root.getWorldPosition(point);
  const room=w.roomAt(center.x,center.z,0);
  let weightError=0,finite=true,closed=0,movedChair=false,movedHand=false;
  for(let i=0;i<position.count;i++){
   weightError=Math.max(weightError,Math.abs(weights.getX(i)+weights.getY(i)+weights.getZ(i)+weights.getW(i)-1));
   model.mesh.boneTransform(i,point.fromBufferAttribute(position,i));
   finite&&=Number.isFinite(point.lengthSq());
  }
  for(let t=0;t<schedule.sitAt;t+=.05){
   const s=sequence.sample(t,seated),r=.18;
   movedChair||=s.chairPosition<chair.position.z-.2;
   point.set(s.x,0,s.z).applyMatrix4(root.parent.matrixWorld);
   if(w.colliders.some(b=>point.x>b[0]-r&&point.x<b[2]+r&&point.z>b[1]-r&&point.z<b[3]+r&&
    (b.length<6||(root.userData.height>b[4]+.02&&b[5]>.02))))blocked.push({t,x:s.x,z:s.z});
  }
  let firstHand,pitchMin=Infinity,pitchMax=-Infinity;
  for(let t=1.5;t<45;t+=.02){
   model.pose({...seated,time:schedule.duration+t});
   const hand=model.names.handL.getWorldPosition(point);
   firstHand??=hand.clone();movedHand||=hand.distanceTo(firstHand)>.04;
   pitchMin=Math.min(pitchMin,model.names.head.rotation.x);
   pitchMax=Math.max(pitchMax,model.names.head.rotation.x);
   closed=Math.max(closed,actor.animation.closed);modes.add(actor.animation.mode);
  }
  actor.update(clockElapsedMs,{x:999,z:999,feet:0},true);
  return {name:actor.name,room,bones:model.mesh.skeleton.bones.length,weightError,finite,
   blocked,movedChair,movedHand,nods:pitchMax-pitchMin,closed,modes:[...modes]};
 });
}
