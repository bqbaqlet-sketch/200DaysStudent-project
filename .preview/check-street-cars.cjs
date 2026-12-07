const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const THREE = require('three');

const root = path.resolve(__dirname,'..');
const source = ['car-models.js','car-traffic.js'].map(name =>
 fs.readFileSync(path.join(root,'assets/vehicles/cars',name),'utf8').replace(/\r\n/g,'\n').trim()).join('\n');
const context = vm.createContext({THREE, C:new THREE.Object3D(), feetY:0, fly:false, clockElapsedMs:0,
 REAL_MS_PER_GAME_MINUTE:3000, BUS_HALF_WIDTH:1.65, BUS_HALF_LENGTH:6.4, busTransit:{aboard:false,fleet:new Map()}});
const {installStreetTraffic,createStreetCar,createStreetTrafficAudio,STREET_TRAFFIC} = vm.runInContext(`${source}\n({
 installStreetTraffic,createStreetCar,createStreetTrafficAudio,STREET_TRAFFIC
})`,context);
const game = fs.readdirSync(root).find(name => name.endsWith('.html')&&name!=='index.html');
const runtime = fs.readFileSync(path.join(root,game),'utf8').replace(/\r\n/g,'\n');
assert(runtime.includes(`// BEGIN STREET_CARS\n${source}\n// END STREET_CARS`), 'The playable HTML must use the current sources');

function fixture(id){
 const road=STREET_TRAFFIC[id], axis=road.axis, across=axis==='x'?'z':'x';
 const player={x:0,z:0,feet:0}, world={scene:new THREE.Scene(),pedestrians:{actors:[]}};
 context.busTransit.fleet.clear();context.fly=false;
 installStreetTraffic(world,id);
 const cars=world.streetTraffic.cars;
 function setTime(hour,minute=0,seconds=0){
  context.clockElapsedMs=(hour*60+minute)*3000+seconds*1000;
  world.updateCharacters(player,true);
 }
 function tick(seconds){
  for(let i=0;i<Math.round(seconds*20);i++){
   context.clockElapsedMs+=50;world.update(.05,player);
  }
 }
 function line(car){
  return (car.lane===0?road.crossing[0]-road.start:road.end-road.crossing[1])-car.halfLength-.85;
 }
 return {world,cars,road,axis,across,player,setTime,tick,line};
}

for(const type of ['sedan','hatchback','wagon']){
 const car=createStreetCar(type,0x567b90,true);
 const bounds=new THREE.Box3().setFromObject(car.root);
 assert.equal(car.wheels.length,4);
 assert(Math.abs(bounds.min.y)<.011&&bounds.max.y>1.36&&bounds.max.y<1.60);
 for(const child of car.root.children.filter(node=>node.isMesh)){
  assert(child.geometry.attributes.position.array.every(Number.isFinite));
  assert(child.geometry.attributes.normal.array.every(Number.isFinite));
 }
}

for(const id of ['college','home']){
 const {world,cars,road,axis,across,player,setTime,tick,line}=fixture(id);
 setTime(12);
 assert(cars.every(car=>car.active&&!car.head.visible));
 const roots=cars.map(car=>car.root);
 const person=new THREE.Object3D();
 person.position[axis]=(road.crossing[0]+road.crossing[1])/2;
 person.position[across]=road.edges[0]+.75;
 person.visible=false;
 world.pedestrians.actors.push({root:person,active:true});
 for(const car of cars){car.progress=line(car)-17;car.speed=car.cruise;}
 tick(5);
 for(const car of cars){
  assert(car.progress<=line(car)+.001&&car.progress>line(car)-.2,`${id}: NPC stop line`);
  assert(car.speed<.03&&car.brakes.visible,`${id}: stop and brake lights`);
  assert(world.dynamicHit(car.root.position.x,car.root.position.z,0),`${id}: body collision`);
 }
 world.pedestrians.actors[0].active=false;
 player[axis]=person.position[axis];player[across]=road.edges[1]-.8;
 tick(2);
 assert(cars.every(car=>car.speed<.03),`${id}: player holds the crossing`);
 context.fly=true;tick(3);context.fly=false;
 assert(cars.every(car=>car.speed>4&&car.progress>line(car)+4),`${id}: cars continue after the crossing is clear`);
 player.x=player.z=0;

 setTime(2);
 assert.equal(cars.filter(car=>car.active).length,1);
 const car=cars.find(car=>car.active), before=car.progress;
 assert(car.head.visible&&car.tail.visible);
 tick(2);
 assert(car.speed>0&&car.progress!==before);
 const lane=car.lane;
 car.progress=road.end-road.start-1;tick(.5);
 assert.equal(car.lane,1-lane,`${id}: night traffic travels in both directions`);
 tick(150);
 assert.deepEqual(Array.from(world.streetTraffic.container.children),Array.from(roots));
 setTime(20,59,2.8);tick(1);
 assert(cars.some(car=>car.active),`${id}: no gap when traffic gets lighter`);
 tick(80);
 assert.equal(cars.filter(car=>car.active).length,1,`${id}: excess car leaves at the road end`);
}

const {college}=STREET_TRAFFIC;
const queue=fixture('college');queue.setTime(12);
const car=queue.cars[0], bus=new THREE.Object3D();
bus.position.set(college.start+42,0,college.lanes[0]);queue.world.scene.add(bus);
context.busTransit.fleet.set('test-bus',{root:bus});
car.progress=17;car.speed=car.cruise;
queue.tick(6);
assert(car.speed<.03&&car.progress<42-context.BUS_HALF_LENGTH-car.halfLength-2.1,'Stops behind a bus in its lane');
context.busTransit.fleet.clear();queue.tick(4);
assert(car.speed>6,'Resumes after the bus leaves');

const sounds=createStreetTrafficAudio({createBuffer(channels,length){
 const data=new Float32Array(length);return {getChannelData:()=>data};
}});
for(const sound of Object.values(sounds)){
 const samples=sound.getChannelData(0);
 assert(samples.some(sample=>Math.abs(sample)>.12));
 assert(Math.abs(samples[0]-samples.at(-1))<.12,'Seamless loop');
}
console.log('PASS car bodies, both streets, NPC and player crossings, day/night traffic, vehicle spacing and audio loops');
