// Transfer axial rotation to the forearm without moving the wrist or changing
// the orientation of the palm. The forearm and cuff can then bend together.
function shareWristTwist(elbow,hand,strength=.85,bindRotation=null){
 const axis=hand.position.clone().normalize(),q=hand.quaternion;
 const local=q.clone();
 if(bindRotation)local.multiply(bindRotation.clone().invert());
 const dot=local.x*axis.x+local.y*axis.y+local.z*axis.z;
 if(dot*dot+local.w*local.w<1e-8)return;
 const twist=new THREE.Quaternion(axis.x*dot,axis.y*dot,axis.z*dot,local.w).normalize();
 const roll=new THREE.Quaternion().slerp(twist,strength);
 elbow.quaternion.multiply(roll);
 q.premultiply(roll.invert());
}

function handPalmFrame(side,drop){
 const forward=new THREE.Vector3(side*Math.cos(drop),Math.sin(drop),0);
 const normal=new THREE.Vector3(-side*Math.sin(drop),Math.cos(drop),0);
 return {forward,normal,width:new THREE.Vector3(0,0,1)};
}

function aimPalm(frame,forward,normal){
 const along=forward.clone().normalize();
 const up=normal.clone().addScaledVector(along,-normal.dot(along)).normalize();
 const across=new THREE.Vector3().crossVectors(along,up);
 const bindAcross=new THREE.Vector3().crossVectors(frame.forward,frame.normal);
 const source=new THREE.Matrix4().makeBasis(frame.forward,frame.normal,bindAcross);
 return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(along,up,across).multiply(source.invert()));
}

const MEAL_SPOON_LENGTH=.16;
const MEAL_SPOON_HOLD=.135;
function mealSpoonGrip(frame,tip,lift){
 const yaw=-.23-2.20*lift;
 const axis=new THREE.Vector3(Math.sin(yaw),.035+.085*lift,Math.cos(yaw)).normalize();
 const forward=new THREE.Vector3(-.14-.36*lift,-.12+.94*lift,1-.65*lift);
 const normal=new THREE.Vector3(.48*lift,1-.53*lift,-.60*lift);
 const orientation=aimPalm(frame,forward,normal);
 const center=tip.clone().addScaledVector(axis,-MEAL_SPOON_HOLD);
 return {profile:'spoon',center,axis,normal,orientation};
}

function placeMealSpoon(spoon,grip,tip){
 spoon.parent.updateWorldMatrix(true,false);
 const anchor=spoon.parent;
 const at=anchor.worldToLocal(grip.clone()),to=anchor.worldToLocal(tip.clone());
 const handle=at.clone().sub(to).normalize();
 const facing=new THREE.Vector3(0,1,0).addScaledVector(handle,-handle.y).normalize();
 spoon.position.copy(at).addScaledVector(handle,-MEAL_SPOON_HOLD);
 spoon.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(handle.clone().cross(facing),handle,facing));
}

// Curl the fingers in their bind-space palm frame and rotate their existing
// smooth normals with the surface. Vertices around the wrist stay in place.
function curlMealHand(geometry,wrist,frame){
 const result=geometry.clone(), p=result.attributes.position, v=new THREE.Vector3();
 const radius=frame.radius,normal=result.attributes.normal;
 const normals=Float32Array.from(normal.array,x=>normal.normalized?x/127:x);
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i).sub(wrist);
  const along=v.dot(frame.forward),width=v.dot(frame.width),depth=v.dot(frame.normal);
  if(v.lengthSq()>.046||along<.026)continue;
  const hinge=.063-.008*THREE.MathUtils.smoothstep(-width,.015,.042);
  const bend=Math.min(1.25,Math.max(0,along-hinge)/radius);
  if(bend<=0)continue;
  const effective=Math.max(.012,radius+depth),sin=Math.sin(bend),cos=Math.cos(bend);
  v.copy(wrist).addScaledVector(frame.forward,hinge+effective*sin)
   .addScaledVector(frame.normal,effective*cos-radius).addScaledVector(frame.width,width);
  p.setXYZ(i,v.x,v.y,v.z);
  v.fromArray(normals,i*3);
  const u=v.dot(frame.forward),n=v.dot(frame.normal),w=v.dot(frame.width);
  v.copy(frame.forward).multiplyScalar(u*cos+n*sin).addScaledVector(frame.normal,n*cos-u*sin)
   .addScaledVector(frame.width,w).normalize().toArray(normals,i*3);
 }
 result.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
 result.userData={...geometry.userData,gripProfile:'spoon'};
 result.computeBoundingSphere();
 return result;
}
