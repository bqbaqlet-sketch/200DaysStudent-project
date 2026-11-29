const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const {browserOptions}=require('./test-runtime.cjs');
const root=path.resolve(__dirname,'..'),out=path.join(__dirname,'grocery-store-qa');fs.mkdirSync(out,{recursive:true});
const game=fs.readdirSync(root).find(f=>f!=='index.html'&&f.endsWith('.html'));
(async()=>{
 const browser=await chromium.launch({...browserOptions(),headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900},hasTouch:true}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',m=>{if(m.type()==='error'&&/WebGLProgram|shader error/.test(m.text()))errors.push(m.text());});
  await page.route('**/three.min.js',r=>r.fulfill({path:require.resolve('three/build/three.min.js'),contentType:'application/javascript'}));
  await page.addInitScript(()=>{requestAnimationFrame=()=>0;Element.prototype.requestFullscreen=()=>Promise.reject();});
  await page.goto(pathToFileURL(path.join(root,game)).href,{waitUntil:'load',timeout:60000});
  assert.deepEqual(errors,[],'Game initialization failed');
  await page.evaluate(async()=>{
   mainMenu.start('tester');gameTime.set(1,12,0);
   const images=new Set();collegeGroceryStore.root.traverse(o=>{for(const m of o.material?(Array.isArray(o.material)?o.material:[o.material]):[])for(const value of Object.values(m))if(value?.isTexture&&value.image?.decode)images.add(value.image);});
   await Promise.all([...images].map(image=>image.decode()));
   window.groceryView=(position,target)=>{C.position.fromArray(position);C.lookAt(new THREE.Vector3(...target));yaw=C.rotation.y;pitch=C.rotation.x;feetY=.14;activeWorld.updateCharacters(null,true);applyGameLighting(activeWorld);hud.textContent=zone(C.position.x,C.position.z);notice.style.display='none';R.render(activeWorld.scene,C);};
  });
  console.log('Loaded grocery store');
  const report=await page.evaluate(()=>{
   const store=collegeGroceryStore,world=locations.college;
   function walk(points){
    let waits=0,steps=0;
    for(const [x,z]of points){
     let attempts=0;
     while(Math.hypot(C.position.x-x,C.position.z-z)>.012){
      if(++attempts>600)return {passed:false,at:C.position.toArray(),target:[x,z],waits,steps};
      const dx=x-C.position.x,dz=z-C.position.z,scale=Math.min(1,.055/Math.hypot(dx,dz));
      clockElapsedMs+=50;world.update(.05,{x:C.position.x,z:C.position.z,feet:feetY});
      if(!walkInterior(C.position.x+dx*scale,C.position.z+dz*scale))waits++;
      C.position.y=feetY+1.7;steps++;
     }
    }
    return {passed:true,waits,steps,position:C.position.toArray()};
   }
   C.position.set(70.625,1.801,42.0);feetY=.101;world.updateCharacters(null,true);
   const path=walk([[70.625,39.2],[73.0,39.2],[73.0,38.2],[74.7,38.2],[74.7,36.3],[68.70,36.3],[68.70,39.35],[66.7,39.35],[70.625,39.35],[70.625,41.5]]);
   const hours=[0,3,12,23].map(hour=>{
    gameTime.set(2,hour,0);C.position.set(70.625,1.84,40.05);feetY=store.floor;world.updateCharacters(null,true);
    return {hour,open:store.openness===1,sellerVisible:store.seller.root.visible,clear:!hit(70.625,40.05,store.floor)};
   });
   C.position.set(75,1.84,42.5);world.updateCharacters(null,true);
   const closed=store.openness===0&&store.doorHit(70.625,40.11,.14);
   C.position.set(70.625,1.84,40.11);world.updateCharacters(null,true);
   const occupied=store.openness===1&&!store.doorHit(70.625,40.11,.14);
   gameTime.set(1,12,0);
   const furniture=store.colliders.filter(b=>b.label==='grocery-shelf'||b.label==='grocery-checkout').every(b=>hit((b[0]+b[2])/2,(b[1]+b[3])/2,.14));
   const root=store.seller.root,before=root.getWorldPosition(new THREE.Vector3()).toArray(),head=store.seller.model.names.head.rotation.y;
   clockElapsedMs+=2200;world.updateCharacters({x:68,z:39,feet:.14},false);
   const seller={triangles:store.seller.model.mesh.geometry.index.count/3,bones:store.seller.model.mesh.skeleton.bones.length,stationary:before.every((v,i)=>v===root.getWorldPosition(new THREE.Vector3()).toArray()[i]),headMoved:Math.abs(head-store.seller.model.names.head.rotation.y)>.001};
   const roads=[];S.traverse(o=>{if(o.name==='college-street-asphalt')roads.push(o);});
   const ctx=roads[0].material.map.image.getContext('2d'),pixels=ctx.getImageData(0,0,256,256).data;
   let total=0;for(let i=0;i<pixels.length;i+=4)total+=(pixels[i]+pixels[i+1]+pixels[i+2])/3;
   return {path,hours,closed,occupied,furniture,seller,roadTextureMean:total/(256*256),roadSurfaces:roads.length};
  });
  await page.evaluate(()=>{gameTime.set(1,12,0);groceryView([70.7,1.84,39.6],[70.7,1.35,35.25]);});
  await page.screenshot({path:path.join(out,'interior-day.png')});
  await page.evaluate(()=>groceryView([73.15,1.84,39.75],[68.4,1.45,36.15]));await page.screenshot({path:path.join(out,'interior-overview.png')});
  await page.evaluate(()=>groceryView([68.1,1.72,38.85],[66.65,1.39,37.47]));
  await page.screenshot({path:path.join(out,'seller.png')});
  await page.evaluate(()=>{gameTime.set(1,0,0);groceryView([70.7,1.84,39.6],[70.7,1.35,35.25]);});
  await page.screenshot({path:path.join(out,'interior-night.png')});
  await page.evaluate(()=>groceryView([72.0,1.84,43.4],[70.2,2,38.8]));
  await page.screenshot({path:path.join(out,'exterior-night.png')});
  report.road=await page.evaluate(()=>{
   gameTime.set(1,12,0);C.position.set(15,2.1,62.5);C.lookAt(new THREE.Vector3(15,0,57));C.layers.disable(2);applyGameLighting(activeWorld);
   const roads=[];S.traverse(o=>{if(o.name==='college-street-asphalt')roads.push({mesh:o,material:o.material});});
   function luminance(){R.render(S,C);const gl=R.getContext(),pixels=new Uint8Array(64*64*4);gl.readPixels(gl.drawingBufferWidth/2-32,gl.drawingBufferHeight/2-32,64,64,gl.RGBA,gl.UNSIGNED_BYTE,pixels);let sum=0;for(let i=0;i<pixels.length;i+=4)sum+=.2126*pixels[i]+.7152*pixels[i+1]+.0722*pixels[i+2];return sum/4096;}
   const after=luminance();
   for(const r of roads){
    const baseline=r.material.clone(),map=new THREE.CanvasTexture(collegeAsphaltCanvas);map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.copy(r.material.map.repeat);map.anisotropy=4;
    baseline.map=map;baseline.emissive.setHex(0);r.mesh.material=baseline;
   }
   const before=luminance();
   for(const r of roads){r.mesh.material.map.dispose();r.mesh.material.dispose();r.mesh.material=r.material;}R.render(S,C);
   C.layers.enable(2);return {before,after,ratio:after/before};
  });
  await page.evaluate(()=>groceryView([35,3.5,64],[50,0,55]));await page.screenshot({path:path.join(out,'road-day.png')});
  report.mobile=[];
  const touch=await page.context().newCDPSession(page);
  for(const [width,height]of [[844,390],[568,320]]){
   await page.setViewportSize({width,height});await page.evaluate(()=>{resize();groceryView([70.7,1.84,39.6],[70.7,1.35,35.25]);});
   await page.locator('#gameMenu').tap();assert.equal(await page.evaluate(()=>mainMenu.phase),'pause');
   await page.locator('#resumeGame').tap();assert.equal(await page.evaluate(()=>mainMenu.phase),'game');
   await page.screenshot({path:path.join(out,'mobile-'+width+'.png')});
   await page.evaluate(()=>groceryView([70.625,1.84,41.6],[70.625,1.84,35]));
   const x=90,y=height-80;
   await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
   await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-35,id:1}]});
   const moved=await page.evaluate(()=>{for(let i=0;i<35;i++)loop(last+50);return {x:C.position.x,z:C.position.z,feet:feetY,open:collegeGroceryStore.openness};});
   await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   assert(moved.z<40&&moved.feet>.12,'Touch joystick must enter the grocery store');
   report.mobile.push({width,height,pauseResume:true,touchEntry:moved});
  }
  await touch.detach();
  report.errors=errors;fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
  assert(report.path.passed,'Walk around grocery store failed');assert(report.hours.every(s=>s.open&&s.sellerVisible&&s.clear),'24/7 access failed');
  assert(report.closed&&report.occupied&&report.furniture);assert(report.seller.stationary&&report.seller.headMoved&&report.seller.bones===15);
  assert(report.road.ratio>1.15,'Road should be visibly lighter');assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
