const fs=require('fs'),path=require('path'),assert=require('assert/strict'),{pathToFileURL}=require('url');
const {chromium}=require('playwright');
const project=path.resolve(__dirname,'..'),output=path.join(__dirname,'bus-route-qa');fs.mkdirSync(output,{recursive:true});
const source=process.argv[2]||path.join(project,fs.readdirSync(project).find(f => f !== 'index.html' && f.endsWith('.html')));
(async()=>{const b=await chromium.launch({...require('./test-runtime.cjs').browserOptions(),headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox']});try{
 const page=await b.newPage({viewport:{width:1360,height:800}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/three.min.js',route=>route.fulfill({path:require.resolve('three/build/three.min.js'),contentType:'application/javascript'}));
 await page.addInitScript(()=>{window.requestAnimationFrame=()=>0;Element.prototype.requestFullscreen=()=>Promise.reject()});
 await page.goto(pathToFileURL(source).href,{waitUntil:'load',timeout:60000});
 console.log('load errors',JSON.stringify(errors));assert.deepEqual(errors,[]);await require('./test-runtime.cjs').startTester(page);
 await page.evaluate(()=>{window.stepBus=seconds=>{for(let s=0;s<seconds-1e-6;){const dt=Math.min(.05,seconds-s);s+=dt;clockElapsedMs+=dt*1000;busTransit.update(dt);activeWorld.update?.(dt,{x:C.position.x,z:C.position.z,feet:feetY})}publishGameClock();updateInteraction(performance.now())};window.renderBus=()=>{C.rotation.set(pitch,yaw,0);hud.textContent=zone(C.position.x,C.position.z);applyGameLighting(activeWorld);R.render(activeWorld.scene,C)}});
 const state=await page.evaluate(()=>{
  stepBus(1.25);const bus=busTransit.fleet.get('college');C.position.copy(bus.root.localToWorld(new THREE.Vector3(-2.05,1.7-bus.root.position.y,BUS_DOORS[1])));yaw=-Math.PI;pitch=0;updateInteraction(performance.now());
  const bounds=new THREE.Box3().setFromObject(bus.root),t=getInteractionTarget();renderBus();
  return {model:bounds.getSize(new THREE.Vector3()).toArray(),phase:bus.phase,doors:bus.doors,target:t?.action,panels:bus.panels.length,wheels:bus.wheels.length};
 });console.log('bus',JSON.stringify(state));assert.equal(state.target,'busBoard');assert.equal(state.panels,6);assert.equal(state.wheels,4);
 const fare=await page.evaluate(()=>{
  const target=getInteractionTarget(),position=C.position.clone(),bus=busTransit.fleet.get('college');
  const denied=busTransit.act(target)===false;
  C.position.copy(bus.root.localToWorld(new THREE.Vector3(-1.2,1.7-bus.root.position.y,BUS_DOORS[1])));
  busTransit.update(0);const walkDenied=!busTransit.aboard;
  C.position.copy(position);gameCash.credit(300,'test');
  const wrongDoor=busTransit.act({...target,door:-1})===false&&gameCash.balance===300;
  updateInteraction(performance.now());
  return {denied,walkDenied,wrongDoor,price:getInteractionTarget().hint,bank:clothingStore.balance};
 });assert(fare.denied&&fare.walkDenied&&fare.wrongDoor);assert.match(fare.price,/100 ТИККов/);assert.equal(fare.bank,5000);
 await page.screenshot({path:path.join(output,'college-boarding.png')});
 await page.keyboard.press('e');await page.evaluate(()=>stepBus(.8));
 assert.equal(await page.evaluate(()=>gameCash.balance),200);
 console.log('boarded',await page.evaluate(()=>({aboard:busTransit.aboard,local:busTransit.rider?.local.toArray(),target:getInteractionTarget()?.action})));
 assert.equal(await page.evaluate(()=>getInteractionTarget()?.action),'busSeat');
 await page.keyboard.press('e');await page.evaluate(()=>{stepBus(1.8);renderBus()});await page.screenshot({path:path.join(output,'bus-seat.png')});
 const trip=await page.evaluate(()=>{
  const r=busTransit.rider,start=clockElapsedMs/1000,departure=r.departure,arrival=r.arrival;
  stepBus(departure-busTransit.timing.service+4.45);const before=busTransit.fade;
  stepBus(.65);const during=busTransit.fade;
  stepBus(1);const black=busTransit.fade;
  stepBus(arrival-busTransit.timing.service-.5);const hiddenTransfer={world:currentLocation,fade:busTransit.fade};
  stepBus(1.8);renderBus();
  return {start,departure,arrival,seated:r.seated,seat:r.seat,before,during,black,hiddenTransfer,world:currentLocation,fade:busTransit.fade,arrived:r.arrived,target:getInteractionTarget()?.action};
 });console.log('trip',JSON.stringify(trip));
 assert.equal(trip.before,0);assert.ok(trip.during>.2&&trip.during<.9);assert.equal(trip.black,1);assert.deepEqual(trip.hiddenTransfer,{world:'home',fade:1});assert.equal(trip.fade,0);assert.equal(trip.target,'busExit');
 await page.screenshot({path:path.join(output,'home-arrived-seat.png')});
 await page.keyboard.press('e');await page.evaluate(()=>{stepBus(3);renderBus()});
 const out=await page.evaluate(()=>({world:currentLocation,aboard:busTransit.aboard,position:C.position.toArray(),hit:hit(C.position.x,C.position.z,feetY),contains:activeWorld.contains(C.position.x,C.position.z),farSide:C.position.x>activeWorld.scene.userData.market.roadFar,fade:busTransit.fade}));console.log('exit',JSON.stringify(out));assert.equal(out.aboard,false);assert.equal(out.hit,false);assert.ok(out.contains&&out.farSide);
 await page.screenshot({path:path.join(output,'home-arrival-platform.png')});assert.deepEqual(errors,[]);
 const result=await page.evaluate(()=>{
  switchLocation('home',{fresh:true});gameTime.set(1,7,42);
  const home=busTransit.fleet.get('home');C.position.copy(home.root.localToWorld(new THREE.Vector3(-2.05,1.7-home.root.position.y,BUS_DOORS[1])));
  const boarding=getInteractionTarget();busTransit.act(boarding);stepBus(.8);
  const chargedOnce=gameCash.balance===100&&busTransit.act(boarding)===false&&gameCash.balance===100;
  const standing=busTransit.aboard&&!busTransit.rider.seated;
  stepBus(busTransit.rider.departure-BUS_ROUTE.doorSeconds-busTransit.timing.service+.1);
  const auto=busTransit.rider.seated;stepBus(1.5);
  const seated=!busTransit.rider.motion&&busTransit.rider.seated;
  stepBus(busTransit.rider.arrival+1.3-busTransit.timing.service);
  const arrived=currentLocation==='college'&&busTransit.rider.arrived&&busTransit.fade===0;
  const flyHidden=fb.style.display==='none';setFly(true);const flightBlocked=!fly;
  const jumpBlocked=switchLocation('home')===false&&currentLocation==='college';
  stepBus(busTransit.rider.arrival+7.7-busTransit.timing.service);
  const doorsBefore=busTransit.rider.bus.doors,arrivalBus=busTransit.rider.bus;busTransit.act(getInteractionTarget());stepBus(1.1);
  const held=!!busTransit.rider&&busTransit.rider.bus.doors>.99&&busTransit.rider.bus.phase<7.9;
  stepBus(1.3);
  const off=!busTransit.aboard&&!hit(C.position.x,C.position.z,feetY)&&activeWorld.contains(C.position.x,C.position.z)&&C.position.z<streetNear;
  const leftDoor=arrivalBus.root.localToWorld(new THREE.Vector3(-1.17,1.7-arrivalBus.root.position.y,BUS_DOORS[1]));
  C.position.copy(leftDoor);feetY=0;busTransit.update(0);
  const noWrongSideBoarding=!busTransit.aboard&&getInteractionTarget()?.action!=='busBoard'&&!busTransit.act({action:'busBoard',door:1});
  const crossedByZebra=(()=>{
   const points=[[63.2,50.47],[68.4,50.47],[70.9,50.47],[71.8,51.15],[71.8,67.35],[68.3,67.35],[63.067,66.34]];
   C.position.set(points[0][0],1.7,points[0][1]);feetY=activeWorld.walkGroundAt(...points[0],null);
   for(let i=1;i<points.length;i++){
    const [x,z]=points[i],from=C.position.clone(),steps=Math.ceil(Math.hypot(x-from.x,z-from.z)/.06);
    for(let j=1;j<=steps;j++)if(!walkInterior(THREE.MathUtils.lerp(from.x,x,j/steps),THREE.MathUtils.lerp(from.z,z,j/steps)))return {blocked:C.position.toArray(),next:[x,z]};
   }
   return true;
  })();
  const median=hit(streetCrossing.left-2,(streetNear+streetFar)/2,0)&&!hit((streetCrossing.left+streetCrossing.right)/2,(streetNear+streetFar)/2,0);
  gameTime.set(1,7,30);const college=busTransit.fleet.get('college');
  const blocked=busTransit.blocks(...college.root.position.toArray().filter((_,i)=>i!==1),0);
  const closed=college.doors===0;stepBus(.9);const opened=college.doors>.999;
  const start=college.root.position.clone();stepBus(7);const sevenSeconds=college.doors>.999&&college.root.position.distanceTo(start)<.00001;
  stepBus(.9);const shut=college.doors<.001&&college.root.position.distanceTo(start)<.00001;
  stepBus(1);const departs=college.root.position.distanceTo(start)>.7&&college.wheels.some(w=>Math.abs(w.rotation.x)>.1);
  gameTime.set(1,7,30);stepBus(1.2);
  const doorPoint=college.root.localToWorld(new THREE.Vector3(-1.2,1.7-college.root.position.y,BUS_DOORS[1]));C.position.copy(doorPoint);feetY=0;busTransit.update(1/60);
  const walkOn=busTransit.aboard;
  stepBus(.8);
  const before=busTransit.rider.local.clone();busTransit.move(0,-.12,.05);
  const noSnap=busTransit.rider.local.distanceTo(before)<.12;
  return {chargedOnce,walkOnPaid:gameCash.balance===0,standing,auto,seated,arrived,flyHidden,flightBlocked,jumpBlocked,doorsBefore,held,off,noWrongSideBoarding,crossedByZebra,median,blocked,closed,opened,sevenSeconds,shut,departs,walkOn,noSnap};
 });console.log('return and safety',JSON.stringify(result));
 for(const key of ['chargedOnce','walkOnPaid','standing','auto','seated','arrived','flyHidden','flightBlocked','jumpBlocked','held','off','noWrongSideBoarding','crossedByZebra','median','blocked','closed','opened','sevenSeconds','shut','departs','walkOn','noSnap'])assert.equal(result[key],true,key);
 assert.ok(result.doorsBefore>.99);assert.deepEqual(errors,[]);
 const traffic=await page.evaluate(()=>{
  mainMenu.start('tester');
  const rows=[];
  for(const place of ['college','home']){
   if(currentLocation!==place)switchLocation(place,{fresh:true});
   for(const id of [place,place+'-arrival']){
    const bus=busTransit.fleet.get(id);
    const {x1,x2,z1,z2,axis}=bus.crossing,epoch=7.5*60*REAL_MS_PER_GAME_MINUTE/1000;
    const {half,cycle}=busTransit.timing;
    clockElapsedMs=(epoch+(place==='home'?half:0)+cycle-9.5)*1000;
    C.position.set(axis==='x'?(x1+x2)/2:bus.stop.position[0],1.7,axis==='z'?(z1+z2)/2:bus.stop.position[2]);feetY=0;
    busTransit.update(0,true);
    let touched=false,held=0,previous=bus.travel;
    for(let i=0;i<580;i++){
     clockElapsedMs+=50;busTransit.update(.05);
     touched ||= busTransit.blocks(C.position.x,C.position.z,feetY);
     if(bus.yielding&&bus.speed<.02&&Math.abs(bus.travel-previous)<.001)held+=.05;
     if(held>1.2)break;
     previous=bus.travel;
    }
    const stop=bus.travel,stoppedBeforeZebra=Math.abs(stop-bus.stopLine)<.025,doorsClosed=bus.doors<.01;
    C.position.z=z2+2;C.position.x=x2+2.2;
    let moved=0,restartJump=0;
    for(let i=0;i<70;i++){
     clockElapsedMs+=50;busTransit.update(.05);
     if(!i)restartJump=bus.travel-stop;
     moved=Math.max(moved,bus.travel-stop);
    }
    rows.push({id,touched,held,stoppedBeforeZebra,doorsClosed,restartJump,moved});
   }
  }
  return rows;
 });
 console.log('pedestrian priority',JSON.stringify(traffic));
 for(const bus of traffic){
  assert(!bus.touched&&bus.held>1&&bus.stoppedBeforeZebra&&bus.doorsClosed,JSON.stringify(bus));
  assert(bus.restartJump>=0&&bus.restartJump<.04&&bus.moved>.8,JSON.stringify(bus));
 }
 const signs=await page.evaluate(()=>[...busTransit.fleet.values()].map(({display})=>{
  const {time,seconds}=display.group.userData;
  return display.group.visible&&/^\d\d:\d\d$/.test(time)&&seconds>=0;
 }));
 assert.deepEqual(signs,[true,true,true,true]);
 const seats=await page.evaluate(()=>{
  switchLocation('home',{fresh:true});gameTime.set(1,8,52);
  gameCash.credit(100,'test');
  const bus=busTransit.fleet.get('home');
  C.position.copy(bus.root.localToWorld(new THREE.Vector3(-2.05,1.7-bus.root.position.y,BUS_DOORS[1])));
  busTransit.act(getInteractionTarget());stepBus(.8);
  return BUS_SEATS.map(([x,y,z,angle],index)=>{
   const r=busTransit.rider;
   r.seat=null;r.seated=false;r.sitAmount=0;
   r.local.set(0,2.25,THREE.MathUtils.clamp(z,-4.73,4.73));
   yaw=bus.stop.yaw+Math.atan2(-x,r.local.z-z);
   pitch=Math.atan2(y+.10-r.local.y,Math.hypot(x,z-r.local.z));
   const pick=busTransit.target();
   if(pick?.seat!==index)return false;
   busTransit.act(pick);
   r.motion.start-=2;busTransit.update(.05);
   C.rotation.set(pitch,yaw,0);playerAvatar.update(.05);
   return Math.cos(yaw-angle-bus.stop.yaw)<-.999&&
    Math.cos(playerAvatar.state.bodyYaw-angle-bus.stop.yaw)>.999&&playerAvatar.state.sitting===1;
  });
 });
 assert.equal(seats.length,24);assert(seats.every(Boolean),JSON.stringify(seats));
 assert.deepEqual(errors,[]);

 }finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
