const STREET_TRAFFIC = {
 college:{axis:'x',start:-130,end:144,edges:[51,66],crossing:[70,73.6],lanes:[61,55.9],height:.011},
 home:{axis:'z',start:-238,end:225,edges:[116,134],crossing:[-12.10,-9.37],lanes:[122,128],height:.055}
};

function installStreetTraffic(world,id){
 const road=STREET_TRAFFIC[id];
 if(!road||world.streetTraffic)return;
 const {axis,start,end,edges,crossing,lanes,height}=road, across=axis==='x'?'z':'x', length=end-start;
 const container=new THREE.Group();container.name='street-traffic-'+id;world.scene.add(container);
 const cars=[createStreetCar('sedan',0x3c586a,true),createStreetCar('hatchback',0x9a4c43,true)];
 cars.forEach((car,index)=>{
  Object.assign(car,{index,lane:index,progress:0,speed:0,cruise:index?8.8:9.8,active:false,braking:false,clearDelay:0});
  car.root.name='moving-street-car-'+index;car.root.visible=false;container.add(car.root);
 });
 let lastClock=null;
 const toDistance=(lane,coordinate)=>lane===0?coordinate-start:end-coordinate;
 const crossStart=lanes.map((_,i)=>toDistance(i,crossing[i]));
 const crossEnd=lanes.map((_,i)=>toDistance(i,crossing[1-i]));
 const activeVehicles=()=>busTransit?.fleet?.values()||[];
 const night=minute=>minute<420||minute>=1260;

 function setPosition(car,light){
  const direction=car.lane===0?1:-1;
  car.root.position[axis]=direction>0?start+car.progress:end-car.progress;
  car.root.position[across]=lanes[car.lane];car.root.position.y=height;
  car.root.rotation.y=axis==='x'?direction*Math.PI/2:direction>0?0:Math.PI;
  car.head.visible=car.tail.visible=light;car.brakes.visible=car.braking;
 }
 function spawn(car,lane,progress,light,speed=0){
  Object.assign(car,{lane,progress,speed,active:true,braking:false,clearDelay:0});
  car.wheels.forEach(wheel=>{wheel.rotation.x=progress/car.wheelRadius;});
  car.root.visible=true;setPosition(car,light);
 }
 function remove(car){car.active=false;car.root.visible=false;}
 function pedestrians(player){
  const people=[];
  if(!fly&&!busTransit?.aboard&&player.feet<.55)people.push(player);
  for(const person of world.pedestrians?.actors||[]){
   if(person.active&&person.root.position.y<.55)people.push(person.root.position);
  }
  return people.filter(person=>person[across]>=edges[0]-.40&&person[across]<=edges[1]+.40);
 }
 function crossingOccupied(people){
  return people.some(person=>person[axis]>=crossing[0]-.30&&person[axis]<=crossing[1]+.30);
 }
 function placeAfterTimeChange(car,people,buses,light,clock){
  const lane=car.lane, stop=crossStart[lane]-car.halfLength-.85;
  let progress=8+(clock*.001*car.cruise+car.index*length*.37)%(length-16);
  const avoidCrossing=crossingOccupied(people)&&progress>stop&&progress<crossEnd[lane]+car.halfLength+.9;
  if(avoidCrossing)progress=stop;
  const laneX=lanes[lane];
  const blocked=distance=>people.some(p=>Math.abs(p[across]-laneX)<car.halfWidth+.62&&
   Math.abs(toDistance(lane,p[axis])-distance)<car.halfLength+1.4)||buses.some(bus=>
   Math.abs(bus.root.position[across]-laneX)<BUS_HALF_WIDTH+car.halfWidth+.2&&
   Math.abs(toDistance(lane,bus.root.position[axis])-distance)<BUS_HALF_LENGTH+car.halfLength+2.5);
  while(progress>0&&blocked(progress))progress=Math.max(0,progress-15);
  spawn(car,lane,progress,light,avoidCrossing?0:car.cruise);
 }
 function gapAhead(car,people,buses,occupied,dt){
  const lane=car.lane, stop=crossStart[lane]-car.halfLength-.85, lanePosition=lanes[lane];
  let limit=Infinity;
  car.clearDelay=occupied?.46:Math.max(0,car.clearDelay-dt);
  if(car.clearDelay>0&&car.progress<=stop+.01)limit=stop;
  // Late arrivals and people on the lane outside the marked crossing also get space.
  for(const person of people){
   const at=toDistance(lane,person[axis]);
   if(at>=car.progress&&Math.abs(person[across]-lanePosition)<car.halfWidth+.58)
    limit=Math.min(limit,at-car.halfLength-.85);
  }
  for(const bus of buses){
   const at=toDistance(lane,bus.root.position[axis]);
   if(at>=car.progress&&Math.abs(bus.root.position[across]-lanePosition)<BUS_HALF_WIDTH+car.halfWidth+.2)
    limit=Math.min(limit,at-BUS_HALF_LENGTH-car.halfLength-2.2);
  }
  for(const other of cars){
   if(other!==car&&other.active&&other.lane===lane&&other.progress>car.progress)
    limit=Math.min(limit,other.progress-other.halfLength-car.halfLength-2.2);
  }
  return Math.max(0,limit-car.progress);
 }
 function update(clock,dt,player,seek=false){
  const minute=clock/REAL_MS_PER_GAME_MINUTE%1440, sparse=night(minute), light=minute<450||minute>=1110;
  const people=pedestrians(player), occupied=crossingOccupied(people);
  const buses=[...activeVehicles()].filter(bus=>bus.root.visible&&bus.root.parent===world.scene);
  if(seek||lastClock===null||clock<lastClock){
   const overnightLane=(Math.floor(clock/(REAL_MS_PER_GAME_MINUTE*1440))+Math.floor(minute/120))%2;
   cars.forEach((car,index)=>{
    if(sparse&&index===1)remove(car);
    else{car.lane=sparse?overnightLane:index;placeAfterTimeChange(car,people,buses,light,clock);}
   });
   lastClock=clock;return;
  }
  lastClock=clock;
  if(dt<=0)return;
  const step=Math.min(dt,.1);
  for(const car of cars){
   if(!car.active)continue;
   const gap=gapAhead(car,people,buses,occupied,step);
   const previous=car.speed, target=Math.min(car.cruise,Math.sqrt(2*3.0*gap));
   const next=Math.max(previous-4.6*step,Math.min(target,previous+2.3*step));
   const distance=Math.min(gap,(previous+next)*step/2);
   car.progress+=distance;car.speed=gap-distance<.002?0:next;
   car.braking=car.speed<previous-.045||car.speed<.20&&gap<.45;
   car.wheels.forEach(wheel=>{wheel.rotation.x+=distance/car.wheelRadius;});
   setPosition(car,light);
   if(car.progress<length)continue;
   const other=cars[1-car.index];
   if(sparse&&other.active)remove(car);
   else spawn(car,sparse?1-car.lane:car.lane,0,light,car.cruise);
  }
  if(!sparse){
   for(const car of cars){
    if(!car.active)spawn(car,1-cars[1-car.index].lane,0,light,car.cruise);
   }
  }
 }

 function playerPosition(){return {x:C.position.x,z:C.position.z,feet:feetY};}
 const priorUpdate=world.update, priorCharacters=world.updateCharacters, priorHit=world.dynamicHit;
 world.update=function(dt,player){
  priorUpdate?.call(this,dt,player);update(clockElapsedMs,dt,player??playerPosition());
 };
 world.updateCharacters=function(player=null,sync=false){
  priorCharacters?.call(this,player,sync);
  if(sync)update(clockElapsedMs,0,player??playerPosition(),true);
 };
 world.dynamicHit=function(x,z,feet=0){
  if(priorHit?.call(this,x,z,feet))return true;
  if(feet>height+1.62)return false;
  return cars.some(car=>car.active&&Math.abs(x-car.root.position.x)<(axis==='x'?car.halfLength:car.halfWidth)+.32&&
   Math.abs(z-car.root.position.z)<(axis==='z'?car.halfLength:car.halfWidth)+.32);
 };
 world.streetTraffic={container,cars};
}

// Engine harmonics and filtered tread noise are made locally with seamless loops.
function createStreetTrafficAudio(context){
 const rate=16000, duration=2, length=rate*duration, fade=320;
 const motor=new Float32Array(length), tread=new Float32Array(length);
 let seed=50297, low=0, middle=0;
 for(let i=0;i<length;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const noise=seed/2147483648-1, time=i/rate;
  low+=(noise-low)*.036;middle+=(noise-middle)*.18;
  const tau=2*Math.PI*time, combustion=tau*28+.14*Math.sin(tau*2.5);
  const modulation=.83+.10*Math.sin(tau*1.5)+.07*Math.cos(tau*3.5);
  motor[i]=modulation*(.29*Math.sin(combustion)+.19*Math.sin(combustion*2+.52)+.12*Math.sin(combustion*3+.24)+
   .07*Math.sin(combustion*4)+.025*Math.sin(combustion*7)+.21*low);
  tread[i]=(.74*middle-.25*low+.10*noise)*(.83+.10*Math.sin(tau*6.5)+.07*Math.cos(tau*11));
 }
 // Fold the end into the start so the source can loop at any engine speed.
 for(const data of [motor,tread])for(let i=0;i<fade;i++){
  const t=i/fade, tail=length-fade+i;
  data[i]=THREE.MathUtils.lerp(data[tail],data[i],t);
 }
 return Object.fromEntries([['car-engine',motor],['car-tires',tread]].map(([name,data])=>{
  const buffer=context.createBuffer(1,length-fade,rate);
  buffer.getChannelData(0).set(data.subarray(0,length-fade));return [name,buffer];
 }));
}
