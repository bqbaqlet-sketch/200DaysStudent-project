// Seated reach across the desk. Feet stay under Egor's chair while the shoulders turn.
function coverBogdan(actors,model,s,reach){
  const pose=actors.avatarPose,head=model.names.head;
  const vec=(x,y,z)=>new THREE.Vector3(x,y,z);
  const release=characterEase((s-2.18)/.73);
  const nod=characterEase((s-2.55)/.37)*(1-characterEase((s-2.93)/.56));
  pose.externalView=true;
  pose.yaw=Math.PI/2-.31*reach;
  pose.torsoTurn=-1.02*reach;
  pose.lean=.05+.16*reach;
  pose.leanSide=.111*reach;
  pose.look=-.75+.56*reach-.37*release;
  pose.headPitch=.02+.031*reach+.08*nod;
  const up=vec(0,1,0),inverseYaw=new THREE.Quaternion().setFromAxisAngle(up,-pose.yaw);
  const normal=vec(0,0,1).transformDirection(head.matrixWorld);
  const along=normal.clone().cross(up).normalize();
  const target=head.localToWorld(vec(0,.023,.145)).addScaledVector(along,-.09);
  const relative=target.sub(pose.position);
  // Lift clear of the desktop before approaching the cheek. Pull forwards before returning.
  const rest=vec(.13,.979,-.13);
  const wrist=rest.lerp(relative,reach);
  wrist.x+=.149*Math.sin(reach*Math.PI)+.021*Math.sin(Math.PI*reach**4);
  wrist.y+=.101*Math.sin(reach*Math.PI);
  wrist.applyQuaternion(inverseYaw);
  const fwd=vec(.83,-.11,.44).lerp(along,reach).normalize().applyQuaternion(inverseYaw);
  const dorsal=vec(.12,.98,-.12).lerp(normal,reach).normalize().applyQuaternion(inverseYaw);
  const frame=playerGripFrame(1);
  const rotation=aimPalm(frame,fwd,dorsal);
  pose.handProfile='palm';
  pose.hands=[{x:-.11,y:.642,z:.15,flex:.04},null];
  pose.grips=[null,{profile:'palm',axis:fwd.cross(dorsal),normal:dorsal,orientation:rotation,
    center:wrist.add(frame.center.applyQuaternion(rotation)),
    pole:vec(.41,-1.42,-1.5).lerp(vec(.42,-1,-.20),reach)}];
  const push=characterEase(s/2.36);
  C.position.set(17.443-.078*push,1.264,-7.638-.04*push);
  actors.lookAt(16.73,1.152,-7.643-.012*push);
}
