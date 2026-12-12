// Each direction has a boarding stop and an alighting stop.
const BUS_ROUTE=Object.freeze({number:'1',fare:100,doorSeconds:.9,dwellSeconds:7,travelSeconds:26,fadeDelay:4.5,fadeSeconds:1.2});
const BUS_STOPS=Object.freeze({
 college:{name:'Колледж',location:'college',line:'return',destination:'home-arrival',position:[62.7,.015,64.25],yaw:Math.PI/2},
 'college-arrival':{name:'Колледж',location:'college',line:'outbound',position:[63.2,.015,52.55],yaw:-Math.PI/2},
 home:{name:'Дом',location:'home',line:'outbound',destination:'college-arrival',position:[117.6,.05,-19.5],yaw:0},
 'home-arrival':{name:'Дом',location:'home',line:'return',position:[132.35,.05,-18.5],yaw:Math.PI}
});
const BUS_HALF_LENGTH=6.4,BUS_HALF_WIDTH=1.65;
const BUS_DOORS=[-4.32,-.367,4.915];
// Cushion centre (x, height, z) and the direction away from the backrest,
// measured in the bus mesh's local coordinate system.
const BUS_SEATS=[
 [-.90,.766,.674,Math.PI/2],[-.992,.765,1.24,0],[-.992,.765,2.125,Math.PI],
 ...[.561,1.001].map(x=>[x,.768,2.125,Math.PI]),
 ...[-.992,.561,1.001].map(x=>[x,1.095,2.92,Math.PI]),
 ...[.561,1.001].map(x=>[x,1.095,3.675,0]),
 ...[-.992,.561,1.001].map(x=>[x,1.095,-1.59,0]),
 ...[-.996,-.556,.561,1.001].flatMap(x=>[[x,1.095,-2.295,0],[x,1.095,-3.05,Math.PI]]),
 ...[-.909,-.469,-.029].map(x=>[x,1.095,-5.62,0])
];
// Each shelter gets a separate timetable, including the alighting side.
function createStopDisplay(world,stop){
 const college=stop.location==='college',boarding=!!stop.destination;
 const group=new THREE.Group();
 group.name='timetable-'+(boarding?'departure':'arrival');
 if(college){
  group.position.set(63.95,2.79,boarding?streetStops.farFront-.43:streetStops.nearFront+.43);
  group.rotation.y=boarding?Math.PI:0;
 }else{
  const market=world.scene.userData.market,shelter=market.stops[boarding?0:1];
  group.position.set(shelter.front+shelter.facing*.42,2.79,(market.stopZ1+market.stopZ2)/2);
  group.rotation.y=shelter.facing*Math.PI/2;
 }
 world.scene.add(group);
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;
 const g=canvas.getContext('2d'),map=new THREE.CanvasTexture(canvas);
 map.anisotropy=4;map.minFilter=THREE.LinearFilter;map.generateMipmaps=false;
 const casing=new THREE.Mesh(new THREE.BoxGeometry(3.36,.88,.16),new THREE.MeshLambertMaterial({color:0x24393c}));
 group.add(casing);
 const panel=new THREE.MeshBasicMaterial({map,toneMapped:false});
 for(const side of [-1,1]){
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(3.24,.81),panel);
  sign.position.z=side*.082;sign.rotation.y=side<0?Math.PI:0;group.add(sign);
 }
 let last='';
 const destination=boarding?BUS_STOPS[stop.destination].name:'Высадка';
 function update(bus,cycle,span){
  if(bus.stop.location!==currentLocation)return;
  const seconds=bus.phase<span?0:Math.max(0,Math.ceil(cycle-bus.phase));
  const pad=n=>String(n).padStart(2,'0');
  const eta=Math.floor((clockElapsedMs+seconds*1000)/REAL_MS_PER_GAME_MINUTE)%1440;
  const time=pad(Math.floor(eta/60))+':'+pad(eta%60);
  const waiting=seconds>0;
  const value=waiting?pad(Math.floor(seconds/60))+':'+pad(seconds%60):'ЗДЕСЬ';
  const detail=waiting?(bus.yielding?'УСТУПАЕТ ДОРОГУ':'ПРИБЫТИЕ В '+time):boarding?'ПОСАДКА':'ТОЛЬКО ВЫХОД';
  const key=value+detail;if(key===last)return;last=key;
  group.userData={seconds,time,detail,destination};
  g.fillStyle='#081619';g.fillRect(0,0,1024,256);
  g.fillStyle='#13343b';g.fillRect(0,0,1024,70);
  g.textBaseline='middle';g.textAlign='left';g.fillStyle='#c8e7e0';g.font='bold 39px Arial';
  g.fillText('ОСТ. '+stop.name.toUpperCase(),28,37,462);
  g.textAlign='right';g.fillStyle='#f9d28b';g.fillText(detail,998,37,484);
  g.fillStyle='#f7c65a';g.fillRect(26,96,129,133);
  g.fillStyle='#12272a';g.font='bold 101px Arial';g.textAlign='center';g.fillText(BUS_ROUTE.number,91,168);
  g.textAlign='left';g.fillStyle='#f5fcfc';g.font='bold 84px Arial';g.fillText(destination,190,166,422);
  g.textAlign='right';g.fillStyle=waiting?'#ffca6c':'#71f5ba';g.font='bold 109px monospace';g.fillText(value,998,165,352);
  map.needsUpdate=true;
 }
 return {group,update};
}

function decorateTransportBus(root){
 const boardCanvas=document.createElement('canvas');boardCanvas.width=768;boardCanvas.height=112;
 const g=boardCanvas.getContext('2d');g.fillStyle='#101715';g.fillRect(0,0,768,112);
 g.fillStyle='#ffcb69';g.font='bold 58px Arial';g.textAlign='center';g.textBaseline='middle';
 g.fillText('1  ДОМ — КОЛЛЕДЖ',384,58,742);
 const sign=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(boardCanvas)});
 const front=new THREE.Mesh(new THREE.PlaneGeometry(1.95,.284),sign);front.position.set(0,2.55,6.064);root.add(front);
 const side=new THREE.Mesh(new THREE.PlaneGeometry(1.50,.218),sign);side.position.set(-1.328,2.54,3.32);side.rotation.y=-Math.PI/2;root.add(side);
 const driver=new THREE.Object3D();driver.name='bus-driver-seat';driver.position.set(...BUS_DRIVER.seat);
 driver.userData={role:'driver',characterId:BUS_DRIVER.id,modelPending:false,dialoguePending:true,facing:'+Z'};root.add(driver);
 const shadeCanvas=document.createElement('canvas');shadeCanvas.width=64;shadeCanvas.height=128;
 const ctx=shadeCanvas.getContext('2d'),shade=ctx.createRadialGradient(32,64,8,32,64,65);
 shade.addColorStop(0,'#0007');shade.addColorStop(.65,'#0005');shade.addColorStop(1,'#0000');ctx.fillStyle=shade;ctx.fillRect(0,0,64,128);
 const shadow=new THREE.Mesh(new THREE.PlaneGeometry(3.6,12.8),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(shadeCanvas),transparent:true,depthWrite:false}));
 shadow.name='bus-contact-shadow';shadow.rotation.x=-Math.PI/2;shadow.position.y=.009;root.add(shadow);
 const marker=new THREE.Mesh(new THREE.RingGeometry(.13,.16,24),new THREE.MeshBasicMaterial({color:0xffdf9d,transparent:true,opacity:.66,side:THREE.DoubleSide,depthWrite:false}));
 marker.name='bus-seat-highlight';marker.rotation.x=-Math.PI/2;marker.visible=false;root.add(marker);
 return root;
}
function createBusTransit(){
 const doorTime=BUS_ROUTE.doorSeconds,stopSpan=BUS_ROUTE.dwellSeconds+2*doorTime;
 const half=stopSpan+BUS_ROUTE.travelSeconds,cycle=2*half,epoch=(7*60+30)*REAL_MS_PER_GAME_MINUTE/1000;
 const template=decorateTransportBus(buildTransportBus(maz203Asset)),fleet=new Map();
 const point=new THREE.Vector3(),local=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);
 const fade=document.getElementById('busFade');
 const delays={outbound:0,return:0};
 let rider=null,lastClock=null,fadeAmount=0;
 const ease=characterEase,now=()=>clockElapsedMs/1000;
 const serviceNow=line=>now()-(delays[line]??0);
 const modulo=(n,d)=>(n%d+d)%d;
 function attach(world,id){
  if(!BUS_STOPS[id]||fleet.has(id))return;
  const market=world.scene.userData.market;
  const stops=id==='college'?
   {x1:streetCrossing.left,x2:streetCrossing.right,z1:streetNear,z2:streetFar,axis:'x'}:
   {x1:market.roadNear,x2:market.roadFar,z1:market.crossZ1,z2:market.crossZ2,axis:'z'};
  for(const key of [id,id+'-arrival'])addVehicle(world,key,stops);
 }
 function addVehicle(world,id,crossing){
  const root=template.clone(true);root.name='route-1-bus-'+id;world.scene.add(root);
  const stop=BUS_STOPS[id],axis=crossing.axis,sign=axis==='x'?Math.sign(Math.sin(stop.yaw)):Math.sign(Math.cos(stop.yaw));
  const start=sign>0?crossing[axis+'1']:crossing[axis+'2'];
  const lineEnd=sign>0?crossing[axis+'2']:crossing[axis+'1'];
  const origin=stop.position[axis==='x'?0:2];
  const vehicle={root,stop,id,crossing,sign,origin,stopLine:(start-origin)*sign-BUS_HALF_LENGTH-.65,
   crossEnd:(lineEnd-origin)*sign+BUS_HALF_LENGTH,phase:0,doors:0,speed:0,stopStart:0,travel:0,yielding:false};
  vehicle.display=createStopDisplay(world,stop);
  vehicle.driver=buildBusDriver();root.getObjectByName('bus-driver-seat').add(vehicle.driver.root);
  vehicle.steering=root.getObjectByName('bus-steering-wheel');
  vehicle.panels=[];vehicle.wheels=[];
  for(const [key,motion] of Object.entries(maz203Asset.motions)){
   const group=root.getObjectByName('bus-'+key);
   if(motion.type==='door')vehicle.panels.push({group,direction:motion.direction});else vehicle.wheels.push(group);
  }
  vehicle.marker=root.getObjectByName('bus-seat-highlight');fleet.set(id,vehicle);
  updateVehicle(vehicle,serviceNow(stop.line));
 }
 const acceleration=1.5,topSpeed=7,cap=topSpeed/acceleration,capDistance=topSpeed*cap/2;
 const rollout=seconds=>seconds<cap?seconds*seconds*acceleration/2:topSpeed*(seconds-cap/2);
 const rolloutTime=distance=>distance<capDistance?Math.sqrt(2*distance/acceleration):distance/topSpeed+cap/2;
 const phaseAt=(bus,time)=>modulo(time-epoch-(bus.stop.location==='college'?0:half),cycle);
 function driveAt(phase){
  if(phase<stopSpan)return {travel:0,speed:0,visible:true};
  if(phase<half)return {travel:rollout(phase-stopSpan),speed:Math.min(topSpeed,(phase-stopSpan)*acceleration),visible:true};
  if(phase>=cycle-10)return {travel:-rollout(cycle-phase),speed:Math.min(topSpeed,(cycle-phase)*acceleration),visible:true};
  return {travel:0,speed:0,visible:false};
 }
 function pedestrianOnCrossing(bus){
  const {x1,x2,z1,z2}=bus.crossing,{x,z}=C.position;
  return !fly&&!rider&&feetY<.35&&x>=x1-.26&&x<=x2+.26&&z>=z1-.26&&z<=z2+.26;
 }
 function yieldForPedestrian(bus,elapsed,resync){
  const line=bus.stop.line,phase=phaseAt(bus,serviceNow(line)),next=driveAt(phase);
  const before=bus.travel;
  if(!next.visible)return;
  const occupied=pedestrianOnCrossing(bus);
  if(resync&&occupied&&next.speed>0&&next.travel>bus.stopLine&&next.travel<bus.crossEnd){
   const stopPhase=bus.stopLine<0?cycle-rolloutTime(-bus.stopLine):stopSpan+rolloutTime(bus.stopLine);
   delays[line]+=modulo(phase-stopPhase,cycle);
   bus.yielding=true;
   return;
  }
  if(!elapsed||!bus.root.visible||next.travel<=before)return;
  let limit=Infinity;
  if(occupied&&before<bus.crossEnd){
   limit=bus.stopLine;
   if(before>limit+.01){
    // A pedestrian can enter after the front of the bus has passed the stop line.
    const {axis}=bus.crossing,across=axis==='x'?'z':'x',lateral=bus.stop.position[axis==='x'?2:0];
    const ahead=(C.position[axis]-bus.origin)*bus.sign;
    limit=Math.abs(C.position[across]-lateral)<=BUS_HALF_WIDTH+.35&&ahead>=before?
     Math.max(before,ahead-BUS_HALF_LENGTH-.65):Infinity;
   }
  }
  const gap=Math.max(0,limit-before);
  const allowedSpeed=Math.min((next.travel-before)/elapsed,Math.sqrt(2*2.8*gap),bus.speed+2.4*elapsed);
  const allowed=before+Math.min(gap,allowedSpeed*elapsed);
  if(allowed>=next.travel-1e-6)return;
  const allowedPhase=allowed<0?cycle-rolloutTime(-allowed):stopSpan+rolloutTime(allowed);
  delays[line]+=Math.max(0,phase-allowedPhase);
  bus.yielding=Number.isFinite(limit);
 }
 function updateVehicle(bus,time,elapsed=0){
  const phase=phaseAt(bus,time),{travel,speed,visible}=driveAt(phase);
  const previous=bus.travel;
  bus.phase=phase;bus.stopStart=time-phase;
  if(phase<stopSpan){
   bus.doors=phase<doorTime?ease(phase/doorTime):phase<stopSpan-doorTime?1:1-ease((phase-(stopSpan-doorTime))/doorTime);
  }else bus.doors=0;
  bus.speed=elapsed&&bus.root.visible&&visible&&travel>=previous&&speed>0?
   Math.min(topSpeed,(travel-previous)/elapsed):speed;
  bus.travel=travel;bus.root.visible=visible;
  bus.root.position.set(...bus.stop.position);bus.root.rotation.set(0,bus.stop.yaw,0);
  bus.root.position.x+=Math.sin(bus.stop.yaw)*travel;bus.root.position.z+=Math.cos(bus.stop.yaw)*travel;
  for(const {group,direction} of bus.panels)group.rotation.y=direction*1.38*bus.doors;
  for(const wheel of bus.wheels)wheel.rotation.x=travel/.470;
  if(bus.root.visible&&bus.stop.location===currentLocation){
   const turn=bus.driver.sample(time,{speed:bus.speed,doors:bus.doors,phase});
   bus.steering.quaternion.setFromAxisAngle(new THREE.Vector3(0,.946,-.324).normalize(),turn);
  }
  bus.root.updateWorldMatrix(true,false);
 }
 function current(){return fleet.get(currentLocation)}
 function activeBuses(){return [current(),fleet.get(currentLocation+'-arrival')].filter(Boolean);}
 function doorsOpen(bus){return bus&&bus.root.visible&&bus.phase<stopSpan-doorTime&&bus.doors>.88}
 function canBoard(bus){return bus?.stop.destination&&doorsOpen(bus)}
 const canPayFare=()=>(window.gameCash?.balance??0)>=BUS_ROUTE.fare;
 const fareLabel=BUS_ROUTE.fare+' ТИККов';
 function audibleBus(){
  const buses=activeBuses().filter(bus=>bus.root.visible);
  return buses.reduce((nearest,bus)=>!nearest||C.position.distanceToSquared(bus.root.position)<C.position.distanceToSquared(nearest.root.position)?bus:nearest,null);
 }
 function toLocal(bus,world,out=local){return bus.root.worldToLocal(out.copy(world))}
 function worldAt(bus,p){return bus.root.localToWorld(p.clone())}
 function floorAt(z){return z< -1.42?.725:z>2.65&&z<4.15?.725:.285}
 function nearestSeat(position){
  let index=0,distance=Infinity,score=Infinity;
  const view=yaw-rider.bus.stop.yaw;
  BUS_SEATS.forEach(([x,y,z],i)=>{
   const dx=x-position.x,dz=z-position.z,d=Math.hypot(dx,dz);
   // Looking down at a cushion can select a window seat behind the aisle seat.
   const dy=y+.10-position.y,forward=-Math.sin(view)*dx-Math.cos(view)*dz;
   const aim=(Math.cos(pitch)*forward+Math.sin(pitch)*dy)/Math.hypot(d,dy);
   const cost=(d>=1.65?5:0)+(aim>.965?1-aim+d*.003:1+d+(1-forward/(d||1))*.55);
   if(cost<score){score=cost;index=i;distance=d;}
  });
  return {index,distance};
 }
 function setPassengerUI(aboard){
  locationButton.style.display=aboard?'none':'';
  if(aboard){fb.style.display=ub.style.display=db.style.display='none';fly=0;vy=0}
  else updateFlyUI();
 }
 function beginMotion(kind,points,durations){
  const segments=[];let total=0,previous=rider.local.clone();
  points.forEach((p,i)=>{segments.push({from:previous,to:p,start:total,end:total+durations[i]});total+=durations[i];previous=p});
  rider.motion={kind,segments,start:now(),duration:total};resetInput();
 }
 function board(bus,door){
  const doorZ=BUS_DOORS[door];
  if(window.firstDay&&!firstDay.canBoard(bus?.id))return false;
  if(rider||!canBoard(bus)||!canPayFare()||!Number.isFinite(doorZ)||fly||Math.abs(C.position.y-1.7)>.4)return false;
  const p=toLocal(bus,C.position,new THREE.Vector3());
  if(p.x>-.65||p.x< -3.1||Math.hypot(p.x+1.55,p.z-doorZ)>=1.65)return false;
  const to=new THREE.Vector3(-.10,floorAt(doorZ)+1.7,doorZ);
  rider={bus,origin:bus.id,destination:bus.stop.destination,local:p,seat:null,seated:false,arrived:false,
   departure:bus.stopStart+stopSpan,arrival:bus.stopStart+half,transferred:false,motion:null};
  if(!window.gameCash.spend(BUS_ROUTE.fare,'bus-fare')){rider=null;return false;}
  closeDoorChoices();setPassengerUI(true);beginMotion('board',[to],[.68]);
  yaw=bus.stop.yaw+Math.PI;pitch=0;
  showNotice('Оплачено '+fareLabel+' · Следующая остановка: '+BUS_STOPS[rider.destination].name+'.',3400);
  return true;
 }
 function sit(index,automatic=false){
  if(!rider||rider.motion?.kind==='exit'||rider.seated)return false;
  index??=nearestSeat(rider.local).index;const seat=BUS_SEATS[index];
  if(!seat)return false;
  rider.seat=index;rider.seated=true;rider.seatYaw=seat[3];rider.sitAmount=0;
  // Сначала шаг в проход у ряда, затем плавное опускание на подушку.
  const aisle=new THREE.Vector3(.03,floorAt(seat[2])+1.7,seat[2]);
  const offset=PLAYER_CHARACTER.eyeForward-.035;
  const eye=new THREE.Vector3(seat[0]+Math.sin(seat[3])*offset,seat[1]+.79,seat[2]+Math.cos(seat[3])*offset);
  const walk=Math.max(.20,Math.min(.75,Math.abs(rider.local.z-seat[2])/2.2));
  beginMotion('sit',[aisle,eye],[walk,.72]);
  rider.motion.startYaw=yaw;
  const angle=rider.bus.stop.yaw+seat[3]+Math.PI-yaw;
  rider.motion.turn=Math.atan2(Math.sin(angle),Math.cos(angle));
  rider.motion.startPitch=pitch;
  showNotice(automatic?'Автобус отправляется. Вы заняли свободное место.':'Вы заняли место. Следующая остановка: '+BUS_STOPS[rider.destination].name+'.',2600);
  return true;
 }
 function finishExit(position){
  const bus=rider.bus,arrived=rider.arrived;
  C.position.copy(worldAt(bus,position));rider=null;feetY=activeWorld.walkGroundAt?.(C.position.x,C.position.z,null)??0;
  C.position.y=feetY+1.7;fadeAmount=0;fade.style.opacity='0';fade.style.visibility='hidden';
  resetInput();setPassengerUI(false);
  showNotice(arrived?'Остановка «'+bus.stop.name+'». Вы приехали.':'Вы вышли из автобуса.',2400);
 }
 function exit(){
  if(!rider||!doorsOpen(rider.bus)||rider.motion||fadeAmount>.08)return false;
  const bus=rider.bus,p=rider.local,door=BUS_DOORS.reduce((a,b)=>Math.abs(b-p.z)<Math.abs(a-p.z)?b:a);
  const aisle=new THREE.Vector3(.03,floorAt(p.z)+1.7,p.z),vestibule=new THREE.Vector3(-.45,floorAt(door)+1.7,door);
  const outside=new THREE.Vector3(-2.08,1.7-bus.root.position.y,door);
  rider.exitHoldAt=bus.stopStart+stopSpan-doorTime-.045;
  beginMotion('exit',[aisle,vestibule,outside],[rider.seated?.40:.18,Math.max(.25,Math.abs(p.z-door)/2.1),.82]);
  return true;
 }
 function sampleMotion(){
  const motion=rider?.motion;if(!motion)return;
  const elapsed=now()-motion.start;
  if(motion.kind==='sit'){
   const t=ease(THREE.MathUtils.clamp(elapsed/motion.duration,0,1));
   rider.sitAmount=ease(THREE.MathUtils.clamp((elapsed-motion.segments[0].end)/.72,0,1));
   yaw=motion.startYaw+motion.turn*t;pitch=THREE.MathUtils.lerp(motion.startPitch,-.09,t);
  }else if(motion.kind==='exit'&&rider.seated)rider.sitAmount=1-ease(Math.min(1,elapsed/.4));
  const segment=motion.segments.find(s=>elapsed<s.end);
  if(segment){
   const t=ease((elapsed-segment.start)/(segment.end-segment.start));
   rider.local.copy(segment.from).lerp(segment.to,t);
  }else{
   rider.local.copy(motion.segments.at(-1).to);rider.motion=null;
   if(motion.kind==='exit')finishExit(rider.local.clone());
  }
 }
 function savedPlatform(bus){
  const p=worldAt(bus,new THREE.Vector3(-2.20,1.7-bus.root.position.y,BUS_DOORS[1]));
  return {position:p.toArray(),yaw:bus.stop.yaw+Math.PI/2,pitch:0,feetY:0,fly:0};
 }
 function transfer(present){
  const old=rider.bus,viewYaw=yaw-old.stop.yaw,viewPitch=pitch;
  const destination=BUS_STOPS[rider.destination];
  function arrive(){
   if(!switchLocation(destination.location,{fresh:true,busTransfer:true,deferRender:present}))return false;
   locations[old.stop.location].state=savedPlatform({...old,root:stationRoot(old)});
   rider.bus=fleet.get(rider.destination);rider.transferred=true;
   updateVehicle(rider.bus,serviceNow(destination.line));yaw=rider.bus.stop.yaw+viewYaw;pitch=viewPitch;
   C.position.copy(worldAt(rider.bus,rider.local));feetY=floorAt(rider.local.z);C.rotation.set(pitch,yaw,0);
   return true;
  }
  if(present)void sceneLoading.run(destination.location,arrive,{bus:true});
  else arrive();
 }
 function stationRoot(bus){
  const root=new THREE.Object3D();root.position.set(...bus.stop.position);root.rotation.y=bus.stop.yaw;root.updateMatrixWorld(true);return root;
 }
 function update(dt=0,sync=false,present=false){
  const time=now();
  const jump=lastClock!==null&&(time<lastClock-.1||time-lastClock>.5);
  if((sync||jump)&&!rider){
   delays.outbound=delays.return=0;
   for(const bus of fleet.values())bus.yielding=false;
  }
  const elapsed=sync||jump||lastClock===null?0:Math.max(0,time-lastClock);
  lastClock=time;
  for(const bus of activeBuses()){
   bus.yielding=false;
   yieldForPedestrian(bus,elapsed,sync||jump);
  }
  const line=rider?.bus.stop.line;
  let service=serviceNow(line);
  if(rider?.motion?.kind==='exit'&&service>rider.exitHoldAt){
   delays[line]+=service-rider.exitHoldAt;
   service=rider.exitHoldAt;
  }
  for(const bus of fleet.values())updateVehicle(bus,serviceNow(bus.stop.line),elapsed);
  const bus=current();
  if(rider){
   if(!rider.arrived&&service>=rider.departure-doorTime&&!rider.seated&&rider.motion?.kind!=='exit')sit(undefined,true);
   if(present&&service>=rider.departure+BUS_ROUTE.fadeDelay&&service<rider.arrival+BUS_ROUTE.fadeSeconds)
    sceneLoading.showBus(BUS_STOPS[rider.destination].location);
   if(!rider.transferred&&service>=rider.arrival-2&&rider.motion?.kind!=='exit'){
    transfer(present);if(present)return;
   }
   if(service>=rider.arrival&&!rider.arrived){rider.arrived=true;showNotice('Остановка «'+BUS_STOPS[rider.destination].name+'». Нажмите E или кнопку, чтобы выйти.',4200)}
   if(rider.arrived&&!rider.motion&&service>=rider.arrival+stopSpan-doorTime-.1){
    if(!exit()){
     const station=rider.bus;
     station.root.position.set(...station.stop.position);station.root.updateMatrixWorld(true);
     finishExit(new THREE.Vector3(-2.08,1.7-station.root.position.y,BUS_DOORS[1]));
     updateVehicle(station,service);
    }
   }
   sampleMotion();
   if(rider){
    const departureFade=ease((service-rider.departure-BUS_ROUTE.fadeDelay)/BUS_ROUTE.fadeSeconds);
    const arrivalFade=1-ease((service-rider.arrival)/BUS_ROUTE.fadeSeconds);
    fadeAmount=Math.min(departureFade,arrivalFade);
    C.position.copy(worldAt(rider.bus,rider.local));feetY=floorAt(rider.local.z);
   }
  }else if(!sync&&bus&&canBoard(bus)&&canPayFare()&&!fly&&Math.abs(C.position.y-1.7)<.4){
   toLocal(bus,C.position,point);
   const door=BUS_DOORS.findIndex(z=>Math.abs(point.z-z)<.48);
   if(door>=0&&point.x> -1.30&&point.x<-.65)board(bus,door);
  }
  if(!rider)fadeAmount=0;
  fade.style.opacity=String(fadeAmount);fade.style.visibility=fadeAmount>.001?'visible':'hidden';
  fade.setAttribute('aria-hidden',String(fadeAmount<.98));
  for(const vehicle of fleet.values())vehicle.marker.visible=false;
  if(rider&&!rider.seated&&!rider.motion){
   const nearest=nearestSeat(rider.local),s=BUS_SEATS[nearest.index];
   rider.bus.marker.visible=nearest.distance<1.65;rider.bus.marker.position.set(s[0],s[1]+.02,s[2]);
  }
  for(const vehicle of activeBuses())vehicle.display.update(vehicle,cycle,stopSpan);
 }
 function target(){
  if(rider){
   if(rider.motion||fadeAmount>.08)return null;
   if(rider.arrived||rider.seated)return doorsOpen(rider.bus)?{id:'bus-exit',action:'busExit',allowed:true,caption:'Выйти',hint:'Выйти из автобуса · Нажмите / E'}:null;
   const door=BUS_DOORS.some(z=>Math.abs(rider.local.z-z)<.58);
   if(doorsOpen(rider.bus)&&door&&rider.local.x<-.88)return {id:'bus-exit',action:'busExit',allowed:true,caption:'Выйти',hint:'Выйти из автобуса · Нажмите / E'};
   const nearest=nearestSeat(rider.local);
   if(nearest.distance<1.65)return {id:'bus-seat-'+nearest.index,action:'busSeat',seat:nearest.index,allowed:true,caption:'Сесть',hint:'Сесть на свободное сиденье · Нажмите / E'};
   return null;
  }
  const bus=current();if(!canBoard(bus)||Math.abs(C.position.y-1.7)>.4)return null;
  toLocal(bus,C.position,point);
  if(point.x>-.9||point.x< -3.1)return null;
  let best=-1,distance=Infinity;
  BUS_DOORS.forEach((z,i)=>{const d=Math.hypot(point.x+1.55,point.z-z);if(d<distance){distance=d;best=i}});
  if(distance>=1.65)return null;
  const allowed=canPayFare(),restriction=allowed?null:'Для проезда нужно '+fareLabel+' наличными.';
  return {id:'bus-board-'+best,action:'busBoard',door:best,allowed,restriction,caption:allowed?'Войти':'Нет денег',
   hint:restriction||'До остановки «'+BUS_STOPS[bus.stop.destination].name+'» · '+fareLabel+' · E или кнопка'};
 }
 function act(target){
  if(!target)return false;
  if(target.action==='busBoard')return board(current(),target.door);
  if(target.action==='busSeat')return sit(target.seat);
  if(target.action==='busExit')return exit();
  return false;
 }
 function move(dx,dz,dt){
  if(!rider)return;
  if(!rider.motion&&!rider.seated&&fadeAmount<.01){
   point.set(dx,0,dz).applyAxisAngle(up,-rider.bus.stop.yaw);
   const length=Math.hypot(point.x,point.z),limit=2.2*dt;if(length>limit)point.multiplyScalar(limit/length);
   const next=rider.local.clone().add(point),door=BUS_DOORS.find(z=>Math.abs(next.z-z)<.54);
   const vestibule=door!==undefined;
   if(doorsOpen(rider.bus)&&vestibule&&next.x< -1.25){finishExit(new THREE.Vector3(-2.08,1.7-rider.bus.root.position.y,door));return}
   const walkable=(x,z)=>{
    const atDoor=BUS_DOORS.find(d=>Math.abs(z-d)<.54),bounds=atDoor===undefined?[-.26,.26]:[-1.25,atDoor>4?.05:.35];
    return z>=-4.76&&z<=4.75&&x>=bounds[0]&&x<=bounds[1];
   };
   const x=rider.local.x+point.x,z=rider.local.z+point.z;
   if(walkable(x,rider.local.z))rider.local.x=x;
   if(walkable(rider.local.x,z))rider.local.z=z;
   rider.local.y+=(floorAt(rider.local.z)+1.7-rider.local.y)*Math.min(1,dt*14);
  }
  if(rider)C.position.copy(worldAt(rider.bus,rider.local));
 }
 function blocks(x,z,feet){
  if(rider||feet>3)return false;
  return activeBuses().some(bus=>{
   if(!bus.root.visible)return false;
   toLocal(bus,point.set(x,feet,z),local);
   if(Math.abs(local.x)>BUS_HALF_WIDTH||Math.abs(local.z)>BUS_HALF_LENGTH||local.y>2.9)return false;
   return !(canBoard(bus)&&canPayFare()&&local.x<-.65&&BUS_DOORS.some(d=>Math.abs(local.z-d)<.48));
  });
 }
 return {attach,update,move,target,act,blocks,audibleBus,get aboard(){return !!rider},
  get fade(){return fadeAmount},get rider(){return rider},get fleet(){return fleet},
  get timing(){const line=(rider?.bus??current())?.stop.line;return {stopSpan,half,cycle,service:serviceNow(line),delay:delays[line]??0}}};
}
