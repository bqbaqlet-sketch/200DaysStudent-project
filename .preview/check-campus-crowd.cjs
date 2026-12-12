const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const project=path.resolve(__dirname,'..'),out=path.join(__dirname,'campus-crowd-qa');
const game=fs.readdirSync(project).find(name=>name!=='index.html'&&name.endsWith('.html'));

(async()=>{
 const browser=await chromium.launch({...require('./test-runtime.cjs').browserOptions(),headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox']});
 try{
  fs.mkdirSync(out,{recursive:true});
  const page=await browser.newPage({viewport:{width:1150,height:740}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/three.min.js',route=>route.fulfill({path:require.resolve('three/build/three.min.js'),contentType:'application/javascript'}));
  await page.addInitScript(()=>{requestAnimationFrame=()=>0;Element.prototype.requestFullscreen=()=>Promise.reject();});
  await page.goto(pathToFileURL(path.join(project,game)).href,{waitUntil:'load',timeout:60000});
  await require('./test-runtime.cjs').startTester(page);
  const textured=await page.evaluate(async()=>{
   const scene=new THREE.Scene();
   scene.background=new THREE.Color(0xdde4ea);
   scene.add(new THREE.HemisphereLight(0xffffff,0xaba4a0,.88));
   const key=new THREE.DirectionalLight(0xfff4e5,.60);
   key.position.set(-3,5,5);scene.add(key);
   const camera=new THREE.OrthographicCamera(-3.05,3.05,1.96,-1.96,.02,20);
   camera.position.set(0,1.95,8);camera.lookAt(0,1.95,0);
   const rows=[];
   for(const [i,asset]of campusCrowdAssets.entries()){
    const model=buildCampusExtra(asset);
    model.root.position.set((i%3-1)*1.78,i<3?1.97:0,0);
    model.root.rotation.y=i%3===0?.16:i%3===1?-.36:.34;
    scene.add(model.root);
    const images=new Set(),meshes=model.root.children.filter(object=>object.isSkinnedMesh);
    const bones=meshes[0].skeleton.bones;
    const joint=bones.find(bone=>bone.name==='handL')??bones.find(bone=>bone.name==='head');
    const position=new THREE.Vector3();
    const jointMotion=campusCrowdMotion.talk.map(clip=>{
     const poses=Array.from({length:16},(_,i)=>{
      model.pose(.8,0,0,{clip,time:clip.duration*i/16,weight:1});
      return joint.getWorldPosition(position).clone();
     });
     return Math.max(...poses.map(p=>p.distanceTo(poses[0])));
    });
    const clip=campusCrowdMotion.talk[i%2];
    model.pose(.8,i,0,{clip,time:clip.duration*.62,weight:1});
    for(const mesh of meshes)if(mesh.material.map)images.add(mesh.material.map.image);
    await Promise.all([...images].map(image=>image.decode()));
    rows.push({id:asset.id,maps:images.size,triangles:meshes.reduce((sum,mesh)=>sum+mesh.geometry.index.count/3,0),
     skeleton:bones.length,jointMotion});
   }
   const hud=document.getElementById('hud'),location=document.getElementById('location');
   hud.style.visibility=location.style.visibility='hidden';
   R.render(scene,camera);return rows;
  });
  await page.screenshot({path:path.join(out,'models.png')});
  await page.evaluate(()=>{document.getElementById('hud').style.visibility=document.getElementById('location').style.visibility='';});
  assert.equal(textured.length,6);
  assert(textured.every(model=>model.maps>0&&model.triangles<23000&&model.skeleton===(model.id==='focused'?3:9)),
   JSON.stringify(textured));
  assert(textured.filter(model=>model.id!=='focused').every(model=>model.jointMotion.every(motion=>motion>.025)));
  const report=await page.evaluate(async()=>{
   const output={},seen=new Set();
   for(const id of ['college','college1','college2']){
    if(id!==currentLocation)switchLocation(id,{fresh:true});
    gameTime.set(1,12,0);
    const {actors,container,update}=activeWorld.campusCrowd,minute=REAL_MS_PER_GAME_MINUTE;
    const noon=clockElapsedMs;
    update(noon,null,true);
    const schedule=actors.every(a=>a.root.visible);
    const geometry=new Set(),mats=new Set(),models=new Set(),areas={};
    for(const actor of actors){
     const {model,area}=actor.root.userData;
     seen.add(model);models.add(model);
     const p=actor.root.position;
     const displayed=actor.root.getWorldPosition(new THREE.Vector3());
     if(displayed.distanceTo(p)>.001)throw Error('Crowd collision differs from rendered position: '+actor.root.name);
     (areas[area]??=[]).push({at:p.toArray(),model,floor:activeWorld.roomAt?.(p.x,p.z,p.y)});
     for(const mesh of actor.root.children)if(mesh.isSkinnedMesh){geometry.add(mesh.geometry);mats.add(mesh.material);}
    }
    const starts=actors.map(actor=>actor.root.position.clone());
    const staticHits=[],crowdBlocks=[],motions=new Set(),moving=new Set();
    for(let frames=0;frames<65;frames++){
     update(noon+frames*200,null);
     for(const [i,actor] of actors.entries()){
      const {x,y,z}=actor.root.position;
      if(actor.root.position.distanceToSquared(starts[i])>1e-10)moving.add(actor.root.name);
      motions.add(actor.root.userData.motion);
      if(!actor.root.visible||!actor.root.position.toArray().every(Number.isFinite))throw Error('Invalid crowd pose');
      if(activeWorld.groundAt&&activeWorld.groundAt(x,z,y)===null)staticHits.push(actor.root.name+' has no floor');
      if(activeWorld.colliders.some(([a,b,c,d,lo=-Infinity,hi=Infinity])=>x>a-.32&&x<c+.32&&z>b-.32&&z<d+.32&&y+1.68>lo+.025&&y<hi-.025))staticHits.push(actor.root.name+' clips a solid');
     for(const [level,points] of CAMPUS_CROWD_LAYOUT[id].corridors)if(Math.abs(y-level)<.45){
      for(let i=1;i<points.length;i++){
       const [a,b]=points[i-1],[c,d]=points[i],dx=c-a,dz=d-b;
       const t=THREE.MathUtils.clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz),0,1);
       if(Math.hypot(x-a-t*dx,z-b-t*dz)<.56)crowdBlocks.push(actor.root.name);
      }
     }
     }
    }
    let pitchExtras=[],coachOnDuty=null;
    if(id==='college'){
     const [x1,z1,x2,z2]=collegeSportsCourtyard.userData.pitch.bounds;
     pitchExtras=actors.filter(({root:{position:{x,z}}})=>x>=x1-3&&x<=x2+3&&z>=z1-3&&z<=z2+3)
      .map(({root})=>root.name);
     const {root,post,state}=activeWorld.peTeacher;
     coachOnDuty=root.visible&&state.working&&root.position.x===post.x&&root.position.z===post.z;
    }
    update(21*60*minute,null,true);
    const empty=actors.every(a=>!a.root.visible);
    update(noon,null,true);
    const justOneLayer=activeWorld.scene.children.filter(c=>c.name===container.name).length===1;
    output[id]={count:actors.length,models:[...models],motions:[...motions],moving:[...moving],pitchExtras,coachOnDuty,areas,
     staticHits:[...new Set(staticHits)],crowdBlocks:[...new Set(crowdBlocks)],schedule,empty,justOneLayer,
     uniqueMeshes:geometry.size,draws:actors.reduce((sum,a)=>sum+a.root.children.filter(m=>m.isSkinnedMesh).length,0)};
   }
   window.crowdDraw=async(id,eye,target)=>{
    if(currentLocation!==id)switchLocation(id,{fresh:true,exitingCollege:true});
    gameTime.set(1,12,0);
    const world=activeWorld,images=new Set();
    world.campusCrowd.container.traverse(o=>{if(o.material?.map?.image?.decode)images.add(o.material.map.image);});
    await Promise.all([...images].map(i=>i.decode()));
    C.position.set(...eye);feetY=eye[1]-1.7;C.lookAt(...target);
    world.campusCrowd.update(clockElapsedMs,{x:eye[0],z:eye[2],feet:feetY},true);
    hud.textContent=zone(C.position.x,C.position.z);applyGameLighting(world);R.render(world.scene,C);
   };
   return {locations:output,allModels:[...seen]};
  });
  report.textured=textured;
  console.log(JSON.stringify(Object.fromEntries(Object.entries(report.locations).map(([id,r])=>
   [id,{count:r.count,moving:r.moving,pitchExtras:r.pitchExtras,coachOnDuty:r.coachOnDuty,staticHits:r.staticHits,crowdBlocks:r.crowdBlocks}]))));
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');
  for(const [id,eye,target] of [
   ['college',[-1,2.05,2.3],[-6.8,1.15,-3.0]],
   ['college1',[1.7,1.73,7.45],[4.7,1.1,9.6]],
   ['college2',[.55,1.73,-.8],[3.9,1,-3.35]],
  ]){
   await page.evaluate(args=>crowdDraw(...args),[id,eye,target]);
   await page.screenshot({path:path.join(out,id+'.png')});
  }
  assert.equal(report.allModels.length,6);
  for(const item of Object.values(report.locations)){
   assert(item.count>=6&&item.schedule&&item.empty&&item.justOneLayer);
   assert(item.motions.includes('Talking.fbx')&&item.motions.includes('Talking (1).fbx'));
   assert(item.motions.every(motion=>['idle','Talking.fbx','Talking (1).fbx'].includes(motion)));
   assert.deepEqual(item.moving,[]);
   assert.deepEqual(item.staticHits,[]);
   assert.deepEqual(item.crowdBlocks,[]);
  }
  assert.deepEqual(Object.values(report.locations).map(item=>item.count),[15,8,9]);
  assert.deepEqual(report.locations.college.pitchExtras,[]);
  assert.equal(report.locations.college.coachOnDuty,true);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
