function installPedestrians(world,id){
 if(!PEDESTRIAN_LAYOUT[id]||world.pedestrians)return;
 const navigation=createPedestrianNavigation(world,id),container=new THREE.Group();container.name='outdoor-pedestrians-'+id;world.scene.add(container);
 const actors=[],models=['man','woman1','woman2','grandpa'],grid=new Map(),terrainResults=new Map(),heightResults=new Map(),busResults=new Map(),cellSize=3,separation=.64;
 let lastClock=null,lastDay=null,lastActive=false,probing=false;
 const stats={respawns:0,recovered:0};
 for(const route of navigation.routes)for(let i=0;i<route.count;i++){
  const index=actors.length,model=models[(index+id.length)%4],root=new THREE.Group();root.name='passer-'+id+'-'+index;root.visible=false;root.userData={role:'Прохожий',model,route:route.name};container.add(root);
  actors.push({index,id:root.name,root,model,route,profile:PEDESTRIAN_PROFILES[model],offset:(i+.35)/route.count*route.length,direction:index%2?1:-1,distance:0,gait:0,walking:0,heading:0,waitingFor:null,wait:0,lane:0,laneTarget:0,character:null,active:false,pending:false,spawnWait:0,poseWait:0,walked:0,respawns:0,vx:0,vz:0,fx:0,fz:1,yieldTime:0,cell:null});
 }
 const priorUpdate=world.update,priorSync=world.updateCharacters,priorHit=world.dynamicHit;
 world.dynamicHit=(x,z,feet=0)=>!!priorHit?.(x,z,feet)||!probing&&actors.some(a=>a.active&&a.root.visible&&Math.abs(feet-a.root.position.y)<.45&&Math.hypot(x-a.root.position.x,z-a.root.position.z)<.50);
 function dynamicClear(x,z,y){probing=true;try{return !world.dynamicHit(x,z,y);}finally{probing=false;}}
 const busPoint=new THREE.Vector3();
 function busNear(x,z){
  const key=x+','+z;if(busResults.has(key))return busResults.get(key);
  for(const bus of busTransit?.fleet?.values()||[]){if(!bus.root?.visible||bus.root.parent!==world.scene)continue;bus.root.updateWorldMatrix(true,false);busPoint.set(x,1,z);bus.root.worldToLocal(busPoint);const ahead=Math.min(5,Math.max(0,bus.speed||0)*1.1);if(Math.abs(busPoint.x)<BUS_HALF_WIDTH+.6&&busPoint.z> -BUS_HALF_LENGTH-.7&&busPoint.z<BUS_HALF_LENGTH+.7+ahead){busResults.set(key,true);return true;}}
  busResults.set(key,false);return false;
 }
 const clamp=THREE.MathUtils.clamp,approach=(a,b,step)=>a+clamp(b-a,-step,step);
 function frame(actor,distance=actor.distance,lane=actor.lane){
  const p=actor.route.sample(distance),a=actor.route.sample(distance-actor.direction*.32),b=actor.route.sample(distance+actor.direction*.32);
  let dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz);if(length<.0001){dx=p.dx*actor.direction;dz=p.dz*actor.direction;length=Math.hypot(dx,dz)||1;}
  const fx=dx/length,fz=dz/length,x=p.x+fz*lane,z=p.z-fx*lane,key=x+','+z;
  if(!heightResults.has(key))heightResults.set(key,navigation.surface(x,z).height);return {x,z,y:heightResults.get(key),fx,fz};
 }
 function unindex(actor){if(actor.cell!==null)grid.get(actor.cell)?.delete(actor);actor.cell=null;}
 function index(actor){unindex(actor);if(!actor.active)return;const p=actor.root.position,key=Math.floor(p.x/cellSize)+','+Math.floor(p.z/cellSize);if(!grid.has(key))grid.set(key,new Set());grid.get(key).add(actor);actor.cell=key;}
 function neighbors(actor,radius=3.5){
  const p=actor.root.position,result=[],loX=Math.floor((p.x-radius)/cellSize),hiX=Math.floor((p.x+radius)/cellSize),loZ=Math.floor((p.z-radius)/cellSize),hiZ=Math.floor((p.z+radius)/cellSize);
  for(let x=loX;x<=hiX;x++)for(let z=loZ;z<=hiZ;z++)for(const other of grid.get(x+','+z)||[])if(other!==actor&&other.active&&Math.abs(other.root.position.y-p.y)<.45&&Math.hypot(other.root.position.x-p.x,other.root.position.z-p.z)<radius)result.push(other);return result;
 }
 function terrain(x,z){const key=x+','+z;if(!terrainResults.has(key))terrainResults.set(key,navigation.clear(x,z)&&dynamicClear(x,z,navigation.surface(x,z).height));return terrainResults.get(key);}
 function safe(actor,point,people,player){
  const p=actor.root.position,dx=point.x-p.x,dz=point.z-p.z,length=Math.hypot(dx,dz);
  let supportedY=p.y;
  for(let i=1,steps=Math.max(1,Math.ceil(length/.13));i<=steps;i++){const t=i/steps,x=p.x+dx*t,z=p.z+dz*t,y=i===steps?point.y:navigation.surface(x,z).height;
   if(Math.abs(y-supportedY)>.235||!terrain(x,z))return 'obstacle';supportedY=y;
  }
  if(busNear(point.x,point.z))return 'bus';
  function hits(x,z,radius){const sx=p.x-x,sz=p.z-z,t=length>.00001?clamp(-(sx*dx+sz*dz)/(length*length),0,1):0,old=Math.hypot(sx,sz),next=Math.hypot(point.x-x,point.z-z);
   // A pre-existing overlap may separate; it must never be deepened.
   if(old<radius-.0001)return next<old+.00001;
   return Math.hypot(sx+dx*t,sz+dz*t)<radius-.00001;
  }
  if(player&&Math.abs(player.feet-point.y)<.5&&hits(player.x,player.z,.76))return 'player';
  for(const other of people)if(other.active&&hits(other.root.position.x,other.root.position.z,separation))return 'pedestrian';return null;
 }
 function recycle(actor,recovery=false){
  unindex(actor);actor.active=false;actor.pending=true;actor.root.visible=false;actor.walking=0;actor.vx=actor.vz=0;actor.spawnWait=.25+(actor.index%5)*.07;actor.wait=0;actor.lane=actor.laneTarget=0;actor.yieldTime=0;actor.poseWait=1;actor.intent=null;actor.planWait=0;
  if(recovery)stats.recovered++;
 }
 function spawn(actor,player,distance=null){
  const base=distance??(actor.direction>0?0:actor.route.length);
  for(let i=0;i<48;i++){
   const shift=distance===null?i*.8:(i%2?1:-1)*Math.ceil(i/2)*.85,d=base+(distance===null?actor.direction*shift:shift);
   if(d<0||d>actor.route.length)continue;const p=frame(actor,d,0);
   if(!terrain(p.x,p.z)||busNear(p.x,p.z)||player&&Math.hypot(p.x-player.x,p.z-player.z)<1.1)continue;
   if(actors.some(a=>a!==actor&&a.active&&Math.abs(a.root.position.y-p.y)<.45&&Math.hypot(p.x-a.root.position.x,p.z-a.root.position.z)<.9))continue;
   actor.distance=d;actor.lane=actor.laneTarget=0;actor.root.position.set(p.x,p.y,p.z);actor.heading=Math.atan2(p.fx,p.fz);actor.root.rotation.y=actor.heading;actor.fx=p.fx;actor.fz=p.fz;actor.vx=p.fx*actor.profile.speed;actor.vz=p.fz*actor.profile.speed;
   actor.active=true;actor.pending=false;actor.wait=0;actor.waitingFor=null;actor.walking=1;actor.poseWait=1;actor.intent=null;actor.planWait=0;index(actor);
   if(distance===null){actor.respawns++;stats.respawns++;}return true;
  }
  actor.pending=true;actor.active=false;actor.root.visible=false;actor.spawnWait=.3;return false;
 }
 function steer(actor,dt,player){
  const start=actor.root.position.clone(),basis=frame(actor),people=neighbors(actor),speed=actor.profile.speed,horizon=1.15;
  let encounter=false,priority=null;
  for(const other of people){const dx=other.root.position.x-start.x,dz=other.root.position.z-start.z,ahead=dx*basis.fx+dz*basis.fz,side=Math.abs(dx*basis.fz-dz*basis.fx),dot=basis.fx*other.fx+basis.fz*other.fz;
   if(ahead>-.1&&side<1.05&&(dot<.55||speed>other.profile.speed+.05)&&ahead<3.2){encounter=true;if(!priority||other.index<priority.index)priority=other;}
  }
  const wasYielding=actor.yieldTime>0;
  if(priority&&actor.index>priority.index&&(actor.wait>.65||actor.yieldTime>0))actor.yieldTime=Math.max(actor.yieldTime,.65);
  actor.yieldTime=Math.max(0,actor.yieldTime-dt);
  const desired=encounter?.85:0,targets=[actor.laneTarget,actor.lane,desired,.33,.65,1.05,0,-.33,-.65,-1.05],seen=new Set(),safeResults=new Map();let best=null,blocked='obstacle';
  actor.planWait=wasYielding!==(actor.yieldTime>0)?0:Math.max(0,(actor.planWait||0)-dt);
  if(encounter!==actor.encountering){actor.planWait=0;actor.encountering=encounter;}
  // Keep a short-lived steering intent; movement and swept collision checks
  // still run every frame, while the larger prediction search runs at 6–8 Hz.
  if(actor.intent&&actor.planWait>0){
   const target=actor.laneTarget,factor=actor.intent.factor,distance=clamp(actor.distance+actor.direction*speed*dt*factor,0,actor.route.length),lane=approach(actor.lane,target,dt*.95),point=frame(actor,distance,lane);
   const obstruction=safe(actor,point,people,player);
   if(!obstruction){best={point,distance,lane,target,factor};if(factor===0)blocked=actor.intent.reason||'obstacle';}
  }
  if(!best){
  for(const target of targets){if(seen.has(target))continue;seen.add(target);
   for(const factor of actor.yieldTime>0?[0,-.55,1]:[1,.5,0]){
    const advance=actor.direction*speed*dt*factor,distance=clamp(actor.distance+advance,0,actor.route.length),lane=approach(actor.lane,target,dt*.95),point=frame(actor,distance,lane);
    const key=point.x+','+point.z;if(!safeResults.has(key))safeResults.set(key,safe(actor,point,people,player));
    const obstruction=safeResults.get(key);if(obstruction){if(obstruction==='bus'||obstruction==='player'||blocked==='obstacle')blocked=obstruction;continue;}
    const future=frame(actor,clamp(distance+actor.direction*speed*factor*horizon,0,actor.route.length),approach(lane,target,horizon*.95));
    let score=(1-factor)*2.3+target*target*.18+(target<-.05?.28:0)+Math.abs(target-actor.laneTarget)*.12;
    if(actor.yieldTime>0){if(factor<0)score-=2;if(factor===0)score+=Math.abs(lane-actor.lane)>.002?-2.3:.6;}
    if(encounter)score+=Math.abs(target-.85)*.55;
    if(!terrain(future.x,future.z)||!terrain((point.x+future.x)/2,(point.z+future.z)/2))score+=9;
    for(const other of people){
     const dx=point.x-other.root.position.x,dz=point.z-other.root.position.z,vx=(future.x-point.x)/horizon-other.vx,vz=(future.z-point.z)/horizon-other.vz,v2=vx*vx+vz*vz,t=v2>.00001?clamp(-(dx*vx+dz*vz)/v2,0,horizon):0;
     const closest=Math.hypot(dx+vx*t,dz+vz*t);if(closest<.9)score+=(.9-closest)**2*4+(closest<separation?4+(separation-closest)*40:0);
    }
    if(!best||score<best.score-.00001)best={point,distance,lane,target,score,factor};
   }
  }
  actor.intent=best?{factor:best.factor,reason:blocked}:null;
  const distant=Math.hypot(start.x-(player?.x??C.position.x),start.z-(player?.z??C.position.z))>28;
  actor.planWait=distant?.28+(actor.index%5)*.025:.12+(actor.index%5)*.015;
  }
  let moved=0;
  if(best){
   moved=Math.hypot(best.point.x-start.x,best.point.z-start.z);actor.distance=best.distance;actor.lane=best.lane;actor.laneTarget=best.target;
   actor.root.position.set(best.point.x,best.point.y,best.point.z);actor.fx=best.point.fx;actor.fz=best.point.fz;
   const vx=(best.point.x-start.x)/dt,vz=(best.point.z-start.z)/dt;actor.vx=THREE.MathUtils.lerp(actor.vx,vx,.45);actor.vz=THREE.MathUtils.lerp(actor.vz,vz,.45);
   actor.wait=moved>.003?0:actor.wait+dt;actor.waitingFor=moved>.003?null:blocked;
   if(moved>.001){const desiredYaw=Math.atan2(best.point.x-start.x,best.point.z-start.z),turn=Math.atan2(Math.sin(desiredYaw-actor.heading),Math.cos(desiredYaw-actor.heading));actor.heading+=clamp(turn,-dt*4.5,dt*4.5);}
   index(actor);
  }else{actor.wait+=dt;actor.waitingFor=blocked;actor.vx*=.7;actor.vz*=.7;}
  actor.root.rotation.y=actor.heading;actor.walked+=moved;actor.gait+=moved/actor.profile.stride;actor.walking=THREE.MathUtils.lerp(actor.walking,moved>.002?1:0,Math.min(1,dt*10));
  if(moved>0)window.gameMoney?.onWalk(world,id,actor,moved);
  if(actor.direction>0?actor.distance>=actor.route.length-.015:actor.distance<=.015){recycle(actor);return;}
  if(actor.wait>6&&!['player','bus'].includes(actor.waitingFor)){
   const toPlayer=Math.hypot(start.x-(player?.x??C.position.x),start.z-(player?.z??C.position.z)),view=start.clone().add(new THREE.Vector3(0,.8,0));
   if(C.isCamera){C.updateMatrixWorld();view.project(C);}
   if(toPlayer>24||C.isCamera&&(view.z<0||view.z>1||Math.abs(view.x)>1.2||Math.abs(view.y)>1.2))recycle(actor,true);
  }
 }
 function update(ms,player={x:C.position.x,z:C.position.z,feet:feetY},sync=false){
  terrainResults.clear();heightResults.clear();busResults.clear();
  const minute=ms/REAL_MS_PER_GAME_MINUTE%1440,day=Math.floor(ms/(REAL_MS_PER_GAME_MINUTE*1440))+1,scheduled=minute>=540&&minute<1320;
  const seek=sync||lastClock===null||scheduled!==lastActive||day!==lastDay||ms<lastClock||ms-lastClock>1500,dt=seek?0:Math.min(.1,Math.max(0,(ms-lastClock)/1000));lastClock=ms;lastDay=day;lastActive=scheduled;
  if(!scheduled){grid.clear();for(const a of actors){a.root.visible=false;a.active=false;a.cell=null;a.walking=0;}return;}
  if(seek){grid.clear();for(const a of actors){a.active=false;a.root.visible=false;a.cell=null;}
   for(const actor of actors){actor.wait=0;actor.yieldTime=0;actor.lane=actor.laneTarget=0;const phase=(actor.offset+(minute-540)*REAL_MS_PER_GAME_MINUTE/1000*actor.profile.speed)%actor.route.length;spawn(actor,player,actor.direction>0?phase:actor.route.length-phase);}
  }else if(dt>0)for(const actor of actors){if(actor.pending){actor.spawnWait-=dt;if(actor.spawnWait<=0)spawn(actor,player);}else if(actor.active)steer(actor,dt,player);}
  const nearest=actors.filter(a=>a.active).map(actor=>({actor,distance:Math.hypot(actor.root.position.x-(player?.x??C.position.x),actor.root.position.z-(player?.z??C.position.z))})).filter(row=>row.distance<55).sort((a,b)=>a.distance-b.distance).slice(0,sw<900?9:12),visible=new Map(nearest.map(row=>[row.actor,row.distance]));
  for(const actor of actors){
   actor.root.visible=visible.has(actor);if(!actor.root.visible)continue;
   if(!actor.character){actor.character=createPedestrianCharacter(actor.model);actor.root.add(actor.character.root);actor.poseWait=1;}
   actor.poseWait+=dt;const distance=visible.get(actor),period=distance<12?0:distance<28?1/24:1/10;
   if(seek||actor.poseWait>=period){actor.character.pose({height:actor.character.standingHeight,gait:actor.gait,walking:actor.walking,time:ms/1000,look:.025*Math.sin(ms/2700+actor.index),groundAt:(x,z)=>navigation.surface(x,z).height});actor.poseWait=0;}
   actor.root.userData.waitingFor=actor.waitingFor;actor.root.userData.walking=actor.walking;actor.root.userData.respawns=actor.respawns;
  }
 }
 world.update=function(dt,player){priorUpdate?.call(this,dt,player);update(clockElapsedMs,player,false);};
 world.updateCharacters=function(player=null,sync=false){priorSync?.call(this,player,sync);if(sync)update(clockElapsedMs,player||{x:C.position.x,z:C.position.z,feet:feetY},true);};
 function reset(){lastClock=null;lastDay=null;lastActive=false;grid.clear();stats.respawns=stats.recovered=0;for(const a of actors){a.root.visible=false;a.active=false;a.pending=false;a.cell=null;a.wait=0;a.walked=0;a.respawns=0;}}
 addEventListener('game:irina-reset',reset);
 world.pedestrians={container,actors,navigation,update,reset,schedule:{start:540,end:1320},get debug(){return {location:id,actors:actors.length,visible:actors.filter(a=>a.root.visible).length,routes:navigation.routes.map(r=>({name:r.name,count:r.count,length:r.length})),failures:navigation.failures,nodes:navigation.nodeCount,instantiated:actors.filter(a=>a.character).length,pending:actors.filter(a=>a.pending).length,...stats};}};
 update(clockElapsedMs,{x:C.position.x,z:C.position.z,feet:feetY},true);
}
