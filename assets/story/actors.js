function createDayActors() {
  let seated=null, queue=null;
  const seat=new THREE.Vector3(16.665,0,-7.945);
  const teacherSpot=[22.28,-6.48];
  const teacherRoute=[teacherSpot,[21.65,-6.28],[21.6,-4.96],[21.6,-3.17],[23.4,-3.17]];
  const headPoint=new THREE.Vector3();

  function lookAt(x,y,z) {
    const dx=x-C.position.x,dz=z-C.position.z;
    yaw=Math.atan2(-dx,-dz);
    pitch=Math.atan2(y-C.position.y,Math.hypot(dx,dz));
    C.rotation.set(pitch,yaw,0);
  }
  function lookAtHead(model) {
    model.names.head.getWorldPosition(headPoint);
    lookAt(headPoint.x,headPoint.y+.095,headPoint.z);
  }
  function face(model,x,z,tx,tz,time,walking=0,gait=0,headPitch=0) {
    const root=model.root;
    root.visible=true;
    root.parent.worldToLocal(root.position.set(x,0,z));
    const target=root.parent.worldToLocal(new THREE.Vector3(tx,0,tz));
    root.rotation.set(0,Math.atan2(target.x-root.position.x,target.z-root.position.z),0);
    model.pose({time,walking,gait,headPitch:headPitch+.024*Math.sin(time*4),look:.035*Math.sin(time*1.6)});
    root.updateWorldMatrix(true,true);
  }
  function walk(model,path,t,seconds,focus) {
    let length=0;
    const segments=path.slice(1).map(([x,z],i)=>{
      const [sx,sz]=path[i], distance=Math.hypot(x-sx,z-sz);
      length+=distance;
      return {sx,sz,x,z,distance,end:length};
    });
    const progress=length*t;
    const leg=segments.find(s=>s.end>=progress) || segments.at(-1);
    const fraction=1-(leg.end-progress)/leg.distance;
    const x=THREE.MathUtils.lerp(leg.sx,leg.x,fraction),z=THREE.MathUtils.lerp(leg.sz,leg.z,fraction);
    const turn=characterEase(THREE.MathUtils.clamp((t-.86)/.14,0,1));
    const direction=Math.atan2(leg.x-leg.sx,leg.z-leg.sz);
    const delta=Math.atan2(focus[0]-x,focus[1]-z)-direction;
    const angle=direction+turn*Math.atan2(Math.sin(delta),Math.cos(delta));
    face(model,x,z,x+Math.sin(angle),z+Math.cos(angle),seconds,1-turn,progress/model.cycleLength);
  }
  function mom(wake,time) {
    const model=activeWorld.mom.model;
    if(wake) {
      C.position.set(-4.42,.93,-4.61);
      face(model,-3.72,-4.93,C.position.x,C.position.z,time,0,0,.51);
      lookAtHead(model);
      pitch+=.012*Math.sin(time*2);
    } else {
      face(model,-.12,1.05,C.position.x,C.position.z,time);
      lookAtHead(model);
    }
  }
  function teacher(intro,time) {
    const model=intro?activeWorld.teacher110.model:activeWorld.visitor110.model;
    face(model,...teacherSpot,16.7,-7.1,time);
    return model;
  }
  function teacherWalk(intro,entering,t,seconds) {
    const model=intro?activeWorld.teacher110.model:activeWorld.visitor110.model;
    const door=activeWorld.interactiveClassroomDoors.find(d=>d.number==='108');
    door.setOpen(true,true);
    walk(model,entering?teacherRoute.slice().reverse():teacherRoute,t,seconds,entering?[16.7,-7.1]:[25,-3.17]);
    if(!entering&&t===1)model.root.visible=false;
  }
  function bogdan(amount,seconds) {
    const model=activeWorld.bogdan108.model;
    const head=model.names.head;
    const target=model.root.worldToLocal(C.position.clone());
    const rotation=THREE.MathUtils.clamp(Math.atan2(target.x,target.z),-1.2,1.2)*amount;
    head.rotation.y=rotation+.025*Math.sin(seconds*3.1);
    head.rotation.x=.045*Math.sin(seconds*4);
    head.updateWorldMatrix(true,true);
  }
  function sit() {
    seated={position:seat,yaw:Math.PI/2,height:.535,sitting:1,lean:.045};
    document.documentElement.classList.add('storySeated');
    resetInput();
    C.position.copy(seat);
    C.position.x+=PLAYER_CHARACTER.eyeForward;
    C.position.y=PLAYER_CHARACTER.eyeHeight-playerAvatar.model.standingHeight+seated.height;
    feetY=0;
    lookAt(teacherSpot[0],1.5,teacherSpot[1]);
  }
  function stand() {
    if(!seated)return;
    seated=null;
    document.documentElement.classList.remove('storySeated');
    if(currentLocation!=='college1')return;
    C.position.set(16.18,1.7,-7.9);
    lookAt(16.18,1.56,-6.55);
    activeWorld.updateCharacters(null,true);
  }
  function lunchCrowd() {
    if(queue?.world===activeWorld)return queue;
    if(queue)queue.group.removeFromParent?.();
    const group=new THREE.Group();
    group.name='day-one-cafeteria';
    activeWorld.scene.add(group);
    const create=(asset,id,height)=>{
      const model=mobileGraphics.buildCollege(()=>buildStudentCharacter(asset,id,height));
      model.root.scale.x=1;
      group.add(model.root);
      return model;
    };
    queue={world:activeWorld,group,
      students:[create(student108Asset,'student-108',.9),create(alexey108Asset,'alexey-108',.986),create(sanya108Asset,'sanya-108',.94)],
      misha:create(misha108Asset,'misha-108',.984)};
    return queue;
  }
  function showQueue(time,progress=0) {
    const {students,group,misha}=lunchCrowd();
    group.visible=true;
    misha.root.visible=false;
    students.forEach((model,i)=>{
      const path=[[8.5+i*.78,-7.98],[11.5,-7.98],[11.5,-10.25],[13.8,-10.25]];
      const step=THREE.MathUtils.clamp(progress*1.45-i*.22,0,1);
      if(step<=0)face(model,...path[0],i?7.5:8.52,i?-7.98:-6.65,time+i);
      else walk(model,path,step,time,[4,-10.22]);
      if(step>=1)model.root.visible=false;
    });
  }
  function approach(t,seconds) {
    const {misha}=lunchCrowd();
    walk(misha,[[7.07,-10.18],[7.07,-9.18],[7.16,-8.84]],t,seconds,[C.position.x,C.position.z]);
    lookAtHead(misha);
  }
  function reset() {
    stand();
    if(queue)queue.group.visible=false;
  }
  return {reset,lookAt,lookAtHead,teacher,teacherWalk,bogdan,mom,sit,stand,showQueue,approach,
    get avatarPose(){return seated;},get queue(){return queue;}};
}
