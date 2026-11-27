// The shared controller retains mom's restrained stride and exact prop grips.
function createMomLocomotion(model){
 const motion=createFemaleMotion(model,apartmentMomAsset,'mom');model.motion=motion;
 return {pose:motion.pose,style:'soft-step-ik',profileId:motion.profileId,get contacts(){return motion.contacts;}};
}
function orientMomSleepingHands(model,weight){
 if(weight<=0)return;model.root.updateWorldMatrix(true,false);const rootTurn=model.root.getWorldQuaternion(new THREE.Quaternion());
 for(const [side,sign]of [['L',-1],['R',1]]){
  const hand=model.names['hand'+side],normal=new THREE.Vector3(0,0,1),along=new THREE.Vector3(sign*.865,-.502,0).normalize(),across=new THREE.Vector3().crossVectors(normal,along);
  const desiredAlong=new THREE.Vector3(-sign*.18,-.984,0).normalize(),desiredAcross=new THREE.Vector3().crossVectors(normal,desiredAlong);
  const source=new THREE.Matrix4().makeBasis(across,normal,along),destination=new THREE.Matrix4().makeBasis(desiredAcross,normal,desiredAlong),turn=new THREE.Quaternion().setFromRotationMatrix(destination.multiply(source.invert()));
  hand.parent.updateWorldMatrix(true,false);const local=hand.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(rootTurn).multiply(turn);hand.quaternion.slerp(local,weight);shareWristTwist(hand.parent,hand);
 }
}
