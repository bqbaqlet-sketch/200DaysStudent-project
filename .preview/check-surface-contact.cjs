const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{chromium}=require('playwright'),{createCanvas,loadImage}=require('@napi-rs/canvas');
const root=path.resolve(__dirname,'..'),out=path.join(__dirname,'surface-contact-qa');fs.mkdirSync(out,{recursive:true});
(async()=>{const browser=await chromium.launch({...require('./test-runtime.cjs').browserOptions(),headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox']}),report={},errors=[];let page;
 try{
  page=await browser.newPage({viewport:{width:720,height:480}});page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/WebGLProgram|shader error/.test(m.text()))errors.push(m.text());});
  await page.route('**/three.min.js',r=>r.fulfill({body:require('./test-runtime.cjs').withoutRendering(fs.readFileSync(require.resolve('three/build/three.min.js'),'utf8')),contentType:'application/javascript'}));await page.addInitScript(()=>{requestAnimationFrame=()=>0;Element.prototype.requestFullscreen=()=>Promise.reject();});
  const game=fs.readdirSync(root).find(n=>n!=='index.html'&&n.endsWith('.html'));await page.goto(pathToFileURL(path.join(root,game)).href,{waitUntil:'load',timeout:120000});await page.evaluate(()=>{mainMenu.start('tester');window.surfaceRender=R.nativeRender;});assert.deepEqual(errors,[]);
  report.soles=await page.evaluate(()=>{
   const result=[],ground=activeWorld.outdoorSurfaces;for(const id of ['man','woman1','woman2','grandpa']){
    const model=createPedestrianCharacter(id),anchor=new THREE.Group(),y=ground.sample(-70,48.3).height;anchor.position.set(-70,y,48.3);anchor.add(model.root);activeWorld.scene.add(anchor);const positions=model.mesh.geometry.attributes.position,point=new THREE.Vector3();let minimum=Infinity,maximumLift=0;
    for(let f=0;f<32;f++){model.pose({height:model.standingHeight,gait:f/32,walking:1,time:f/32,groundAt:(x,z)=>ground.sample(x,z).height});maximumLift=Math.max(maximumLift,model.root.position.y);model.root.updateMatrixWorld(true);
     for(let i=0;i<positions.count;i++)if(positions.getY(i)<.06){model.mesh.boneTransform(i,point.fromBufferAttribute(positions,i));point.applyMatrix4(model.mesh.matrixWorld);minimum=Math.min(minimum,point.y-ground.sample(point.x,point.z).height);}
    }activeWorld.scene.remove(anchor);result.push({id,minimum,maximumLift,samples:model.mesh.geometry.userData.pedestrianSoles.length});
   }return result;
  });for(const row of report.soles){assert(row.minimum>=-.006,'Sole must stay above visible ground: '+JSON.stringify(row));assert(row.maximumLift<.3);}console.log('Four models stay above the rendered pavement across a full walk cycle');
  report.geometry=await page.evaluate(()=>{
   gameWeather.preview(11,15);gameWeather.preFrame(.02);const ground=activeWorld.outdoorSurfaces,result=[];
   for(const name of ['season-water','season-ice']){const mesh=activeWorld.scene.getObjectByName(name),positions=mesh.geometry.attributes.position,index=mesh.geometry.index;let minimum=Infinity,maximum=0,centroidMinimum=Infinity;
    for(let i=0;i<positions.count;i++){const gap=positions.getY(i)-ground.sample(positions.getX(i),positions.getZ(i)).height;minimum=Math.min(minimum,gap);maximum=Math.max(maximum,gap);}
    for(let i=0;i<index.count;i+=3){let x=0,y=0,z=0;for(let j=0;j<3;j++){const at=index.getX(i+j);x+=positions.getX(at)/3;y+=positions.getY(at)/3;z+=positions.getZ(at)/3;}centroidMinimum=Math.min(centroidMinimum,y-ground.sample(x,z).height);}
    result.push({name,vertices:positions.count,triangles:index.count/3,minimum,maximum,centroidMinimum});
   }return result;
  });for(const row of report.geometry){assert(row.minimum>.008&&row.maximum<.02);assert(row.centroidMinimum>-.025,JSON.stringify(row));}console.log('Water and ice conform to rendered paving');
  report.views=[];
  for(const kind of ['water','ice'])for(const distance of [1.25,4]){
   const meta=await page.evaluate(({kind,distance})=>{
    if(kind==='ice')gameWeather.preview(11,15);else{let event;for(let d=1;d<=90;d++){event=seasonalRain(d);if(event)break;}const at=event.start+15;gameTime.set(Math.floor(at/1440)+1,Math.floor(at%1440/60),at%60);}gameWeather.preFrame(.02);
    const ground=activeWorld.outdoorSurfaces,points=gameWeather.debug.patches[kind==='water'?'water':'ice'],p=points.find(p=>!ground.sample(p.x,p.z).grass)||points[0];
    const mesh=activeWorld.scene.getObjectByName(kind==='water'?'season-water':'season-ice');window.contactMesh=mesh;activeWorld.pedestrians.container.visible=false;activeWorld.campusCrowd.container.visible=false;
    C.position.set(p.x,ground.sample(p.x,p.z+distance).height+1.7,p.z+distance);C.lookAt(p.x,p.y+.015,p.z);yaw=C.rotation.y;pitch=C.rotation.x;C.updateMatrixWorld();applyGameLighting(activeWorld);mesh.visible=true;surfaceRender.call(R,activeWorld.scene,C);return {kind,distance,point:p};
   },{kind,distance});
   const name=kind+'-'+distance;await page.screenshot({path:path.join(out,name+'-visible.png')});await page.evaluate(()=>{contactMesh.visible=false;surfaceRender.call(R,activeWorld.scene,C);});await page.screenshot({path:path.join(out,name+'-hidden.png')});
   const canvas=createCanvas(720,480),ctx=canvas.getContext('2d');ctx.drawImage(await loadImage(path.join(out,name+'-visible.png')),0,0);const a=ctx.getImageData(300,195,120,100).data;ctx.drawImage(await loadImage(path.join(out,name+'-hidden.png')),0,0);const b=ctx.getImageData(300,195,120,100).data;let different=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>12)different++;
   const ratio=different/(a.length/4);assert(ratio>.06,'Patch must remain visible nearby: '+name+' ratio='+ratio);report.views.push({...meta,changedPixels:ratio});
  }
  assert.deepEqual(errors,[]);report.errors=errors;console.log('PASS near/far puddle and ice rendering, floor conformance and planted NPC soles');
 }finally{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));if(errors.length)console.error(errors);await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
