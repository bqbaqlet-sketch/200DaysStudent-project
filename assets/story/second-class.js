function createTuesdayClass(actors,scene,story,clock,ring){
 const {sequence,wait}=scene,voice=secondVoice;
 const chair=[23.01,-9.18],front=[22.33,-6.71],classFocus=[17.2,-7.6];
 const route=[[23.8,-3.12],[21.63,-3.12],[21.61,-5.32],front,[22.96,-7.73],[23.01,-8.93]];
 const door=()=>activeWorld.interactiveClassroomDoors.find(d=>d.number==='108');
 const view=()=>[C.position.clone(),yaw,pitch];
 function restore([point,ry,rx]){C.position.copy(point);yaw=ry;pitch=rx;C.rotation.set(rx,ry,0);}
 const at=(minute,task)=>({...task,start(){clock(minute);task.start?.();}});
 const mix=THREE.MathUtils.lerp;
 let props=null;
 function room(){
  if(props?.world===activeWorld)return props;
  const group=new THREE.Group();group.name='tuesday-class';activeWorld.scene.add(group);
  group.scale.x=activeWorld.scene.scale.x;
  const laptop=new THREE.Group();group.add(laptop);
  laptop.position.set(22.50,.775,-8.945);laptop.rotation.y=-2.01;
  function block(parent,x,y,z,w,h,d,color,rx=0){
   const obj=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color}));
   obj.position.set(x,y,z);obj.rotation.x=rx;parent.add(obj);return obj;
  }
  block(laptop,0,.012,0,.39,.018,.248,0x485053);
  block(laptop,0,.022,.015,.35,.006,.134,0x22262c);
  block(laptop,0,.027,-.079,.109,.005,.055,0x788188);
  block(laptop,0,.146,.14,.394,.255,.019,0x212936,.19);
  block(laptop,0,.147,.128,.37,.229,.004,0xb6daeb,.19);
  for(let i=0;i<9;i++)block(laptop,0,.06+i*.021,.108+i*.004,.357,.009,.004,i%2?0x88acbe:0x6091a0,.19);
  const sheets=[],anchor=activeWorld.student108.root.parent;
  const addPaper=(x,z)=>{
   const paper=new THREE.Group();paper.position.copy(anchor.localToWorld(new THREE.Vector3(x,.769,z)));
   group.add(paper);block(paper,0,0,0,.297,.003,.21,0xfffcf1);
   for(let i=0;i<6;i++)block(paper,.094-i*.036,.0025,0,.004,.001,.144,0x9eacba);
   sheets.push(paper);
  };
  for(const seat of activeWorld.student108Seats)addPaper(seat.tableX,seat.tableZ+seat.side*.285);
  addPaper(3.25,15.795);
  sheets.sort((a,b)=>b.position.x-a.position.x||b.position.z-a.position.z);
  props={world:activeWorld,group,laptop,sheets};group.visible=false;
  return props;
 }
 function showDesk(computing,papers=0){
  const {group,laptop,sheets}=room();group.visible=true;laptop.visible=computing;
  sheets.forEach((p,i)=>p.visible=i<papers);
 }
 function teacher(math,t,sit=1,speaking=true,lookAtDoor=false,model=math?activeWorld.lyubov110.model:activeWorld.visitor110.model){
  const {root}=model;
  root.visible=true;
  const x=chair[0],z=mix(-8.93,chair[1],sit);
  const position=root.parent.worldToLocal(new THREE.Vector3(x,0,z));
  const target=root.parent.worldToLocal(new THREE.Vector3(x+Math.sin(-2.01),0,z-Math.cos(-2.01)));
  root.position.copy(position);root.rotation.y=Math.atan2(target.x-position.x,target.z-position.z);
  const beat=speaking?Math.sin(2.34*t)**4:0;
  // Use the classroom pose directly, independent of the staff room's pen cycle.
  model.pose({classroom:true,time:t,sitting:sit,height:mix(model.standingHeight,.559,sit),
   lean:.2*Math.sin(Math.PI*sit)+sit*(speaking?.055:.125),headPitch:(speaking?0:.31)+.038*Math.cos(2*t),
   torsoTurn:lookAtDoor?-.21:0,look:(lookAtDoor?-.61:.12)+.08*Math.sin(t*1.55),
   handTargets:[-1,1].map(sign=>({x:sign*.135,y:.833+(sign>0?.12*beat:0),z:.35+.014*Math.sin(t*8+sign),
    flex:.075,weight:sit}))});
  if(lookAtDoor){
   const student=activeWorld.bogdan108.model.names.head;
   const point=root.worldToLocal(student.getWorldPosition(new THREE.Vector3()));
   const angle=THREE.MathUtils.clamp(Math.atan2(point.x,point.z),-1.56,1.56);
   model.names.body.rotation.y=angle*.36;
   model.names.head.rotation.y=angle*.64;
   model.names.head.rotation.x=-Math.atan2(point.y-1.25,Math.hypot(point.x,point.z))+.02*Math.sin(t*2);
  }
  root.updateWorldMatrix(true,true);
  return model;
 }
 function focus(model,from){
  if(from)C.position.set(...from);
  actors.lookAtHead(model);
 }
 function entrance(math){
  const model=math?activeWorld.lyubov110.model:activeWorld.visitor110.model;
  const path=math?route:route.slice(0,4);
  return wait(math?8.5:5.6,(t,s)=>{
   door().setOpen(true,true);
   actors.walk(model,path,t,s,classFocus);
   focus(model,[18.9,1.4,-6.89]);
  });
 }
 function exit(math,model=math?activeWorld.lyubov110.model:activeWorld.visitor110.model){
  return wait(math?6.9:4.8,(t,s)=>{
   door().setOpen(true,true);actors.walk(model,(math?route:route.slice(0,4)).slice().reverse(),t,s,[25,-3.1]);
   focus(model,[19.12,1.53,-6.55]);if(t===1)model.root.visible=false;
  });
 }
 function sample(actor,elapsed,back=false){
  const state=actor.sequence.sample(elapsed,actor.seated);
  actor.root.visible=true;actor.root.position.set(state.x,0,state.z);
  actor.root.rotation.y=state.yaw+(back?Math.PI:0);actor.chair.position.x=state.chairPosition;
  actor.model.pose({...state,time:elapsed});actor.root.updateWorldMatrix(true,true);
 }
 function corridor(step){
  const w=activeWorld,minute=(clockElapsedMs/REAL_MS_PER_GAME_MINUTE)%1440,t=performance.now()/1000;
  const before=step==='toMath',recess=step==='recess',after=step==='field';
  if(!before&&!recess&&!after)return;
  if(before)w.bogdan108.root.visible=false;
  if(before&&minute<463)return;
  if(minute>=480&&before||minute>=530&&recess||minute>=580&&after){
   for(const [i,a] of [w.lyubov110,w.polina110,w.teacher110].entries()){
    const phase=t*.24+i*2.1,x=8+6*Math.sin(phase);
    actors.face(a.model,x,8.25+i*.6,x+Math.cos(phase),8.28+i*.6,t,Math.abs(Math.cos(phase)),t*.94);
   }
   return;
  }
  const since=(minute-(recess?520:after?570:463))*3;
  const movers=before?[w.misha108,w.frontStudent108,w.kira108]:[w.frontStudent108,w.misha108,w.kira108,w.denis108];
  movers.forEach((actor,i)=>{
   if(actor.state.phase!=='seated')return;
   const {duration,openAt}=actor.schedule;
   const walkTime=duration-openAt+.9;
   const start=since-i*2.3;
   if(start<0)return;
   let progress;
   if(before)progress=(480-minute)*3-i*1.5;
   else if(recess)progress=Math.min(start,(530-minute)*3-i*1.65);
   else progress=start;
   if(progress<=0)return;
   if(progress<walkTime){
    const leaving=!before&&(after||start<=(530-minute)*3-i*1.65);
    if(progress>walkTime-4)door().setOpen(true,true);
    sample(actor,duration-progress,leaving&&progress>2);return;
   }
   const phase=t*.43+i*1.8,x=18.9+Math.sin(phase)*2.35;
   actors.face(actor.model,x,-3.45+.45*i,x+Math.cos(phase),-3.45+.45*i+.075,t,Math.abs(Math.cos(phase)),t*.91);
  });
  const wandering=before?w.lyubov110:w.visitor110;
  if(wandering.state.phase==='seated'){
   const phase=t*.21,x=8.9+6*Math.sin(phase);
   actors.face(wandering.model,x,8.56,x+Math.cos(phase),8.59,t,Math.abs(Math.cos(phase)),t);
  }
  if(before||recess){
   const angle=t*.27;
   actors.face(w.polina110.model,15.92,4.15+3.38*Math.cos(angle),15.97,4.15+3.38*Math.cos(angle)-Math.sin(angle),t,Math.abs(Math.sin(angle)),t*.9);
  }
 }
 function math(done){
  const w=activeWorld,b=w.bogdan108,d=w.student108;
  clock(480);w.updateCharacters(null,true);
  actors.sit();const seated=view();b.root.visible=false;
  // Door 108 has a recessed glass panel. Allow for Bogdan's fingers past the wrist.
  const panel=w.scene.getObjectByName('classroom-108-door-leaf');
  const knockZ=(panel?.getWorldPosition(new THREE.Vector3()).z??door().z)+.767;
  const knock=(duration,camera)=>({
   ...wait(duration,(_,s)=>{
    actors.face(b.model,21.56,knockZ,21.56,-5,s);
    const beat=s>.57?0:Math.max(0,Math.cos(s*Math.PI*2/.23));
    b.model.pose({time:s,lean:.08,handTargets:[null,{x:.19,y:1.48,z:.42+.135*beat,flex:-.75}]});
    b.model.names.handR.rotation.x-=.63;
    focus(b.model,camera);
   }),
   start:()=>playDoorKnocks()
  });
  const teacherShot=(_,s)=>focus(teacher(true,s),[20.66,1.45,-7.64]);
  const complaint=(_,s)=>focus(teacher(true,s,1,true,true),[21.73,1.41,-7.45]);
  const friend=(_,s)=>{actors.face(b.model,21.6,-4.94,23,-9,s,0,0,0,true);focus(b.model,[21.14,1.57,-6.89]);};
  const dima=(_,s)=>{
   const head=d.model.names.head;head.rotation.y=-.26+.034*Math.sin(2*s);head.rotation.x=.035*Math.sin(3*s);
   focus(d.model,[17.76,1.32,-8.9]);
  };
  const approach=[[23.7,-3.14],[21.6,-3.14],[21.6,-5.37],[21.6,-6.57],[20.26,-6.57]];
  const desk=wait(1.5,(t,s)=>focus(teacher(true,s,characterEase(t),false),[20.5,1.62,-7.31]));
  let bell=false;
  ring(true);
  sequence([entrance(true),desk,voice(5,teacherShot),
   wait(4.64,(t,s)=>{door().setOpen(true,true);actors.walk(b.model,approach,t,s,[16.66,-7.37]);focus(b.model,[18.78,1.49,-6.72]);}),
   at(485,voice(6,complaint)),
   voice('out',(t,s)=>{
    actors.walk(b.model,approach.slice().reverse(),Math.min(1,t*1.26),s,[21.6,-4.5]);
    teacher(true,s,1,true,true);
    if(t<.88)focus(b.model,[18.78,1.55,-6.66]);else door().setOpen(false,true);
   }),
   wait(1.38,(t,s)=>{
    actors.walk(b.model,[[23.7,-3.14],[21.56,knockZ]],t,s,[21.56,-5]);
    focus(b.model,[19.99,1.52,-3.12]);
   }),
   knock(1.65,[19.99,1.52,-3.12]),
   voice(7,(t,s)=>{door().setOpen(true,true);actors.walk(b.model,[[21.56,knockZ],[21.6,-4.94]],t,s,chair);focus(b.model,[21.13,1.58,-6.82]);}),
   voice(8,complaint),
   wait(.84,(t,s)=>{
    actors.walk(b.model,[[21.6,-4.94],[21.56,knockZ]],t,s,[21.56,-5]);
    focus(b.model,[19.99,1.52,-3.12]);if(t===1)door().setOpen(false,true);
   }),
   knock(1.42,[20.05,1.59,-3.19]),
   voice(9,(t,s)=>{
    door().setOpen(true,true);
    actors.walk(b.model,[[21.56,knockZ],[21.6,-4.94]],Math.min(t*1.38,1),s,chair);
    teacher(true,s,1,false,true);
    focus(b.model,[21.13,1.58,-6.82]);
   }),voice(10,complaint),voice(11,friend),voice(12,complaint),voice(13,friend),voice(14,complaint),
   wait(b.schedule.duration-b.schedule.clearAt+1,(t,s)=>{
    sample(b,mix(b.schedule.clearAt-1,b.schedule.duration,t));
    focus(b.model,t<.52?[18.82,1.57,-6.55]:[16.19,1.52,-6.54]);
   }),
   at(495,voice(15,teacherShot)),voice(16,teacherShot),
   wait(4.4,(t,s)=>{teacher(true,s,1,false);C.position.set(22.33,1.6,-7.38);actors.lookAt(16.7,1.08,-5.6-3.4*t);}),
   at(502,voice('logs',teacherShot)),voice(17,dima),voice(18,teacherShot),voice(19,dima),
   at(509,voice(20,teacherShot)),
   at(519,voice(21,(t,s)=>{teacherShot(t,s);if(!bell&&s>=3.68){bell=true;clock(520);ring(false);}})),
   voice(22,teacherShot),voice(23,teacherShot),
   wait(1.3,(t,s)=>focus(teacher(true,s,1-characterEase(t)),[20.66,1.45,-7.64])),exit(true)
  ],()=>{restore(seated);actors.stand();story.mathDone=true;done();});
 }

 function papers(collect){
  // Both rows are reached from the centre aisle. The sheets stay on each desk until collection.
  const model=activeWorld.visitor110.model,path=[front,[21.51,-6.57],[19.5,-6.57],[17.93,-6.57],[16.23,-6.57],[14.4,-6.57]];
  return wait(9.8,(t,s)=>{
   actors.walk(model,collect?path.slice().reverse():path,t,s,collect?classFocus:[15,-8]);
   const taking=Math.sin(Math.PI*((t*4)%1));
   model.names.armR.rotation.x-=.68*taking;
   showDesk(true,Math.round(18*(collect?1-t:t)));
   C.position.set(21.97,2.16,-6.22);
   actors.lookAt(17.1,1.05,-7.29);
  });
 }
 function computing(startTest){
  clock(530);activeWorld.updateCharacters(null,true);actors.sit();
  const seated=view(),model=activeWorld.visitor110.model;
  showDesk(true);
  const greeting=(_,s)=>{actors.face(model,...front,...classFocus,s,0,0,0,true);focus(model,[20.23,1.48,-6.63]);};
  const talk=(amount)=>(t,s)=>{
   teacher(false,s,1,false);
   restore(seated);actors.bogdan(amount,s);actors.lookAtHead(activeWorld.bogdan108.model);
  };
  ring(true);
  sequence([entrance(false),voice(24,greeting),
   wait(2.76,(t,s)=>{actors.walk(model,route.slice(3),t,s,classFocus);focus(model,[20.66,1.62,-7.36]);}),
   wait(1.46,(t,s)=>focus(teacher(false,s,characterEase(t),false),[20.88,1.55,-7.75])),
   wait(1.68,(t,s)=>focus(teacher(false,s,1,false),[20.88,1.55,-7.75])),
   voice('whisper',talk(1)),voice(25,talk(.92)),voice(26,talk(1)),voice(27,talk(.85)),
   wait(1.32,(t,s)=>focus(teacher(false,s,1-characterEase(t)),[20.88,1.55,-7.75])),
   wait(2.36,(t,s)=>{actors.walk(model,route.slice(3).reverse(),t,s,classFocus);focus(model,[20.17,1.4,-6.55]);}),
   at(540,voice(28,greeting)),papers(false)
  ],()=>{restore(seated);actors.bogdan(0,0);clock(545);startTest();});
 }
 function testDesk(){
  actors.sit();showDesk(true,18);teacher(false,1,1,false);
 }
 function collect(done){
  const model=activeWorld.visitor110.model;
  clock(560);
  sequence([papers(true),voice(29,(_,s)=>{
   actors.face(model,...front,...classFocus,s,0,0,0,true);focus(model,[20.23,1.48,-6.63]);
  }),exit(false)],()=>{
   actors.stand();if(props)props.group.visible=false;
   clock(570);ring(false);done();
  });
 }
 function animateClass(time){
  if(currentLocation!=='college1'||!['toMath','recess','test'].includes(story.step))return;
  // The scripted clock is held during close-ups, but the other students keep breathing and looking around.
  const w=activeWorld;
  for(const [i,actor] of [w.alexey108,w.sanya108,w.misha108,w.frontStudent108,w.kira108,w.ksyusha108,w.sonya108,w.valya108,w.masha108,w.eva108,w.boris108,w.andrey108,w.alan108,w.denis108,w.vlad108].entries()){
   if(!actor?.root.visible||actor.state.phase!=='seated')continue;
   const t=time*.001+i*1.43;
   actor.model.names.head.rotation.y=.16*Math.sin(t*.78)+.05*Math.sin(t*1.8);
   actor.model.names.head.rotation.x=.04+.054*Math.cos(t*1.12);
   actor.model.names.body.scale.y=1+.004*Math.sin(t*1.74);
  }
 }
 function reset(){if(!props)return;
  props.group.parent?.remove(props.group);
  props.group.traverse(n=>{n.geometry?.dispose();n.material?.dispose();});props=null;}
  return {math,computing,collect,testDesk,corridor,animateClass,reset,showDesk,teacher,exit};
}
