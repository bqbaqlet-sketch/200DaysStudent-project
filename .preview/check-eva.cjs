const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),out=path.join(__dirname,'eva-qa');fs.mkdirSync(out,{recursive:true});
(async()=>{const browser=await chromium.launch({...require('./test-runtime.cjs').browserOptions(),headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox']});try{
 const page=await browser.newPage({viewport:{width:1280,height:800},hasTouch:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',r=>r.fulfill({path:require.resolve('three/build/three.min.js'),contentType:'application/javascript'}));
 await page.addInitScript(()=>{requestAnimationFrame=()=>0;Element.prototype.requestFullscreen=()=>Promise.reject()});
 await page.goto(pathToFileURL(path.join(root,fs.readdirSync(root).find(f=>f!=='index.html'&&f.endsWith('.html')))).href,{waitUntil:'load',timeout:60000});
 await page.evaluate(()=>mainMenu.start('tester'));
 const report=await page.evaluate(()=>{
  switchLocation('college1',{fresh:true});const w=activeWorld,s=w.eva108,k=w.ksyusha108,far={x:999,z:999,feet:0};
  const students=[w.student108,w.alexey108,w.sanya108,w.misha108,w.frontStudent108,w.kira108,w.ksyusha108,w.sonya108,w.valya108,w.masha108,s,w.boris108,w.andrey108,w.alan108,w.denis108],door=w.interactiveClassroomDoors.find(d=>d.number==='108');
  const routes=students.map(actor=>({id:actor.root.name,seatedAt:null}));
  gameTime.set(1,7,21);const hiddenBeforeStart=!s.root.visible;gameTime.set(1,7,0);
  let minimum=Infinity,doorClear=true,maxCrossers=0,pathClear=true,kiraOrder=true,evaOrder=true,backWallClearance=Infinity;const arrivalModes=new Set();
  for(let time=420*REAL_MS_PER_GAME_MINUTE;time<=535*REAL_MS_PER_GAME_MINUTE;time+=50){
   clockElapsedMs=time;w.update(.05,far);let crossers=0;const points=students.map(actor=>actor.root.getWorldPosition(new THREE.Vector3()));
   students.forEach((actor,i)=>{if(!actor.root.visible)return;if(actor.state.phase==='seated')routes[i].seatedAt??=time/REAL_MS_PER_GAME_MINUTE;if(actor.state.elapsed>=actor.schedule.enterAt&&actor.state.elapsed<actor.schedule.clearAt){crossers++;doorClear&&=door.fullyOpen;}});
   if(s.root.visible){arrivalModes.add(s.animation.mode);if(s.state.elapsed>=s.schedule.clearAt&&s.state.phase!=='seated')backWallClearance=Math.min(backWallClearance,s.root.position.x-.14);}
   maxCrossers=Math.max(maxCrossers,crossers);evaOrder&&=!s.root.visible||k.state.phase==='seated';kiraOrder&&=!w.kira108.root.visible||w.misha108.state.phase==='seated';
   for(let i=0;i<students.length;i++)for(let j=i+1;j<students.length;j++)if(students[i].root.visible&&students[j].root.visible)minimum=Math.min(minimum,points[i].distanceTo(points[j]));
   if(s.root.visible&&s.state.elapsed<s.schedule.enterAt){const p=points[10],r=.26;pathClear&&=!w.colliders.some(b=>p.x>b[0]-r&&p.x<b[2]+r&&p.z>b[1]-r&&p.z<b[3]+r&&(b.length<6||(1.67>b[4]+.02&&0<b[5]-.02)));}
  }
  const seat=w.student108Seats.find(a=>a.id===EVA.id),ahead=w.student108Seats.find(a=>a.id===KSYUSHA.id);
  const adjacent={name:s.name,tableX:seat.tableX,tableZ:seat.tableZ,side:seat.side,ksyusha:[ahead.tableX,ahead.tableZ,ahead.side],distance:s.root.position.distanceTo(k.root.position),offset:s.root.position.clone().sub(k.root.position).toArray()};
  const previousSeats=w.student108Seats.filter(a=>a.id!==EVA.id&&a.id!==BORIS.id&&a.id!==ANDREY.id&&a.id!==ALAN.id&&a.id!==DENIS.id).map(a=>({id:a.id,tableX:a.tableX,tableZ:a.tableZ,side:a.side}));
  gameTime.set(2,7,21);let waited=false,dependencyWaited=false;const release=(1440+490)*REAL_MS_PER_GAME_MINUTE;
  for(let time=(1440+441)*REAL_MS_PER_GAME_MINUTE;time<=(1440+550)*REAL_MS_PER_GAME_MINUTE;time+=50){clockElapsedMs=time;w.update(.05,time<release?{x:.85,z:8.975,feet:0}:far);if(time>(1440+442)*REAL_MS_PER_GAME_MINUTE&&time<release){waited||=!s.root.visible&&!!s.state.waitingFor;dependencyWaited||=!s.root.visible&&s.state.waitingFor==='ksyusha-108'&&k.state.phase!=='seated';}}
  const blocked={waited,dependencyWaited,allSeated:students.every(actor=>actor.state.phase==='seated')};
  const previous=s.root;switchLocation('college');switchLocation('college1');const reentry=activeWorld.eva108.root===previous&&s.state.phase==='seated';
  gameTime.set(3,7,21);const nextDayHidden=!s.root.visible;gameTime.set(3,9,0);const lateScene=s.state.phase==='seated';gameTime.set(3,7,21);const rewindHidden=!s.root.visible;
  gameTime.set(3,8,50);let blink=0;const modes=new Set(),seatedPosition=s.root.position.clone();
  for(let t=0;t<40;t+=.025){clockElapsedMs+=25;w.update(.025,far);blink=Math.max(blink,s.eyes.closed);modes.add(s.animation.mode);}
  const life={blink,modes:[...modes],eyes:s.eyes.eyes.length,stationary:s.root.position.distanceTo(seatedPosition)<.001,style:s.model.motion.style};
  // Measure the supplied mesh itself, including hair and shoes, before posing.
  const model=buildEvaModel(),actor=model.root,g=model.mesh.geometry,p=g.attributes.position,weights=g.attributes.skinWeight,bounds=new THREE.Box3(),point=new THREE.Vector3();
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
  const a=new THREE.Vector3(),b=new THREE.Vector3();
  for(let i=0;i<160;i++){
   const time=i*.025,distance=time*1.10;actor.position.z=distance;model.pose({height:model.standingHeight,walking:1,gait:distance/model.cycleLength,time});actor.updateMatrixWorld(true);
   for(const [j,side]of ['L','R'].entries()){const foot=model.names['foot'+side].getWorldPosition(a),contact=model.motion.contacts[j];minFoot=Math.min(minFoot,foot.y);maxFoot=Math.max(maxFoot,foot.y);if(i>4&&contact.stance)plantError=Math.max(plantError,foot.distanceTo(new THREE.Vector3(...contact.point)));}
   if(i%10===0){for(let v=0;v<p.count;v++){model.mesh.boneTransform(v,a.fromBufferAttribute(p,v));finite&&=a.toArray().every(Number.isFinite);}for(const [v,u,len]of edges){model.mesh.boneTransform(v,a.fromBufferAttribute(p,v));model.mesh.boneTransform(u,b.fromBufferAttribute(p,u));stretch=Math.max(stretch,a.distanceTo(b)/len);}}
  }
  const target=new THREE.Vector3(.22,1.10,.25);
  for(let i=0;i<24;i++){actor.position.z=i*.025;model.pose({height:model.standingHeight,walking:1,gait:i/24,time:5+i*.05,gripTarget:target,grip:1});actor.updateMatrixWorld(true);const wrist=actor.worldToLocal(model.names.handR.getWorldPosition(a)),expected=target.clone().add(new THREE.Vector3(0,.014,-.078));handError=Math.max(handError,wrist.distanceTo(expected));}
  // Check actual deformed fingertips through the whole seated idle cycle.
  model.setSeatedAt(0);const handIndices=g.attributes.skinIndex,handVertices=[5,11].map(bone=>{
   const vertices=[];for(let i=0;i<p.count;i++)if(Math.abs(p.getX(i))>.43)for(const get of ['getX','getY','getZ','getW'])if(handIndices[get](i)===bone&&weights[get](i)>.5){vertices.push(i);break;}return vertices;
  });let tableContactMin=Infinity,tableContactMax=-Infinity;
  for(let t=0;t<=39;t++){
   model.pose({height:.535,sitting:1,walking:0,time:100+t});actor.updateMatrixWorld(true);
   for(const vertices of handVertices){let minY=Infinity;for(const v of vertices){model.mesh.boneTransform(v,a.fromBufferAttribute(p,v));minY=Math.min(minY,a.y);}tableContactMin=Math.min(tableContactMin,minY);tableContactMax=Math.max(tableContactMax,minY);}
  }
  const eyeCanvas=model.eyes.eyes[0].material.map.image,eyePixel=()=>Array.from(eyeCanvas.getContext('2d').getImageData(384,192,1,1).data);
  model.eyes.sample(0);const openPixel=eyePixel();model.eyes.sample(5.05-1.11+.095);const eyeClosure={closed:model.eyes.closed,openPixel,closedPixel:eyePixel()};
  gameTime.set(1,8,50);
  return {hiddenBeforeStart,routes,backWallClearance,arrivalModes:[...arrivalModes],minimum,doorClear,maxCrossers,pathClear,kiraOrder,evaOrder,adjacent,previousSeats,blocked,reentry,nextDayHidden,lateScene,rewindHidden,life,eyeClosure,model:{height,triangles:g.index.count/3,vertices:p.count,bones:model.mesh.skeleton.bones.length,weightError,finite,stretch},motion:{plantError,minFoot,maxFoot,handError,tableContactMin,tableContactMax}};
 });
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
 for(const key of ['hiddenBeforeStart','doorClear','pathClear','kiraOrder','evaOrder','reentry','nextDayHidden','lateScene','rewindHidden'])assert.equal(report[key],true,key);
 assert(report.routes.length===15&&report.routes.every(r=>r.seatedAt!==null));assert(report.minimum>.53);assert(report.maxCrossers<=1);assert.deepEqual(report.blocked,{waited:true,dependencyWaited:true,allSeated:true});
 assert(report.routes.every(r=>r.seatedAt<480),'All eleven students must be seated before 08:00 in a free morning');
 assert.equal(report.adjacent.name,'Ева');assert.equal(report.adjacent.tableX,report.adjacent.ksyusha[0]);assert.equal(report.adjacent.tableZ,report.adjacent.ksyusha[1]);assert.equal(report.adjacent.side,-report.adjacent.ksyusha[2]);assert.ok(Math.abs(report.adjacent.distance-.57)<.001);assert.deepEqual(report.adjacent.offset.map(v=>Math.round(v*100)),[0,0,57]);
 assert.deepEqual(report.previousSeats,[{id:'student-108',tableX:3.25,tableZ:16.69,side:1},{id:'sanya-108',tableX:1.55,tableZ:16.69,side:-1},{id:'alexey-108',tableX:4.95,tableZ:16.69,side:1},{id:'misha-108',tableX:6.65,tableZ:13.32,side:-1},{id:'student-front-108',tableX:6.65,tableZ:15.51,side:-1},{id:'kira-108',tableX:6.65,tableZ:13.32,side:1},{id:'ksyusha-108',tableX:4.95,tableZ:13.32,side:-1},{id:'sonya-108',tableX:3.25,tableZ:13.32,side:-1},{id:'valya-108',tableX:1.55,tableZ:13.32,side:-1},{id:'masha-108',tableX:1.55,tableZ:13.32,side:1}]);
 assert(report.life.blink>.95&&report.life.eyes===2&&report.life.stationary&&report.life.modes.includes('attentive-nod'));assert.equal(report.life.style,'female-soft-step-ik');
 assert(report.eyeClosure.closed>.99&&report.eyeClosure.closedPixel[0]>report.eyeClosure.openPixel[0]+35,'Blink must cover the dark pupil with skin');
 assert(Math.abs(report.model.height-1.67)<.0001);assert.equal(report.model.triangles,8666);assert.equal(report.model.bones,15);assert(report.model.finite&&report.model.weightError<1e-6);assert(report.model.stretch<2.5,'No sleeve or hand spikes');
 assert(report.backWallClearance>.26,'Back-row route must clear the wall');for(const mode of ['walk','door','pull-chair','sit-down'])assert(report.arrivalModes.includes(mode),'Missing animation '+mode);
 assert(report.motion.plantError<.035);assert(report.motion.handError<.015);assert(report.motion.minFoot>-.02&&report.motion.maxFoot<.24);
 assert(report.motion.tableContactMin>.756&&report.motion.tableContactMax<.770,'Fingertips must rest at the real tabletop through the seated cycle');
 await page.evaluate(async()=>{
  gameTime.set(1,8,50);for(const actor of [activeWorld.student108,activeWorld.sanya108,activeWorld.alexey108,activeWorld.misha108,activeWorld.frontStudent108,activeWorld.kira108,activeWorld.ksyusha108,activeWorld.sonya108,activeWorld.valya108,activeWorld.masha108,activeWorld.eva108])for(const key of ['map','normalMap','roughnessMap'])await actor.model.mesh.material[key].image.decode();
  notice.style.display='none';window.drawEva=(position,target)=>{const anchor=activeWorld.eva108.root.parent;C.position.copy(anchor.localToWorld(new THREE.Vector3(...position)));C.lookAt(anchor.localToWorld(new THREE.Vector3(...target)));C.updateMatrixWorld();hud.textContent=zone(C.position.x,C.position.z);applyGameLighting(activeWorld);R.render(activeWorld.scene,C);};
  drawEva([6.5,1.65,14.5],[4.465,1.03,13.32]);
 });await page.screenshot({path:path.join(out,'eva-and-ksyusha.png')});
 await page.evaluate(()=>drawEva([5.55,1.45,14.3],[4.465,1.10,13.605]));await page.screenshot({path:path.join(out,'eva-seated-close.png')});
 report.mobile=[];
 for(const size of [[844,390],[568,320]]){
  await page.setViewportSize({width:size[0],height:size[1]});await page.evaluate(()=>{resize();R.render(activeWorld.scene,C)});await page.screenshot({path:path.join(out,'classroom-mobile-'+size[0]+'.png')});
  await page.locator('#gameMenu').tap();assert.equal(await page.evaluate(()=>mainMenu.phase),'pause');await page.locator('#resumeGame').tap();assert.equal(await page.evaluate(()=>mainMenu.phase),'game');assert.equal(await page.evaluate(()=>activeWorld.eva108.state.phase),'seated');report.mobile.push({size,touchPauseResume:true});
 }
 assert.deepEqual(errors,[]);report.errors=errors;fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log('Eva: eleven routes, seat beside Ksyusha, 1.67 m height, rig, daily resets and mobile checks passed.');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
