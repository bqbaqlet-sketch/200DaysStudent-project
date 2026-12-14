// Coordinates are in the original outdoor pitch, inside the fence and clear of the goals.
function createClassRun(story,actors,scene,go,clock){
 const w=locations.college;
 const group=new THREE.Group();group.name='second-day-pe';group.visible=false;w.scene.add(group);
 const lanes=[],mates=[],coach=w.peTeacher;
 let built=false,last=0,auto=false;
 const seat=[[-17.28,18.95],[-17.28,19.4],[-17.28,19.85],[-17.28,23.15],[-17.28,23.6],[-17.28,24.05]];
 const lineX=-33.9;
 const goal=10;
 const lineup=[lineX,21];
 const gates=[[-32,11],[-22,11],[-22,31],[-32,31]];
 const near=(x,z)=>Math.hypot(C.position.x-x,C.position.z-z);
 const point=()=>gates[story.gate||0];
 function lane(index){
  const d=index*.34;
  const corners=[[-31-d,12-d],[-23+d,12-d],[-23+d,30+d],[-31-d,30+d]];
  const path=new THREE.CurvePath();
  function towards(a,b){return new THREE.Vector3(...a).lerp(new THREE.Vector3(...b),1.28/Math.hypot(a[0]-b[0],a[2]-b[2]));}
  const p=corners.map(([x,z])=>[x,.052,z]);
  for(let i=0;i<4;i++){
   const a=p[i],b=p[(i+1)%4],c=p[(i+2)%4];
   const start=towards(a,b),end=towards(b,a);
   path.add(new THREE.LineCurve3(start,end));
   path.add(new THREE.QuadraticBezierCurve3(end,new THREE.Vector3(...b),towards(b,c)));
  }
  return path;
 }
 function setup(){
  if(built)return;
  built=true;
  for(let i=0;i<6;i++)lanes.push(lane(i));
  const assets=[student108Asset,sanya108Asset,alexey108Asset,misha108Asset,frontStudentAsset,
   borisAsset,alanAsset,andreyAsset,denisAsset,vladAsset,bogdanAsset,
   kiraAsset,ksyushaAsset,sonyaAsset,valyaAsset,mashaAsset,evaAsset];
  const names=['Дима','Саня','Алексей','Миша','Илья','Борис','Алан','Андрей','Денис','Влад','Богдан','Кира','Ксюша','Соня','Валя','Маша','Ева'];
  const heights=assets.map(asset=>{
   const bytes=Uint8Array.from(atob(asset.mesh),v=>v.charCodeAt(0));
   const coords=new Int16Array(bytes.buffer,0,asset.vertices*3);let size=0;
   for(let i=1;i<coords.length;i+=3)size=Math.max(size,coords[i]/12000);
   return size;
  });
  const order=heights.map((height,i)=>({height,i}));order.push({height:PLAYER_CHARACTER.height||1.76,i:-1});
  order.sort((a,b)=>Number(a.i>=11)-Number(b.i>=11)||b.height-a.height);
  const player=order.findIndex(s=>s.i===-1);
  for(const {i} of order){
   if(i===-1)continue;
   const girl=i>=11,asset=assets[i];
   const model=mobileGraphics.buildCollege(()=>buildClassroomCharacter(asset,'pe-'+i,asset.joints[0][2][1],girl?1.01:1.35));
   if(girl)applyFemaleMotion(model,asset,'student');
   model.root.scale.x=1;group.add(model.root);model.root.userData.characterName=names[i];
   const rank=order.findIndex(s=>s.i===i),z=21+(rank-player)*.69;
   mates.push({model,girl,index:i,z,runner:girl?null:createPlayerRunningPose(model,asset.joints),shadow:createClassroomCharacterShadow(group)});
  }
 }
 function pose(m,x,z,angle,time,walking=0,sitting=0,gait=0){
  const {root,standingHeight}=m.model;
  root.position.set(x,sitting>.99?.005:.052,z);root.rotation.y=angle;root.visible=true;
  m.shadow.position.set(x,root.position.y+.009,z);m.shadow.visible=true;
  m.model.names.hips.quaternion.identity();
  m.model.pose({time,gait,walking,sitting,height:THREE.MathUtils.lerp(standingHeight,.545,sitting),lean:walking*.115+.046*sitting,look:.16*Math.sin(time+m.index)});
  if(walking>0&&m.runner){
   m.runner(gait,2.58,walking,0,.055,1);
   const {names}=m.model;
   // Keep a gap from the jacket on both the forward and return stroke.
   for(const [side,sign] of [['L',-1],['R',1]]){
    const arm=names['arm'+side],elbow=names['elbow'+side],hand=names['hand'+side];
    const wrist=hand.position.clone().applyQuaternion(elbow.quaternion).add(elbow.position).applyQuaternion(arm.quaternion);
    const reach=Math.max(.23,-wrist.y);
    const clearance=Math.max(0,.089-sign*wrist.x);
    arm.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),
     sign*walking*Math.min(.36,Math.atan2(clearance,reach))));
   }
  }
 }
 function line(t){
  setup();group.visible=true;
  for(const m of mates)pose(m,lineX,m.z,Math.PI/2,t);
  coach.root.visible=true;coach.root.position.set(-30.2,.052,19.75);coach.root.rotation.y=Math.atan2(lineX+30.2,1.25);coach.model.pose({time:t,look:Math.sin(t)*.18});
 }
 function girls(t){
  for(const m of mates.filter(m=>m.girl)){
   const i=m.index-11,[x,z]=seat[i];
   const k=THREE.MathUtils.clamp((t-i*.27)/8.25,0,1),sit=characterEase(THREE.MathUtils.clamp((t-i*.27-8.25)/.96,0,1));
   const through=21.5+(i-2.5)*.29;
   const a=Math.min(1,k/.82),b=Math.max(0,(k-.82)/.18);
   pose(m,THREE.MathUtils.lerp(lineX,x,k),THREE.MathUtils.lerp(THREE.MathUtils.lerp(m.z,through,a),z,b),
    Math.PI/2+Math.PI*sit,t,k>0&&k<1?1:0,sit,16*k);
  }
 }
 function begin(){
  resetInput();const from=C.position.clone();
  clock(580);
  scene.sequence([
   secondVoice('coach',(_,s)=>{line(s);C.position.set(-26,2.12,17.6);actors.lookAt(lineX,1.46,21);if(s<7.95){if(s>2.15)C.position.copy(from);if(s>2.15)actors.lookAt(-30.2,1.59,19.75);}else girls(s-7.95);}),
   secondVoice('cheer',(_,s)=>{girls(s+2.66);C.position.set(-20.6,1.76,25.35);actors.lookAt(-26+1.8*s,1.25,21.4);}),
   scene.wait(5.9,(_,s)=>{girls(s+4.84);actors.lookAt(-22+Math.min(4,s),1.26,21.4);}),
   secondVoice('ready',(_,s)=>{C.position.copy(from);actors.lookAt(-30.2,1.53,19.75);coach.model.pose({time:s,look:.18*Math.sin(s)});})
  ],()=>{
   C.position.copy(from);story.runSeconds=0;story.startedLap=false;story.laps=0;story.gate=0;last=0;go('laps');
   showNotice('10 кругов внутри поля. Следуй меткам или включи автобег.',4800);
  });
 }
 function depart(s){
  for(const m of mates){
   const path=m.departure;
   const elapsed=s-m.delay;
   if(elapsed<0)continue;
   const stand=m.girl?1-characterEase(progress(elapsed/.95)):0;
   let distance=Math.max(0,elapsed-(m.girl?.95:0))*1.72;
   for(let i=1;i<path.length;i++){
    const [a,b]=path[i-1],[x,z]=path[i],d=Math.hypot(x-a,z-b);
    if(distance<=d){
     const k=distance/Math.max(.001,d);
     pose(m,mix(a,x,k),mix(b,z,k),Math.atan2(x-a,z-b),elapsed,stand>0?0:1,stand,elapsed*1.25);
     break;
    }
    distance-=d;
    if(i===path.length-1)m.model.root.visible=m.shadow.visible=false;
   }
  }
 }
 const progress=x=>THREE.MathUtils.clamp(x,0,1);
 function dismiss(){
  auto=false;resetInput();clock(620);
  const from=C.position.clone(),angle=yaw;
  for(const m of mates){
   const {x,z}=m.model.root.position;
   const lane=21.23+.18*(m.index%3);
   m.delay=m.girl?(m.index-11)*.48:1.6+m.index*.52;
   m.departure=[[x,z],...(m.girl?[[-18.28,z]]:[[-21.8,20+(m.index%4)]]),
    [-18.4,lane],[-15.97,lane],[-15.97,35.8],[-12,37.4],[-1.4,37.4],[-1.4,44.5]];
  }
  scene.sequence([
   scene.wait(.95,(t,s)=>{
    coach.root.visible=true;coach.root.position.set(-29.72,.052,13.4);coach.root.rotation.y=Math.atan2(from.x+29.72,from.z-13.4);
    actors.lookAt(-29.72,1.56,13.4);const target=yaw;yaw=angle+Math.atan2(Math.sin(target-angle),Math.cos(target-angle))*characterEase(t);
   }),
   secondVoice('finish',(_,s)=>{coach.model.pose({time:s,look:.12*Math.sin(2*s)});actors.lookAt(-29.72,1.56,13.4);}),
   scene.wait(8,(t,s)=>{depart(s);C.position.set(-25.6,2.14,16.5);actors.lookAt(-20+2*t,1.25,21.5);})
  ],()=>{
   C.position.copy(from);actors.lookAt(-20,1.3,21.5);story.departed=8;last=0;go('bread');
   showNotice('Станислав отпустил группу. По дороге домой купи хлеб для мамы.',5500);
  });
 }
 function run(now){
  setup();group.visible=true;
  const dt=last?THREE.MathUtils.clamp((now-last)/1000,0,.15):0;last=now;
  if(story.departed!=null){
   if(mates[0].departure&&story.departed<46){story.departed+=dt;depart(story.departed);}
   else group.visible=false;
   return;
  }
  const t=story.runSeconds+=dt;
  girls(t+10);
  for(const m of mates){
   if(m.girl)continue;
   const i=m.index,path=lanes[i%5],delay=i*.52;
   const start=path.getPoint(0),u=THREE.MathUtils.clamp((t-delay)/3.7,0,1);
   if(u<1){
    pose(m,mix(lineX,start.x,u),mix(m.z,start.z,u),Math.atan2(start.x-lineX,start.z-m.z),t,u>0?1:0,0,u*9);
    continue;
   }
   const loops=Math.max(0,t-delay-3.7)/(9.74+i*.09);
   if(loops>=goal){
    const s=THREE.MathUtils.clamp((loops-goal)*1.6,0,1);
    pose(m,mix(start.x,-29+i*.68,s),mix(start.z,16,s),s===1?0:Math.atan2(-29+i*.68-start.x,16-start.z),t,1-s,0,s*5);continue;
   }
   const p=path.getPoint(loops%1),dir=path.getTangent(loops%1);
   pose(m,p.x,p.z,Math.atan2(dir.x,dir.z),t,1,0,loops*path.getLength()/2.58);
  }
  if(story.laps>=goal)return dismiss();
  const [x,z]=point(),distance=near(x,z);
  if(auto){
   playerAvatar.setLocomotion({running:true,exhausted:false});
   const dx=x-C.position.x,dz=z-C.position.z;
   const k=Math.min(1,dt*5.15/Math.max(.001,distance));
   C.position.x+=k*dx;C.position.z+=k*dz;C.position.y=1.75+.024*Math.sin(16*t);
   const aim=Math.atan2(-dx,-dz);
   yaw+=Math.atan2(Math.sin(aim-yaw),Math.cos(aim-yaw))*Math.min(1,dt*9);
   pitch=-.085;
  }
  if(distance<(auto?.55:2.45)){
   if(story.gate===0){
    if(story.startedLap)story.laps++;
    story.startedLap=true;
   }
   story.gate=(story.gate+1)%4;
   if(story.gate===1&&story.laps<goal)playerNeeds.save();
  }
  if(story.laps>=goal)dismiss();
 }
 const mix=THREE.MathUtils.lerp;
 return {line,begin,run,point,lineup,
  toggle(){auto=!auto;last=0;resetInput();},
  get auto(){return auto;},pause(){last=0;},
  reset(){
   group.parent?.remove(group);auto=false;last=0;
   if(R.renderLists?.dispose)mobileGraphics.release([group],[w.scene]);
   coach.update(clockElapsedMs,null,true);
  }
 };
}
