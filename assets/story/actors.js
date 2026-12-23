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
  function face(model,x,z,tx,tz,time,walking=0,gait=0,headPitch=0,speaking=false) {
    const root=model.root;
    root.visible=true;
    root.parent.worldToLocal(root.position.set(x,0,z));
    const target=root.parent.worldToLocal(new THREE.Vector3(tx,0,tz));
    root.rotation.set(0,Math.atan2(target.x-root.position.x,target.z-root.position.z),0);
    const gesture=speaking?Math.sin(time*1.13)**4:0;
    const handTargets=speaking?[null,{x:.21+.06*gesture,y:model.standingHeight+.25,
      z:.29+.07*gesture,weight:.82*gesture,flex:.1}]:undefined;
    model.pose({time,walking,gait,handTargets,torsoTurn:.058*gesture,
      headPitch:headPitch+.021*Math.sin(time*3.4),look:.046*Math.sin(time*1.6)-gesture*.05});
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
      face(model,-3.72,-4.93,C.position.x,C.position.z,time,0,0,.51,true);
      lookAtHead(model);
      pitch+=.012*Math.sin(time*2);
    } else {
      face(model,-.12,1.05,C.position.x,C.position.z,time,0,0,0,true);
      lookAtHead(model);
    }
  }
  function teacher(intro,time) {
    const model=intro?activeWorld.teacher110.model:activeWorld.visitor110.model;
    face(model,...teacherSpot,16.7,-7.1,time,0,0,0,true);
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
    const chair=activeWorld.bogdan108.root.parent.getObjectByName('egor-108-chair');
    window.playerBackpack.place(chair);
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
    window.playerBackpack.place(null);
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
  // The last metre of each path is a turn and sit beside a real cafeteria table.
  const lineX=8.52, lineZ=-7.96, spacing=1.02;
  const routes=[
    [[lineX,lineZ],[7.07,lineZ],[7.07,-9.459],[6.525,-9.459]],
    [[lineX,lineZ],[7.07,lineZ],[7.07,-8.841],[7.625,-8.841]],
    [[lineX,lineZ],[7.07,lineZ],[7.07,-10.31],[8.85,-10.31],[8.85,-11.171],[9.375,-11.171]],
    [[11.58,-8.95],[11.58,-9.459],[12.125,-9.459]]
  ];
  const progress=(t,d)=>THREE.MathUtils.clamp(t/d,0,1);
  function serveLunch(model){
    const tray=new THREE.Group(),bun=new THREE.Group();
    const part=(parent,geo,color,x,y,z)=>{
      const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color,roughness:.8}));
      mesh.position.set(x,y,z);parent.add(mesh);
    };
    part(tray,new THREE.BoxGeometry(.46,.012,.31),0x497977,0,0,0);
    part(tray,new THREE.CylinderGeometry(.113,.09,.024,18),0xfff7dc,.062,.017,0);
    part(tray,new THREE.CylinderGeometry(.039,.03,.132,14),0xf1b054,-.127,.073,.046);
    part(tray,new THREE.CylinderGeometry(.034,.033,.003,14),0x9d531e,-.127,.139,.046);
    const half=new THREE.SphereGeometry(1,12,8);
    half.scale(.062,.032,.058);
    part(bun,half,0xf3af55,0,.022,0);
    part(bun,new THREE.CylinderGeometry(.064,.061,.02,14),0x689743,0,.002,0);
    part(bun,half,0xcf7631,0,-.015,0);
    model.root.add(tray,bun);
    tray.position.set(0,.781,.439);
    return {tray,bun};
  }
  function dine(model,index,elapsed,time){
    const path=routes[index], [x,z]=path.at(-1);
    const side=index===0?-1:1;
    const travel=[2.7,2.33,5.2,1.28][index];
    const ascent=characterEase(progress(elapsed-travel,.85));
    if(model.lunch)model.lunch.tray.visible=model.lunch.bun.visible=elapsed>=travel;
    if(elapsed<travel){
      walk(model,path,progress(elapsed,travel),time,[x+side,z]);
      return;
    }
    const root=model.root;
    root.visible=true;root.position.set(x,0,z);root.rotation.set(0,side*Math.PI/2,0);
    const eating=characterEase(Math.max(0,Math.sin(time*.98+index*1.7)));
    const {tray,bun}=model.lunch??=serveLunch(model);
    tray.visible=bun.visible=ascent>.6;
    const lift=eating*(.38+model.standingHeight-.91);
    model.pose({time,height:THREE.MathUtils.lerp(model.standingHeight,.559+(model.standingHeight-.9)*.16,ascent),
      sitting:ascent,lean:.18*Math.sin(Math.PI*ascent)+.08*ascent,
      headPitch:.12*ascent+.04*eating,look:.07*Math.sin(time*.52),
      handTargets:[{x:-.19,y:.842,z:.33,weight:ascent},{x:.15-.08*eating,y:.88+lift,z:.38-.19*eating,weight:ascent}]});
    root.updateWorldMatrix(true,true);
    root.worldToLocal(model.names.handR.getWorldPosition(bun.position));
    bun.position.x-=.047;
    bun.position.z+=.044; bun.rotation.x=eating*.45;
  }
  function advanceLine(index,t){
    let moved=0;
    for(let i=0;i<index;i++)moved+=characterEase(progress(t-i*2.45-.78,1.12));
    return moved;
  }
  function showQueue(time,elapsed=-1) {
    const {students,group,misha}=lunchCrowd();
    group.visible=true;
    if(elapsed<0)misha.root.visible=false;
    else dine(misha,3,elapsed,time);
    students.forEach((model,i)=>{
      const t=elapsed-2.45*i;
      if(t>=0){dine(model,i,t,time+i);return;}
      if(model.lunch)model.lunch.tray.visible=model.lunch.bun.visible=false;
      const moved=advanceLine(i,elapsed),x=lineX+(i-moved)*spacing;
      const moving=Math.abs(Math.sin(Math.PI*moved));
      const turn=characterEase(progress(-t,.52));
      face(model,x,lineZ,x-turn,lineZ+1-turn,time+i,moving,moved*spacing/model.cycleLength);
    });
  }
  function approach(t,seconds) {
    const {misha}=lunchCrowd();
    showQueue(seconds);
    walk(misha,[[11.58,-10.31],[11.58,-8.95]],t,seconds,[C.position.x,C.position.z]);
    lookAtHead(misha);
  }
  function waitInLine(t,seconds){
    showQueue(seconds,seconds);
    const moved=advanceLine(3,seconds);
    C.position.set(lineX+(3-moved)*spacing,1.7+.018*Math.sin(moved*2*Math.PI),lineZ);
    const turn=characterEase(progress(seconds-6.2,1.4));
    lookAt(lineX-.45*(1-turn),1.48,-7.1);
  }
  function join(t,seconds,from){
    showQueue(seconds);
    C.position.lerpVectors(from,new THREE.Vector3(lineX+3*spacing,1.7,lineZ),characterEase(progress(t,.58)));
    lookAt(lineX,1.5,lineZ+.3);
  }
  function seatedLunch(time){
    if(!queue||!queue.group.visible)showQueue(time,12);
    else if(!queue.nextPose||time>=queue.nextPose){
      showQueue(time,12);
      queue.nextPose=time+1/24;
    }
  }

  function reset() {
    stand();
    if(queue)queue.group.visible=false;
  }
  return {reset,face,walk,lookAt,lookAtHead,teacher,teacherWalk,bogdan,mom,sit,stand,showQueue,approach,join,waitInLine,seatedLunch,
    get avatarPose(){return seated;},get queue(){return queue;}};
}
