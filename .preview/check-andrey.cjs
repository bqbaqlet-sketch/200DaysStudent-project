const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),out=path.join(__dirname,'andrey-qa');fs.mkdirSync(out,{recursive:true});
(async()=>{const browser=await chromium.launch({...require('./test-runtime.cjs').browserOptions(),headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox']});try{
 const page=await browser.newPage({viewport:{width:1280,height:800},hasTouch:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',r=>r.fulfill({path:require.resolve('three/build/three.min.js'),contentType:'application/javascript'}));
 await page.addInitScript(()=>{requestAnimationFrame=()=>0;Element.prototype.requestFullscreen=()=>Promise.reject()});
 await page.goto(pathToFileURL(path.join(root,fs.readdirSync(root).find(f=>f!=='index.html'&&f.endsWith('.html')))).href,{waitUntil:'load',timeout:60000});
 await page.evaluate(()=>mainMenu.start('tester'));
 const report=await page.evaluate(()=>{
  switchLocation('college1',{fresh:true});const w=activeWorld,s=w.andrey108,k=w.alexey108,far={x:999,z:999,feet:0};
  const students=[w.student108,w.alexey108,w.sanya108,w.misha108,w.frontStudent108,w.kira108,w.ksyusha108,w.sonya108,w.valya108,w.masha108,w.eva108,w.boris108,s,w.alan108,w.denis108],door=w.interactiveClassroomDoors.find(d=>d.number==='108');
  const routes=students.map(actor=>({id:actor.root.name,seatedAt:null}));
  gameTime.set(1,7,1);const hiddenBeforeStart=!s.root.visible;gameTime.set(1,7,0);
  let minimum=Infinity,doorClear=true,maxCrossers=0,pathClear=true,kiraOrder=true,backWallClearance=Infinity;const arrivalModes=new Set();
  for(let time=420*REAL_MS_PER_GAME_MINUTE;time<=535*REAL_MS_PER_GAME_MINUTE;time+=50){
   clockElapsedMs=time;w.update(.05,far);let crossers=0;const points=students.map(actor=>actor.root.getWorldPosition(new THREE.Vector3()));
   students.forEach((actor,i)=>{if(!actor.root.visible)return;if(actor.state.phase==='seated')routes[i].seatedAt??=time/REAL_MS_PER_GAME_MINUTE;if(actor.state.elapsed>=actor.schedule.enterAt&&actor.state.elapsed<actor.schedule.clearAt){crossers++;doorClear&&=door.fullyOpen;}});
   if(s.root.visible){arrivalModes.add(s.animation.mode);if(s.state.elapsed>=s.schedule.clearAt&&s.state.phase!=='seated')backWallClearance=Math.min(backWallClearance,s.root.position.x-.14);}
   maxCrossers=Math.max(maxCrossers,crossers);kiraOrder&&=!w.kira108.root.visible||w.misha108.state.phase==='seated';
   for(let i=0;i<students.length;i++)for(let j=i+1;j<students.length;j++)if(students[i].root.visible&&students[j].root.visible)minimum=Math.min(minimum,points[i].distanceTo(points[j]));
   if(s.root.visible&&s.state.elapsed<s.schedule.enterAt){const p=points[12],r=.26;pathClear&&=!w.colliders.some(b=>p.x>b[0]-r&&p.x<b[2]+r&&p.z>b[1]-r&&p.z<b[3]+r&&(b.length<6||(1.74>b[4]+.02&&0<b[5]-.02)));}
  }
  const seat=w.student108Seats.find(a=>a.id===ANDREY.id),ahead=w.student108Seats.find(a=>a.id==='alexey-108');
  const adjacent={name:s.name,tableX:seat.tableX,tableZ:seat.tableZ,side:seat.side,alexey:[ahead.tableX,ahead.tableZ,ahead.side],distance:s.root.position.distanceTo(k.root.position),offset:s.root.position.clone().sub(k.root.position).toArray()};
  const previousSeats=w.student108Seats.filter(a=>a.id!==ANDREY.id&&a.id!==ALAN.id&&a.id!==DENIS.id).map(a=>({id:a.id,tableX:a.tableX,tableZ:a.tableZ,side:a.side}));
  gameTime.set(2,7,1);let waited=false;const release=(1440+490)*REAL_MS_PER_GAME_MINUTE;
  for(let time=(1440+421)*REAL_MS_PER_GAME_MINUTE;time<=(1440+550)*REAL_MS_PER_GAME_MINUTE;time+=50){clockElapsedMs=time;w.update(.05,time<release?{x:.85,z:8.975,feet:0}:far);if(time>(1440+422)*REAL_MS_PER_GAME_MINUTE&&time<release)waited||=!s.root.visible&&!!s.state.waitingFor;}
  const blocked={waited,allSeated:students.every(actor=>actor.state.phase==='seated')};
  const previous=s.root;switchLocation('college');switchLocation('college1');const reentry=activeWorld.andrey108.root===previous&&s.state.phase==='seated';
  gameTime.set(3,7,1);const nextDayHidden=!s.root.visible;gameTime.set(3,9,0);const lateScene=s.state.phase==='seated';gameTime.set(3,7,1);const rewindHidden=!s.root.visible;
  gameTime.set(3,8,50);let blink=0;const modes=new Set(),seatedPosition=s.root.position.clone();
  for(let t=0;t<46;t+=.025){clockElapsedMs+=25;w.update(.025,far);blink=Math.max(blink,s.eyes.closed);modes.add(s.animation.mode);}
  const life={blink,modes:[...modes],eyes:s.eyes.eyes.length,stationary:s.root.position.distanceTo(seatedPosition)<.001,style:s.root.userData.locomotion};
  // Rewind only Andrey's routine while the rest of the class stays seated.
  // This exercises his actual route when Alexey has already occupied the desk.
  gameTime.set(4,9,0);const delayedStart=(3*1440+421)*REAL_MS_PER_GAME_MINUTE;
  s.update(delayedStart,far,true);w.alan108.update(delayedStart,far,true);w.boris108.update(delayedStart,far,true);
  const neighborFirst={alexeySeatedFirst:k.state.phase==='seated'&&!s.root.visible,andreySeated:false,minimum:Infinity};
  for(let time=delayedStart;time<=(3*1440+480)*REAL_MS_PER_GAME_MINUTE;time+=50){
   s.update(time,far);door.update?.(.05,far);
   if(s.root.visible){const point=s.root.getWorldPosition(new THREE.Vector3());for(const other of students)if(other!==s&&other.root.visible)neighborFirst.minimum=Math.min(neighborFirst.minimum,point.distanceTo(other.root.getWorldPosition(new THREE.Vector3())));}
  }
  neighborFirst.andreySeated=s.state.phase==='seated';
  // Measure the supplied mesh itself, including hair and shoes, before posing.
  const model=buildAndreyModel(),actor=model.root,g=model.mesh.geometry,p=g.attributes.position,weights=g.attributes.skinWeight,bounds=new THREE.Box3(),point=new THREE.Vector3();
  let weightError=0;for(let i=0;i<p.count;i++){bounds.expandByPoint(point.fromBufferAttribute(p,i));weightError=Math.max(weightError,Math.abs(weights.getX(i)+weights.getY(i)+weights.getZ(i)+weights.getW(i)-1));}
  const height=bounds.max.y-bounds.min.y;
  const edges=[],seen=new Set();
  for(let i=0;i<g.index.count;i+=3)for(let j=0;j<3;j++){
   const a=g.index.getX(i+j),b=g.index.getX(i+(j+1)%3),x=Math.abs((p.getX(a)+p.getX(b))/2),y=(p.getY(a)+p.getY(b))/2;
   if(x<.19||y<.70||y>1.35)continue;const key=Math.min(a,b)+':'+Math.max(a,b);if(seen.has(key))continue;seen.add(key);
   const length=new THREE.Vector3().fromBufferAttribute(p,a).distanceTo(new THREE.Vector3().fromBufferAttribute(p,b));if(length>.002)edges.push([a,b,length]);
  }
  actor.scale.set(1,1,1);actor.rotation.set(0,0,0);const stage=new THREE.Group();stage.add(actor);
  let finite=true,stretch=0,plantError=0,minFoot=Infinity,maxFoot=-Infinity,handError=0;
  const a=new THREE.Vector3(),b=new THREE.Vector3(),stancePrevious=[null,null];
  for(let i=0;i<160;i++){
   const time=i*.025,distance=time*1.10;actor.position.z=distance;model.pose({height:model.standingHeight,walking:1,gait:distance/model.cycleLength,time});actor.updateMatrixWorld(true);
   for(const [j,side]of ['L','R'].entries()){const foot=model.names['foot'+side].getWorldPosition(a);minFoot=Math.min(minFoot,foot.y);maxFoot=Math.max(maxFoot,foot.y);const grounded=foot.y<.108;if(grounded&&stancePrevious[j])plantError=Math.max(plantError,foot.distanceTo(stancePrevious[j]));stancePrevious[j]=grounded?foot.clone():null;}
   if(i%10===0){for(let v=0;v<p.count;v++){model.mesh.boneTransform(v,a.fromBufferAttribute(p,v));finite&&=a.toArray().every(Number.isFinite);}for(const [v,u,len]of edges){model.mesh.boneTransform(v,a.fromBufferAttribute(p,v));model.mesh.boneTransform(u,b.fromBufferAttribute(p,u));stretch=Math.max(stretch,a.distanceTo(b)/len);}}
  }
  const target=new THREE.Vector3(.22,1.10,.25);
  for(let i=0;i<24;i++){actor.position.z=i*.025;model.pose({height:model.standingHeight,walking:1,gait:i/24,time:5+i*.05,gripTarget:target,grip:1});actor.updateMatrixWorld(true);const wrist=actor.worldToLocal(model.names.handR.getWorldPosition(a)),expected=target.clone().add(new THREE.Vector3(0,.014,-.078));handError=Math.max(handError,wrist.distanceTo(expected));}
  const vertex=(i,target)=>{const source=new THREE.Vector3().fromBufferAttribute(p,i).lerp(new THREE.Vector3().fromBufferAttribute(g.morphAttributes.position[0],i),model.mesh.morphTargetInfluences[0]).applyMatrix4(model.mesh.bindMatrix);target.set(0,0,0);for(const get of ['getX','getY','getZ','getW'])if(weights[get](i))target.addScaledVector(source.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(model.mesh.skeleton.bones[g.attributes.skinIndex[get](i)].matrixWorld,model.mesh.skeleton.boneInverses[g.attributes.skinIndex[get](i)])),weights[get](i));return target.applyMatrix4(model.mesh.bindMatrixInverse);};
  // Check actual deformed fingertips through the whole seated idle cycle.
  model.setSeatedAt(0);const handIndices=g.attributes.skinIndex,handVertices=[5,11].map(bone=>{
   const vertices=[];for(let i=0;i<p.count;i++)if(Math.abs(p.getX(i))>.49)for(const get of ['getX','getY','getZ','getW'])if(handIndices[get](i)===bone&&weights[get](i)>.5){vertices.push(i);break;}return vertices;
  });let tableContactMin=Infinity,tableContactMax=-Infinity,seatedStretch=0;
  for(let t=0;t<=44;t++){
   model.pose({height:.535,sitting:1,walking:0,time:100+t});actor.updateMatrixWorld(true);
   for(const vertices of handVertices){let minY=Infinity;for(const v of vertices){vertex(v,a);minY=Math.min(minY,a.y);}tableContactMin=Math.min(tableContactMin,minY);tableContactMax=Math.max(tableContactMax,minY);}for(const [v,u,len]of edges)if(Math.abs(p.getX(v))>.40&&Math.abs(p.getX(u))>.40){vertex(v,a);vertex(u,b);seatedStretch=Math.max(seatedStretch,a.distanceTo(b)/len);}
  }
  model.pose({height:model.standingHeight,walking:1,gait:.2,time:0});const walkingHandRestored=model.mesh.morphTargetInfluences[0]===0;
  const eyeCanvas=model.eyes.eyes[0].material.map.image,eyePixel=()=>Array.from(eyeCanvas.getContext('2d').getImageData(384,192,1,1).data);
  model.eyes.sample(0);const openPixel=eyePixel();model.eyes.sample(5.2-1.63+.095);const eyeClosure={closed:model.eyes.closed,openPixel,closedPixel:eyePixel()};
  gameTime.set(1,8,50);
  return {hiddenBeforeStart,routes,backWallClearance,arrivalModes:[...arrivalModes],minimum,doorClear,maxCrossers,pathClear,kiraOrder,adjacent,previousSeats,blocked,neighborFirst,reentry,nextDayHidden,lateScene,rewindHidden,life,eyeClosure,model:{height,triangles:g.index.count/3,vertices:p.count,bones:model.mesh.skeleton.bones.length,weightError,finite,stretch},motion:{plantError,minFoot,maxFoot,handError,tableContactMin,tableContactMax,seatedStretch,walkingHandRestored}};
 });
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
 for(const key of ['hiddenBeforeStart','doorClear','pathClear','kiraOrder','reentry','nextDayHidden','lateScene','rewindHidden'])assert.equal(report[key],true,key);
 assert(report.routes.length===15&&report.routes.every(r=>r.seatedAt!==null));assert(report.minimum>.53);assert(report.maxCrossers<=1);assert.deepEqual(report.blocked,{waited:true,allSeated:true});
 assert(report.neighborFirst.alexeySeatedFirst&&report.neighborFirst.andreySeated&&report.neighborFirst.minimum>.53,'Andrey must reach the adjacent chair when Alexey is already seated');
 assert(report.routes.every(r=>r.seatedAt<480),'All thirteen students must be seated before 08:00 in a free morning');
 assert.equal(report.adjacent.name,'Андрей');assert.equal(report.adjacent.tableX,report.adjacent.alexey[0]);assert.equal(report.adjacent.tableZ,report.adjacent.alexey[1]);assert.equal(report.adjacent.side,-report.adjacent.alexey[2]);assert.ok(Math.abs(report.adjacent.distance-.57)<.001);assert.deepEqual(report.adjacent.offset.map(v=>Math.round(v*100)),[0,0,-57]);
 assert.deepEqual(report.previousSeats,[{id:'student-108',tableX:3.25,tableZ:16.69,side:1},{id:'sanya-108',tableX:1.55,tableZ:16.69,side:-1},{id:'alexey-108',tableX:4.95,tableZ:16.69,side:1},{id:'misha-108',tableX:6.65,tableZ:13.32,side:-1},{id:'student-front-108',tableX:6.65,tableZ:15.51,side:-1},{id:'kira-108',tableX:6.65,tableZ:13.32,side:1},{id:'ksyusha-108',tableX:4.95,tableZ:13.32,side:-1},{id:'sonya-108',tableX:3.25,tableZ:13.32,side:-1},{id:'valya-108',tableX:1.55,tableZ:13.32,side:-1},{id:'masha-108',tableX:1.55,tableZ:13.32,side:1},{id:'eva-108',tableX:4.95,tableZ:13.32,side:1},{id:'boris-108',tableX:4.95,tableZ:15.51,side:-1}]);
 assert(report.life.blink>.95&&report.life.eyes===2&&report.life.stationary&&report.life.modes.includes('attentive-nod'));assert.equal(report.life.style,'retargeted-native-walk');
 assert(report.eyeClosure.closed>.99&&report.eyeClosure.closedPixel[0]>report.eyeClosure.openPixel[0]+35,'Blink must cover the dark pupil with skin');
 assert(Math.abs(report.model.height-1.77)<.0001);assert.equal(report.model.triangles,8932);assert.equal(report.model.bones,15);assert(report.model.finite&&report.model.weightError<1e-6);assert(report.model.stretch<2.5,'No sleeve or hand spikes');
 assert(report.backWallClearance>.26,'Back-row route must clear the wall');for(const mode of ['walk','door','pull-chair','sit-down'])assert(report.arrivalModes.includes(mode),'Missing animation '+mode);
 assert(report.motion.walkingHandRestored);assert(report.motion.seatedStretch<2.5,'Seated wrist and cuff must remain smooth');
 // The native male walk lifts the ankle higher than the female soft-step clip.
 assert(report.motion.plantError<.075);assert(report.motion.handError<.015);assert(report.motion.minFoot>-.02&&report.motion.maxFoot<.32);
 assert(report.motion.tableContactMin>.756&&report.motion.tableContactMax<.770,'Fingertips must rest at the real tabletop through the seated cycle');
 await page.evaluate(async()=>{
  gameTime.set(1,8,50);for(const actor of [activeWorld.student108,activeWorld.sanya108,activeWorld.alexey108,activeWorld.misha108,activeWorld.frontStudent108,activeWorld.kira108,activeWorld.ksyusha108,activeWorld.sonya108,activeWorld.valya108,activeWorld.masha108,activeWorld.eva108,activeWorld.boris108,activeWorld.andrey108])for(const key of ['map','normalMap','roughnessMap'])await actor.model.mesh.material[key].image.decode();
  notice.style.display='none';window.drawAndrey=(position,target)=>{const anchor=activeWorld.andrey108.root.parent;C.position.copy(anchor.localToWorld(new THREE.Vector3(...position)));C.lookAt(anchor.localToWorld(new THREE.Vector3(...target)));C.updateMatrixWorld();hud.textContent=zone(C.position.x,C.position.z);applyGameLighting(activeWorld);R.render(activeWorld.scene,C);};
  drawAndrey([7.1,1.85,15.0],[4.465,1.05,16.69]);
 });await page.screenshot({path:path.join(out,'andrey-and-alexey.png')});
 await page.evaluate(()=>drawAndrey([6.0,1.55,15.5],[4.465,1.10,16.405]));await page.screenshot({path:path.join(out,'andrey-seated-close.png')});
 report.mobile=[];
 for(const size of [[844,390],[568,320]]){
  await page.setViewportSize({width:size[0],height:size[1]});await page.evaluate(()=>{resize();R.render(activeWorld.scene,C)});await page.screenshot({path:path.join(out,'classroom-mobile-'+size[0]+'.png')});
  await page.locator('#gameMenu').tap();assert.equal(await page.evaluate(()=>mainMenu.phase),'pause');await page.locator('#resumeGame').tap();assert.equal(await page.evaluate(()=>mainMenu.phase),'game');assert.equal(await page.evaluate(()=>activeWorld.andrey108.state.phase),'seated');report.mobile.push({size,touchPauseResume:true});
 }
 assert.deepEqual(errors,[]);report.errors=errors;fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log('Andrey: thirteen routes, seat beside Alexey, 1.77 m height, rig, daily resets and mobile checks passed.');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
