const YARD_CHILD_SCHEDULE=[
 {id:'child1',activity:'swing',entrance:5,start:662,leave:1142,speed:.94},
 {id:'child2',activity:'ball',entrance:1,start:676,leave:1151,speed:1.04},
 {id:'child3',activity:'sand',entrance:4,start:691,leave:1162,speed:.90},
 {id:'child4',activity:'chalk',entrance:2,start:706,leave:1173,speed:.96},
 {id:'winter',activity:'snowman',entrance:4,start:672,leave:1148,speed:.91}
];
function createYardChildren(){
 let attached=null;
 function attach(world,id){
  if(id!=='home')return null;if(world.yardChildren)return world.yardChildren;
  const container=new THREE.Group();container.name='yard-children';world.scene.add(container);
  const ground=createOutdoorSurfaceSampler(world,id),season=gameWeather.attach(world,id),play=world.playground;
  const layout={regions:[[-38,.8,38,14.1],[-38,13.8,51,53]],plans:[]};
  const navigation=createPedestrianNavigation(world,id,{layout,step:.4,radius:.20,height:1.35,allowGrass:true,blocked(x,z,y){
   if(play.blocks(x,z,y))return true;
   return play.units.some(u=>['swing','swingBench'].includes(u.kind)&&Math.abs(x-u.part.pivot.x)<(u.kind==='swingBench'?1.95:.78)&&Math.abs(z-u.part.pivot.z)<1.22);
  }});
  const activities=createYardActivities(world,ground,season),clamp=THREE.MathUtils.clamp,mix=THREE.MathUtils.lerp,ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
  const actors=YARD_CHILD_SCHEDULE.map(spec=>{const root=new THREE.Group();root.name='yard-child-'+spec.id;root.visible=false;container.add(root);return {...spec,root,child:null,phase:'inside',active:false,stepActive:false,gait:0,time:0,wait:0,workStart:null};});
  const failures=[];let lastClock=null,lastDay=null,lastSeason=null,probing=false;
  const fromDoor=a=>({x:world.entranceDoors[a.entrance-1].x,z:1.2});
  function release(a){if(a.swing)play.release(a.swing.id,a);a.swing=null;}
  function chooseSwing(a){
   const candidates=play.units.filter(u=>u.id.startsWith('play-swing-')).sort((a,b)=>a.entry().distanceTo(new THREE.Vector3(29.6,0,1.2))-b.entry().distanceTo(new THREE.Vector3(29.6,0,1.2)));
   for(const unit of candidates)if(play.reserve(unit.id,a)){a.swing=unit;return unit;}return null;
  }
  function buildRoute(a){
   release(a);let target;
   if(a.activity==='swing'){const unit=chooseSwing(a);if(!unit)return false;const sample=unit.sample();target=sample.seat.clone().add(new THREE.Vector3(Math.sin(sample.yaw)*1.25,0,Math.cos(sample.yaw)*1.25));}
   else target=a.activity==='ball'?{x:-20.84,z:34}:a.activity==='sand'?{x:31.5,z:38.05}:a.activity==='chalk'?{x:-12.8,z:5.95}:{x:season.snowmanSite.x,z:season.snowmanSite.z+.60};
   a.target={x:target.x,z:target.z};const points=navigation.findPath(fromDoor(a),a.target);a.route=yardChildRoute(points);
   if(!a.route){failures.push({id:a.id,from:fromDoor(a),to:a.target});release(a);return false;}
   // Retain exact, checked endpoints to avoid a snap between the last A* cell and an activity.
   const end={...a.target,y:ground.sample(a.target.x,a.target.z).height},start={...fromDoor(a),y:ground.sample(fromDoor(a).x,1.2).height};
   a.route=yardChildRoute([start,...points,end]);a.arrive=a.start+(2.4+a.route.length/a.speed+3)/3;return true;
  }
  function eligible(a,state){return a.id==='winter'?state.season==='winter'&&state.snowCover>.20:state.season!=='winter';}
  function at(a,p){a.root.position.set(p.x,ground.sample(p.x,p.z).height,p.z);if(Number.isFinite(p.yaw))a.root.rotation.y=p.yaw;}
  function poseWalk(a,dt,moved=0){
   a.gait+=moved/a.child.stride;a.walking=mix(a.walking||0,moved>.001?1:0,clamp(dt*10,0,1));a.stepActive=moved>.001;
   a.child.groundPose({height:a.child.model.standingHeight,gait:a.gait,walking:a.walking,time:a.time,look:.025*Math.sin(a.time*.7)},ground);
  }
  function ensure(a){if(!a.child)a.child=createYardChild(a.id,a.root);a.root.visible=true;a.active=true;}
  function phase(a,name){a.phase=name;a.age=0;a.stepActive=false;}
  function doorPose(a,t,entering){
   const d=world.entranceDoors[a.entrance-1],p=ease(clamp((t-.5)/1.6,0,1)),z=entering?mix(1.2,.08,p):mix(.08,1.2,p);at(a,{x:d.x,z,yaw:entering?Math.PI:0});a.doorDemand=t<2.15?1:1-ease((t-2.15)/.25);a.stepActive=t>.5&&t<2.1;
   a.child.groundPose({height:a.child.model.standingHeight,time:a.time,gait:p*1.12/a.child.stride,walking:a.stepActive?1:0},ground);
  }
  function enterActivity(a,seconds,blend=1,stopping=false){
   a.stepActive=false;const time=Math.max(0,seconds);
   if(a.activity==='swing')activities.swing(a,time,blend,stopping);
   else if(a.activity==='ball')activities.ballPlay(a,time);
   else if(a.activity==='sand')activities.sandPlay(a,time,blend);
   else if(a.activity==='chalk')activities.chalkPlay(a,time,blend);
   else activities.snowPlay(a,time,clamp((a.minute-a.arrive)/150,0,1),blend);
  }
  function canonical(a,minute,state){
   a.minute=minute;a.doorDemand=0;a.stepActive=false;
   if(!eligible(a,state)||minute<a.start){a.workStart=null;a.root.visible=a.active=false;phase(a,'inside');release(a);return;}
   if(!a.route||!a.swing&&a.activity==='swing')if(!buildRoute(a)){a.root.visible=a.active=false;return;}
   ensure(a);a.workStart=minute>=a.arrive?a.arrive:null;const seconds=(minute-a.start)*3,out=seconds-2.4,duration=a.route.length/a.speed;
   if(seconds<2.4){phase(a,'exiting');a.age=seconds;doorPose(a,seconds,false);}
   else if(out<duration){phase(a,'walking');a.distance=out*a.speed;at(a,a.route.sample(a.distance));poseWalk(a,1,.02);}
   else if(minute<a.leave){phase(a,'playing');enterActivity(a,(minute-a.arrive)*3,1);}
   else{
    const age=(minute-a.leave)*3,homeDuration=a.route.length/a.speed;
    if(age<3){phase(a,'standing');a.age=age;enterActivity(a,age,1-ease(age/3),a.activity==='swing');}
    else if(age<3+homeDuration){phase(a,'goingHome');a.distance=clamp(a.route.length-(age-3)*a.speed,0,a.route.length);const p=a.route.sample(a.distance);p.yaw+=Math.PI;at(a,p);poseWalk(a,1,.02);}
    else if(age<5.4+homeDuration){phase(a,'entering');a.age=age-3-homeDuration;doorPose(a,a.age,true);}
    else{a.root.visible=a.active=false;phase(a,'inside');release(a);}
   }
  }
  function blocked(a,x,z,player){
   if(player&&Math.abs((player.feet||0)-ground.sample(x,z).height)<1.4&&Math.hypot(x-player.x,z-player.z)<.62)return true;
   for(const other of actors)if(other!==a&&other.active&&Math.hypot(x-other.root.position.x,z-other.root.position.z)<.48)return true;
   probing=true;let hit;try{hit=world.dynamicHit?.(x,z,ground.sample(x,z).height);}finally{probing=false;}return !!hit;
  }
  function walk(a,dt,player,home){
   const direction=home?-1:1,before=a.root.position.clone(),next=clamp(a.distance+direction*a.speed*dt,0,a.route.length),p=a.route.sample(next);
   if(!blocked(a,p.x,p.z,player)){a.distance=next;at(a,p);const desired=p.yaw+(home?Math.PI:0),turn=Math.atan2(Math.sin(desired-a.heading),Math.cos(desired-a.heading));a.heading+=clamp(turn,-dt*4,dt*4);a.root.rotation.y=a.heading;a.wait=0;}
   else{
    a.wait+=dt;
    if(a.wait>1.2&&a.time>=(a.replanAt||0)){
     a.replanAt=a.time+2;const destination=home?fromDoor(a):a.target,path=navigation.findPath(a.root.position,destination,{blocked:(x,z)=>blocked(a,x,z,player)});
     if(path?.length>1){const points=[{x:a.root.position.x,y:a.root.position.y,z:a.root.position.z},...path,{...destination,y:ground.sample(destination.x,destination.z).height}];a.route=yardChildRoute(home?points.reverse():points);a.distance=home?a.route.length:0;a.wait=0;}
    }
   }
   poseWalk(a,dt,a.root.position.distanceTo(before));
   if(home?a.distance<=.001:a.distance>=a.route.length-.001){if(home)phase(a,'entering');else{phase(a,'boarding');a.boardFrom=a.root.position.clone();a.arrive=a.workStart=a.minute+1;}}
  }
  function beginHome(a){
   const destination=fromDoor(a),path=navigation.findPath(a.root.position,destination);
   if(path){a.route=yardChildRoute([{...destination,y:ground.sample(destination.x,destination.z).height},...path.reverse(),{x:a.root.position.x,y:a.root.position.y,z:a.root.position.z}]);a.distance=a.route.length;}
   else a.distance=a.route.length;release(a);phase(a,'goingHome');a.heading=a.root.rotation.y;
  }
  function update(ms,player={x:C.position.x,z:C.position.z,feet:feetY},sync=false){
   const state=gameWeather.state,minute=ms/REAL_MS_PER_GAME_MINUTE%1440,day=Math.floor(ms/(REAL_MS_PER_GAME_MINUTE*1440))+1;
   const changedSeason=lastSeason!==state.season,seek=sync||lastClock===null||day!==lastDay||changedSeason||ms<lastClock||ms-lastClock>1500,dt=seek?0:Math.min(.1,Math.max(0,(ms-lastClock)/1000));
   if(day!==lastDay||changedSeason){activities.reset();for(const a of actors){release(a);a.route=null;a.workStart=null;a.active=false;a.root.visible=false;phase(a,'inside');}}
   lastClock=ms;lastDay=day;lastSeason=state.season;activities.beginFrame();
   for(const a of actors){
    a.time=ms/1000;a.minute=minute;a.doorDemand=0;a.targets=null;
    if(seek){canonical(a,minute,state);a.heading=a.root.rotation.y;continue;}
    if(!eligible(a,state)){a.root.visible=a.active=false;release(a);phase(a,'inside');continue;}
    if(a.phase==='inside'){
     if(minute>=a.start&&minute<a.leave){if((!a.route||a.activity==='swing'&&!a.swing)&&!buildRoute(a))continue;ensure(a);phase(a,'exiting');}
     else continue;
    }
    a.age+=dt;
    if(minute>=a.leave&&!['standing','clearing','goingHome','entering','inside'].includes(a.phase)){phase(a,'standing');a.stopFrom=a.root.position.clone();a.stopYaw=a.root.rotation.y;a.stopTheta=a.swing?.theta||0;}
    if(a.phase==='exiting'){doorPose(a,a.age,false);if(a.age>=2.4){phase(a,'walking');a.distance=0;a.heading=0;}}
    else if(a.phase==='walking')walk(a,dt,player,false);
    else if(a.phase==='boarding'){
     enterActivity(a,0,ease((a.age-1.7)/1.3));const target=a.root.position.clone();
     if(a.age<1.7){const old=a.root.position.clone();a.root.position.copy(a.boardFrom).lerp(target,ease(a.age/1.7));poseWalk(a,dt,a.root.position.distanceTo(old)>0?.02:0);}
     if(a.age>=3)phase(a,'playing');
    }else if(a.phase==='playing')enterActivity(a,(minute-a.arrive)*3);
    else if(a.phase==='standing'){
     if(a.activity==='ball'){poseWalk(a,dt,0);}else enterActivity(a,a.age,a.activity==='swing'?1-ease((a.age-1.6)/1.4):1-ease(a.age/3),a.activity==='swing');
     if(a.age>=3){if(a.activity==='swing'){phase(a,'clearing');a.clearFrom=a.root.position.clone();}else beginHome(a);}
    }else if(a.phase==='clearing'){
     const before=a.root.position.clone(),sample=a.swing.sample(),p=sample.seat.clone().add(new THREE.Vector3(Math.sin(sample.yaw)*1.25,0,Math.cos(sample.yaw)*1.25));p.y=ground.sample(p.x,p.z).height;a.root.position.copy(a.clearFrom).lerp(p,ease(a.age/1.2));poseWalk(a,dt,a.root.position.distanceTo(before));if(a.age>=1.2)beginHome(a);
    }else if(a.phase==='goingHome')walk(a,dt,player,true);
    else if(a.phase==='entering'){doorPose(a,a.age,true);if(a.age>=2.4){a.root.visible=a.active=false;phase(a,'inside');a.route=null;}}
   }
   const winter=actors[4],build=state.season==='winter'&&state.snowCover>.20&&winter.workStart!==null?clamp((minute-winter.workStart)/150,0,1):0;season.setSnowmanBuild(build);
   for(const door of world.entranceDoors){const demand=Math.max(0,...actors.filter(a=>a.entrance===door.entry).map(a=>a.doorDemand||0));door.open=seek?demand:mix(door.open,demand,1-Math.exp(-dt*9));door.root.rotation.y=-door.open*Math.PI*.62;}
   for(const a of actors){a.root.userData.phase=a.phase;a.root.userData.activity=a.activity;a.root.userData.entrance=a.entrance;}
  }
  const priorUpdate=world.update,priorSync=world.updateCharacters,priorHit=world.dynamicHit;
  world.update=function(dt,player){priorUpdate?.call(this,dt,player);update(clockElapsedMs,player);};
  world.updateCharacters=function(player,sync=false){priorSync?.call(this,player,sync);if(sync)update(clockElapsedMs,player||undefined,true);};
  world.dynamicHit=function(x,z,feet=0){if(priorHit?.(x,z,feet))return true;if(probing)return false;return actors.some(a=>a.active&&Math.abs(a.root.position.y-feet)<1.4&&Math.hypot(x-a.root.position.x,z-a.root.position.z)<.50);};
  function reset(){lastClock=lastDay=lastSeason=null;activities.reset();for(const a of actors){release(a);a.route=null;a.workStart=null;a.root.visible=a.active=false;a.doorDemand=0;phase(a,'inside');}for(const d of world.entranceDoors){d.open=0;d.root.rotation.y=0;}season.setSnowmanBuild(0);}
  addEventListener('game:irina-reset',reset);
  const api={container,actors,navigation,activities,update,reset,get debug(){return {actors:actors.length,active:actors.filter(a=>a.active).map(a=>({id:a.id,phase:a.phase,activity:a.activity,entrance:a.entrance})),instantiated:actors.filter(a=>a.child).length,failures,snowman:season.snowmanBuild};}};
  world.yardChildren=api;attached=api;update(clockElapsedMs,undefined,true);return api;
 }
 addEventListener('game:timechange',()=>{if(attached&&currentLocation==='home')attached.update(clockElapsedMs,undefined,true);});
 return {attach,get current(){return attached;}};
}
const yardChildren=createYardChildren();window.yardChildren=yardChildren;
