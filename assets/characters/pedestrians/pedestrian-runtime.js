const PEDESTRIAN_PROFILES={man:{motion:'natural',speed:1.22,stride:1.35},woman1:{motion:'female',speed:1.08,stride:1.22},woman2:{motion:'walk',speed:1.18,stride:1.18},grandpa:{motion:'grandpa',speed:.78,stride:2.34}};
const pedestrianResources=new Map(),pedestrianAssetsById=new Map(pedestrianAssets.map(asset=>[asset.id,asset]));
let pedestrianSharedShadow=null,pedestrianSerial=0;
function createPedestrianCharacter(id){
 const asset=pedestrianAssetsById.get(id),profile=PEDESTRIAN_PROFILES[id],clip=profile.motion==='natural'?studentWalkMotion:pedestrianMotions[profile.motion],cached=pedestrianResources.get(id);
 const data=cached?{...asset,...pedestrianRigStub,joints:asset.joints}:asset;
 const model=buildClassroomCharacter(data,'pedestrian-'+id+'-'+(++pedestrianSerial),asset.joints[0][2][1],profile.stride,undefined,{clip,bodySway:id==='grandpa'?.76:.85,armSwing:id==='grandpa'?.72:.83});
 if(cached){
  const material=model.mesh.material;model.mesh.geometry.dispose();for(const key of ['map','normalMap','roughnessMap','metalnessMap','emissiveMap'])if(material[key]&&!cached.textures.has(material[key])){material[key].image.onload=null;material[key].dispose();}material.dispose();model.mesh.geometry=cached.geometry;model.mesh.material=cached.material;
 }else{model.mesh.material.normalScale.set(.55,.55);pedestrianResources.set(id,{geometry:model.mesh.geometry,material:model.mesh.material,textures:new Set(['map','normalMap','roughnessMap','metalnessMap','emissiveMap'].map(k=>model.mesh.material[k]))});}
 model.root.userData={role:'Прохожий',model:id,walkSource:clip.sourceClip||clip.source};
 if(!pedestrianSharedShadow){const temporary=new THREE.Group();pedestrianSharedShadow=createClassroomCharacterShadow(temporary);temporary.remove(pedestrianSharedShadow);}
 const shadow=pedestrianSharedShadow.clone();shadow.position.y=.012;model.root.add(shadow);model.pose({height:model.standingHeight,walking:0,time:0});return model;
}
function installPedestrians(world,id){
 // Interior crowds and all story characters retain their own controllers.
 if(!PEDESTRIAN_LAYOUT[id]||world.pedestrians)return;
 const navigation=createPedestrianNavigation(world,id),container=new THREE.Group();container.name='outdoor-pedestrians-'+id;world.scene.add(container);
 const actors=[],models=['man','woman1','woman2','grandpa'];let lastClock=null,lastDay=null,lastActive=false,probing=false;
 for(const route of navigation.routes)for(let i=0;i<route.count;i++){
  const index=actors.length,model=models[(index+id.length)%4],profile=PEDESTRIAN_PROFILES[model],root=new THREE.Group();root.name='passer-'+id+'-'+index;root.visible=false;root.userData={role:'Прохожий',model,route:route.name};container.add(root);
  actors.push({index,id:root.name,root,model,route,profile,offset:(i+.35)/route.count*route.length,direction:index%2?1:-1,distance:0,gait:0,walking:0,heading:0,waitingFor:null,wait:0,lane:0,character:null,active:false});
 }
 const priorUpdate=world.update,priorSync=world.updateCharacters,priorHit=world.dynamicHit;
 world.dynamicHit=(x,z,feet=0)=>!!priorHit?.(x,z,feet)||!probing&&actors.some(actor=>actor.root.visible&&Math.abs(feet-actor.root.position.y)<.45&&Math.hypot(x-actor.root.position.x,z-actor.root.position.z)<.50);
 function dynamicClear(x,z,y){probing=true;try{return !world.dynamicHit?.(x,z,y);}finally{probing=false;}}
 const busPoint=new THREE.Vector3();
 function busNear(x,z){
  for(const bus of busTransit?.fleet?.values()||[]){if(!bus.root?.visible||bus.root.parent!==world.scene)continue;bus.root.updateWorldMatrix(true,false);busPoint.set(x,1,z);bus.root.worldToLocal(busPoint);const ahead=Math.min(5,Math.max(0,bus.speed||0)*1.1);if(Math.abs(busPoint.x)<BUS_HALF_WIDTH+.6&&busPoint.z> -BUS_HALF_LENGTH-.7&&busPoint.z<BUS_HALF_LENGTH+.7+ahead)return true;}
  return false;
 }
 function update(ms,player={x:C.position.x,z:C.position.z,feet:feetY},sync=false){
  const minute=ms/REAL_MS_PER_GAME_MINUTE%1440,day=Math.floor(ms/(REAL_MS_PER_GAME_MINUTE*1440))+1,active=minute>=540&&minute<1320;
  const seek=sync||lastClock===null||active!==lastActive||day!==lastDay||ms<lastClock||ms-lastClock>1500,dt=seek?0:Math.min(.1,Math.max(0,(ms-lastClock)/1000));lastClock=ms;lastDay=day;lastActive=active;
  if(!active){for(const actor of actors){actor.root.visible=false;actor.active=false;actor.walking=0;}return;}
  for(const actor of actors){
   actor.active=true;actor.waitingFor=null;
   if(seek){
    actor.distance=actor.offset+((minute-540)*REAL_MS_PER_GAME_MINUTE/1000*actor.profile.speed)*actor.direction;actor.wait=0;actor.lane=0;
    for(let n=0;n<40;n++){
     const p=actor.route.sample(actor.distance),overlap=actors.some(other=>other.index<actor.index&&Math.hypot(p.x-other.root.position.x,p.z-other.root.position.z)<.85);
     if(!overlap&&dynamicClear(p.x,p.z,p.y)&&!busNear(p.x,p.z)&&(!player||Math.hypot(p.x-player.x,p.z-player.z)>.9))break;
     actor.distance+=actor.direction*.9;
    }
    actor.gait=Math.abs(actor.distance)/actor.profile.stride;
   }
   const start=actor.route.sample(actor.distance),ahead=actor.route.sample(actor.distance+actor.direction*.20),dx=ahead.x-start.x,dz=ahead.z-start.z,desired=Math.atan2(dx,dz);
   const delta=Math.atan2(Math.sin(desired-actor.heading),Math.cos(desired-actor.heading));actor.heading=seek?desired:actor.heading+THREE.MathUtils.clamp(delta,-dt*3.2,dt*3.2);
   let proposedDistance=actor.distance+actor.direction*actor.profile.speed*dt,point=actor.route.sample(proposedDistance),moved=0;
   if(!seek&&Math.abs(delta)>1.0){proposedDistance=actor.distance;point=start;actor.waitingFor='turn';}
   const length=Math.hypot(dx,dz)||1,sideX=-dz/length,sideZ=dx/length;
   function free(offset){const x=point.x+sideX*offset,z=point.z+sideZ*offset,y=navigation.surface(x,z).height;
    if(!navigation.clear(x,z)||!dynamicClear(x,z,y))return false;
    if(player&&Math.abs(player.feet-y)<.5&&Math.hypot(x-player.x,z-player.z)<.72){actor.waitingFor='player';return false;}
    if(actors.some(other=>other!==actor&&other.active&&Math.abs(other.root.position.y-y)<.45&&Math.hypot(x-other.root.position.x,z-other.root.position.z)<.62)){actor.waitingFor='pedestrian';return false;}
    if(busNear(x,z)){actor.waitingFor='bus';return false;}return true;
   }
   let offset=actor.lane,clear=seek||free(offset);
   if(!clear&&actor.wait>.6&&actor.waitingFor!=='bus')for(const candidate of [.46,-.46,.72,-.72])if(free(candidate)){offset=candidate;clear=true;break;}
   const lane=THREE.MathUtils.lerp(actor.lane,offset,Math.min(1,dt*3));
   // Make room sideways before trying to advance into an oncoming pedestrian.
   if(clear&&!seek&&lane!==offset&&!free(lane)){proposedDistance=actor.distance;point=start;clear=free(lane);}
   if(clear){
    if(!seek){moved=Math.abs(proposedDistance-actor.distance);actor.distance=proposedDistance;actor.wait=0;}
    actor.lane=lane;
    actor.root.position.set(point.x+sideX*actor.lane,navigation.surface(point.x+sideX*actor.lane,point.z+sideZ*actor.lane).height,point.z+sideZ*actor.lane);
   }else{actor.wait+=dt;actor.waitingFor||='obstacle';}
   if(seek){actor.root.position.set(start.x,start.y,start.z);actor.gait=actor.offset/actor.profile.stride;}
   actor.gait+=moved/actor.profile.stride;actor.root.rotation.y=actor.heading;actor.walking=seek?1:THREE.MathUtils.lerp(actor.walking,moved>.001?1:0,Math.min(1,dt*10));
   if(moved>0)window.gameMoney?.onWalk(world,id,actor,moved);
  }
  const nearest=actors.map(actor=>({actor,distance:Math.hypot(actor.root.position.x-(player?.x??C.position.x),actor.root.position.z-(player?.z??C.position.z))})).filter(row=>row.distance<55).sort((a,b)=>a.distance-b.distance).slice(0,sw<900?18:24),visible=new Set(nearest.map(row=>row.actor));
  for(const actor of actors){
   actor.root.visible=visible.has(actor);if(!actor.root.visible)continue;
   if(!actor.character){actor.character=createPedestrianCharacter(actor.model);actor.root.add(actor.character.root);}
   actor.character.pose({height:actor.character.standingHeight,gait:actor.gait,walking:actor.walking,time:ms/1000,look:.025*Math.sin(ms/2700+actor.index)});
   actor.root.userData.waitingFor=actor.waitingFor;actor.root.userData.walking=actor.walking;
  }
 }
 world.update=function(dt,player){priorUpdate?.call(this,dt,player);update(clockElapsedMs,player,false);};
 world.updateCharacters=function(player=null,sync=false){priorSync?.call(this,player,sync);if(sync)update(clockElapsedMs,player||{x:C.position.x,z:C.position.z,feet:feetY},true);};
 const reset=()=>{lastClock=null;lastDay=null;for(const actor of actors){actor.root.visible=false;actor.active=false;actor.wait=0;}};
 addEventListener('game:irina-reset',reset);
 world.pedestrians={container,actors,navigation,update,reset,schedule:{start:540,end:1320},get debug(){return {location:id,actors:actors.length,visible:actors.filter(a=>a.root.visible).length,routes:navigation.routes.map(r=>({name:r.name,count:r.count,length:r.length})),failures:navigation.failures,nodes:navigation.nodeCount,instantiated:actors.filter(a=>a.character).length};}};
 update(clockElapsedMs,{x:C.position.x,z:C.position.z,feet:feetY},true);
}
