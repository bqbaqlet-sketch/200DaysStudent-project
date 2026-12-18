function buildDirector110Routine(anchor,chair,crossing,door){
 const standingHeight=.908,cycleLength=.76,pace=1.18;
 const model=applyFemaleMotion(buildClassroomCharacter(director110Asset,'director-110',standingHeight,cycleLength),director110Asset,'larisa');
 const {root,pose}=model;
 root.userData={characterId:'director-110',characterName:'Лариса',role:'Директриса',locomotion:model.motion.style};
 root.visible=false;anchor.add(root);anchor.updateMatrix();
 const shadow=createClassroomCharacterShadow(anchor);
 const clipboard=buildDirectorClipboard(root.getObjectByName('handR'));
 // The original sheet lies in the XZ plane. Map its long edge to the fingers,
 // keep the clip between them and the thumb, and hang the board beside the thigh.
 const palm=handPalmFrame(1,-.524);
 palm.radius=.023;
 const grip=aimPalm(palm,new THREE.Vector3(.035,-1,.04),new THREE.Vector3(1,.035,0));
 clipboard.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(palm.forward,palm.normal,palm.width));
 clipboard.position.copy(palm.forward).multiplyScalar(.016).addScaledVector(palm.normal,-.006).addScaledVector(palm.width,-.025);
 const openHand=model.mesh.geometry;
 let closedHand=null;
 function carry(visible){
  clipboard.visible=visible;
  if(visible&&!closedHand)closedHand=curlMealHand(openHand,new THREE.Vector3(...director110Asset.joints.find(j=>j[0]==='handR')[2]),palm);
  model.mesh.geometry=visible?closedHand:openHand;
 }
 const access=buildDirector110Access(anchor,door);
 const seatX=chair.position.x,chairHome=chair.position.z,restZ=chairHome-.058,aisleX=2.23,pulledZ=chairHome-.43;
 const seated={x:seatX,z:restZ,yaw:0,chairPosition:restZ-.018,gait:0,height:.55,sitting:1,lean:.055};
 const standingZ=2.225,seatBack=pulledZ+.018;
 const ease=t=>t*t*(3-2*t),mix=THREE.MathUtils.lerp;
 const depart=buildClassroomSequence({x:seatX,z:restZ,yaw:0,chairPosition:seated.chairPosition},cycleLength,standingHeight);
 // Лариса готовится к обходу, первые шаги приходятся на 01-ю минуту часа.
 depart.clip(1.38,()=>seated);
 depart.clip(.64,t=>({...seated,z:mix(restZ,seatBack,ease(t)),chairPosition:mix(seated.chairPosition,pulledZ,ease(t))}));
 depart.clip(.98,t=>{
  const k=ease(t);
  return {...seated,z:mix(seatBack,standingZ,k),chairPosition:pulledZ,height:mix(.55,standingHeight,k),
   sitting:1-k,lean:.33*Math.sin(Math.PI*t)+.055*(1-k)};
 });
 depart.setPosition({z:standingZ,chairPosition:pulledZ});
 depart.walk(aisleX,standingZ,.88);depart.walk(aisleX,1.49,.94);
 depart.turn(-Math.PI/2);
 const pushChair=depart.state();
 depart.clip(.58,t=>({...pushChair,chairPosition:mix(pulledZ,chairHome,ease(t)),
  reach:.43*Math.sin(Math.PI*t),lean:.12*Math.sin(Math.PI*t)}));
 depart.setPosition({chairPosition:chairHome});
 depart.walk(0,1.46,pace);depart.walk(0,.98,pace);
 const leaveOpen=depart.duration,leaveAtDoor=depart.state();
 depart.clip(.84,()=>leaveAtDoor);
 const leaveThrough=depart.duration;
 depart.walk(0,-1.109,pace);

 const planToRoom=anchor.matrix.clone().invert();
 function hallPoint(x,z){
  const point=new THREE.Vector3(-x,0,z).applyMatrix4(planToRoom);
  return [point.x,point.z];
 }
 const points=[
  [16.45,8.975],[-16.6,8.975],[.85,8.975],[.85,3.72],[.85,8.975],
  [16.45,8.975],[-16.6,8.975],[-3.0,8.975],[8.1,8.975]
 ].map(([x,z])=>hallPoint(x,z));
 const patrolStart=depart.state(),patrolEnd=points[points.length-1];
 const back=buildClassroomSequence({...patrolStart,x:patrolEnd[0],z:patrolEnd[1],yaw:Math.PI/2},cycleLength,standingHeight);
 back.turn(0);
 const returnOpen=back.duration,returnAtDoor=back.state();
 back.clip(.84,()=>returnAtDoor);
 const returnThrough=back.duration;
 back.walk(0,1.49,pace);
 const returnClear=returnThrough+(1.109+.92)/pace;
 back.walk(aisleX,1.49,pace);back.turn(-Math.PI/2);
 const pullChair=back.state();
 back.clip(.74,t=>({...pullChair,chairPosition:mix(chairHome,pulledZ,ease(t)),
  reach:.55*Math.sin(Math.PI*t),lean:.17*Math.sin(Math.PI*t)}));
 back.setPosition({chairPosition:pulledZ});
 back.walk(aisleX,standingZ,.92);back.walk(seatX,standingZ,.88);back.turn(0);
 const sit=back.state();
 back.clip(1.03,t=>{
  const k=ease(t);
  return {...sit,z:mix(standingZ,seatBack,k),height:mix(standingHeight,.55,k),
   sitting:k,lean:.30*Math.sin(Math.PI*t)+.055*k};
 });
 back.clip(.64,t=>({...seated,z:mix(seatBack,restZ,ease(t)),chairPosition:mix(pulledZ,seated.chairPosition,ease(t))}));
 const returnStarts=60*REAL_MS_PER_GAME_MINUTE/1000-back.duration;
 function makePatrol(speed){
  const path=buildClassroomSequence(patrolStart,cycleLength,standingHeight);
  for(const [x,z] of points)path.walk(x,z,speed);
  return path;
 }
 let previous=[patrolStart.x,patrolStart.z],distance=0;
 for(const point of points){
  distance+=Math.hypot(point[0]-previous[0],point[1]-previous[1]);previous=point;
 }
 const turns=makePatrol(1).duration-distance;
 const patrol=makePatrol(distance/(returnStarts-depart.duration-turns));

 function atDoor(seconds,open,through,clear,sync){
  if(seconds<open||seconds>=clear){crossing.release(root,sync);return seconds}
  if(!crossing.claim(root))return open;
  const ready=crossing.open(root,sync);
  return ready?seconds:Math.min(seconds,through-.002);
 }
 function update(clockMs,sync=false){
  const {hour,seconds,seated:inOffice}=directorSchedule(clockMs);
  root.visible=shadow.visible=hour>=7;
  if(!root.visible){crossing.release(root,sync);chair.position.z=chairHome;return}
  let next=seated;
  if(inOffice)crossing.release(root,sync);
  else if(seconds<depart.duration){
   const time=atDoor(seconds,leaveOpen,leaveThrough,depart.duration,sync);
   next=depart.sample(time,patrolStart);
  }else if(seconds<returnStarts){
   crossing.release(root,sync);
   next=patrol.sample(seconds-depart.duration,patrol.state());
   // Pass late arrivals on the free side of the corridor. They share a
   // single queue, so stopping opposite them would block access to 110.
   if(Math.abs(next.z-patrolStart.z)<.01){
    let offset=0;
    for(const other of anchor.children){
     if(!other.visible||other.userData.routinePhase!=='arriving')continue;
     const dx=Math.abs(other.position.x-next.x),dz=Math.abs(other.position.z-next.z);
     const approach=1-THREE.MathUtils.smoothstep(dx,.54,2.1);
     offset=Math.max(offset,(.65-dz)*approach);
    }
    next.z-=offset;
   }
  }else{
   const time=atDoor(seconds-returnStarts,returnOpen,returnThrough,returnClear,sync);
   next=back.sample(time,seated);
  }
  root.position.set(next.x,0,next.z);root.rotation.y=next.yaw;chair.position.z=next.chairPosition;
  shadow.position.set(next.x,.009,next.z);
  const holding=!inOffice&&hour%4===0&&seconds>leaveThrough&&seconds<returnStarts+returnThrough;
  carry(holding);
  const sway=.026*Math.sin(2*Math.PI*next.gait)*(next.walking||0);
  pose({...next,carrying:holding?1:0,time:seconds,look:Math.sin(seconds*.48)*.12,
   handTargets:holding?[null,{x:.302,y:.887,z:.078+sway,rotation:grip,flex:0}]:null});
 }
 return {name:'Лариса',role:'директриса',voice:characterVoices.larisa,root,model,motion:model.motion,access,update,carry,shadow};
}
