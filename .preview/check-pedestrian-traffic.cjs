const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),THREE=require('three');
const code=fs.readFileSync('assets/characters/pedestrians/pedestrian-traffic.js','utf8');
function fixture({count=2,length=80,width=1.6,obstacle=false,neck=false}={}){
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(60,1.7,.1,200);camera.position.set(6,1.7,66);camera.lookAt(0,1,65);camera.updateMatrixWorld();let created=0;
 const route={name:'Controlled sidewalk',count,length,closed:false,sample:d=>({x:0,z:50+THREE.MathUtils.clamp(d,0,length),y:0,dx:0,dz:1})};
 const clear=(x,z)=>Math.abs(x)<=(neck&&z>60&&z<68?.3:width)&&z>=50&&z<=50+length&&(!obstacle||!(Math.abs(x)<.45&&z>63.5&&z<65));
 const world={scene,colliders:[],contains:clear},ctx={THREE,console,Math,Map,Set,PEDESTRIAN_LAYOUT:{college:{}},PEDESTRIAN_PROFILES:{man:{speed:1.22,stride:1.35},woman1:{speed:1.08,stride:1.22},woman2:{speed:1.18,stride:1.18},grandpa:{speed:.78,stride:2.34}},createPedestrianNavigation:()=>({routes:[route],clear,allowed:clear,surface:()=>({height:0,grass:false}),failures:[],nodeCount:100}),createPedestrianCharacter:()=>{created++;return {root:new THREE.Group(),standingHeight:.9,pose(){}};},C:camera,feetY:0,sw:1240,clockElapsedMs:540*3000,REAL_MS_PER_GAME_MINUTE:3000,BUS_HALF_WIDTH:1.65,BUS_HALF_LENGTH:6.4,busTransit:{fleet:new Map()},activeWorld:world,addEventListener(){}};ctx.window=ctx;vm.createContext(ctx);vm.runInContext(code,ctx);ctx.installPedestrians(world,'college');
 const p=world.pedestrians,player={x:6,z:66,feet:0};let now=ctx.clockElapsedMs;p.update(now,player,true);
 function place(actor,distance,direction=1){actor.distance=distance;actor.direction=direction;actor.root.position.set(0,0,50+distance);actor.heading=direction>0?0:Math.PI;actor.fx=0;actor.fz=direction;actor.vx=0;actor.vz=direction*actor.profile.speed;actor.lane=actor.laneTarget=0;actor.wait=0;actor.yieldTime=0;actor.active=true;actor.pending=false;}
 function tick(dt=.05){now+=dt*1000;ctx.clockElapsedMs=now;p.update(now,player);}
 return {world,p,ctx,place,tick,player,get created(){return created;}};
}
const report={};
{
 const source=fs.readFileSync('.preview/playground-runtime.js','utf8'),a=source.indexOf(' function blocks(x,z,feet=0){'),b=source.indexOf(' function resetControls()',a);let samples=0;
 const blocks=new Function('units','scenery','local',source.slice(a,b)+';return blocks;')([{kind:'swing',part:{pivot:{x:0,z:0}},slots:1,sample(){samples++;return {seat:{x:0,y:.5,z:0}};}}],[],()=>{});
 assert.equal(blocks(20,20,0),false);assert.equal(samples,0,'Distant playground seats must not be sampled');assert.equal(blocks(0,0,0),true);assert.equal(blocks(0,0,2),false);report.playground={samples};
}
for(const [name,options,positions]of [['narrow',{width:.34},[10,14]],['yieldAtNeck',{neck:true},[11,15]]]){
 const f=fixture(options),[a,b]=f.p.actors;f.place(a,positions[0],1);f.place(b,positions[1],-1);let passed=false,min=Infinity;
 for(let i=0;i<1000;i++){f.tick();if(a.active&&b.active){min=Math.min(min,a.root.position.distanceTo(b.root.position));passed||=a.root.position.z>b.root.position.z+.8;}}
 report[name]={passed,min,waits:[a.wait,b.wait],walked:[a.walked,b.walked],positions:[a.root.position.toArray(),b.root.position.toArray()]};assert(passed,JSON.stringify(report));assert(min>=.639);
}
for(const dt of [.05,.1]){
 const f=fixture(),[a,b]=f.p.actors;f.place(a,10,1);f.place(b,14,-1);let min=Infinity,passed=false,maxWait=0;
 for(let i=0;i<30/dt;i++){f.tick(dt);if(a.active&&b.active){min=Math.min(min,a.root.position.distanceTo(b.root.position));passed||=a.root.position.z>b.root.position.z+.8;}maxWait=Math.max(maxWait,a.wait,b.wait);}
 report['headOn'+dt]={min,passed,maxWait,walked:[a.walked,b.walked],respawns:f.p.debug.respawns};assert(passed,JSON.stringify(report));assert(min>=.639,'NPC bodies must not overlap');assert(maxWait<4,'Oncoming NPCs must not freeze');
}
{
 const f=fixture(),[slow,fast]=f.p.actors;f.place(slow,10,1);f.place(fast,7,1);let overtook=false,min=Infinity;
 for(let i=0;i<500;i++){f.tick();min=Math.min(min,slow.root.position.distanceTo(fast.root.position));overtook||=fast.root.position.z>slow.root.position.z+.8;}
 report.overtake={overtook,min};assert(overtook,'Faster walker should pass the slower walker');assert(min>=.639);
}
{
 const f=fixture({count:1,obstacle:true}),a=f.p.actors[0];f.place(a,10,1);let excursion=0;
 for(let i=0;i<700;i++){f.tick();excursion=Math.max(excursion,Math.abs(a.root.position.x));assert(f.world.contains(a.root.position.x,a.root.position.z),'Walk only on clear paving');}
 report.obstacle={z:a.root.position.z,excursion,wait:a.wait};assert(a.root.position.z>68,'Walk around the obstruction');assert(excursion>.45);
}
{
 const f=fixture({count:1,length:6}),a=f.p.actors[0];f.place(a,1,1);f.tick();const model=a.character,startNodes=f.world.scene.children.length;
 const start=performance.now();for(let i=0;i<10000;i++)f.tick(.1);
 report.pool={respawns:f.p.debug.respawns,created:f.created,elapsedMs:performance.now()-start,nodes:f.world.scene.children.length,walked:a.walked};assert(report.pool.respawns>100);assert.equal(f.created,1);assert.equal(a.character,model);assert.equal(f.world.scene.children.length,startNodes);assert.equal(f.p.container.children.length,1);
}
console.log(JSON.stringify(report,null,2));console.log('PASS predictive passing, overtaking, obstacle detour and 100+ respawns reusing one model');
