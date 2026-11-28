const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),out=path.join(__dirname,'female-fbx-qa');
const game=fs.readdirSync(root).find(name=>name!=='index.html'&&name.endsWith('.html'));

(async()=>{
 const browser=await chromium.launch({...require('./test-runtime.cjs').browserOptions(),headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox']});
 try{
  fs.mkdirSync(out,{recursive:true});
  const page=await browser.newPage({viewport:{width:920,height:640}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',route=>route.fulfill({path:require.resolve('three/build/three.min.js'),contentType:'application/javascript'}));
  await page.addInitScript(()=>{requestAnimationFrame=()=>0;Element.prototype.requestFullscreen=()=>Promise.reject();});
  await page.goto(pathToFileURL(path.join(root,game)).href,{waitUntil:'load',timeout:60000});
  await page.evaluate(()=>mainMenu.start('tester'));
  const report=await page.evaluate(async()=>{
   const models={ksyusha:buildKsyushaModel(),alan:buildAlanModel(),bogdan:buildBogdanModel(),ilya:buildFrontStudentModel()};
   const results={};
   for(const [id,model] of Object.entries(models)){
    const g=model.mesh.geometry,position=g.attributes.position,weight=g.attributes.skinWeight;
    if(weight.normalized)g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(Float32Array.from(weight.array,v=>v/255),4));
    model.root.scale.set(1,1,1);
    const vertices=[],chin=model.names.head.getWorldPosition(new THREE.Vector3());
    for(let i=0;i<position.count;i++){
     const point=new THREE.Vector3().fromBufferAttribute(position,i).sub(chin);
     if(Math.abs(point.x)<.076&&point.y>-.024&&point.y<.051&&point.z>.078)vertices.push(i);
    }
    let displacement=0;
    for(const look of [-.62,0,.62]){
     model.pose({height:model.standingHeight-.30,sitting:1,time:9,look,headPitch:.09});
     model.root.updateMatrixWorld(true);model.mesh.skeleton.update();
     for(const index of vertices){
      const original=new THREE.Vector3().fromBufferAttribute(position,index);
      const rigid=model.names.head.localToWorld(original.clone().sub(chin));
      const skinned=model.mesh.localToWorld(model.mesh.boneTransform(index,original));
      displacement=Math.max(displacement,rigid.distanceTo(skinned));
     }
    }
    results[id]={vertices:vertices.length,displacement};
   }
   const model=models.ksyusha,root=model.root;
   const turns=[-Math.PI,Math.PI].map(delta=>{
    let maximumLift=0,maximumSpeed=0,minimum=Infinity,last=[];
    for(let i=0;i<=60;i++){
     const progress=i/60,angle=characterEase(progress)*delta;
     root.rotation.y=angle;
     model.pose({height:model.standingHeight-.023*Math.sin(progress*Math.PI),turning:{progress,angle,delta},time:i/60});
     root.updateMatrixWorld(true);
     const feet=['L','R'].map(side=>model.names['foot'+side].getWorldPosition(new THREE.Vector3()));
     minimum=Math.min(minimum,...feet.map(p=>p.y));
     maximumLift=Math.max(maximumLift,...feet.map(p=>p.y));
     if(i)maximumSpeed=Math.max(maximumSpeed,...feet.map((p,j)=>60*p.distanceTo(last[j])));
     last=feet;
    }
    return {minimum,maximumLift,maximumSpeed};
   });
   const imagePromises=Object.values(models).map(model=>model.mesh.material.map.image.decode());
   await Promise.allSettled(imagePromises);
   window.drawHead=id=>{
    const model=models[id],stage=new THREE.Scene();
    stage.background=new THREE.Color(0xe7e6de);stage.add(model.root,new THREE.HemisphereLight(0xffffff,0xa39a8c,.85));
    const light=new THREE.DirectionalLight(0xfff3e7,.55);light.position.set(-.6,2.5,1.9);stage.add(light);
    model.root.rotation.set(0,0,0);model.root.scale.set(1,1,1);
    model.pose({height:model.standingHeight-.29,sitting:1,time:7,look:.52,headPitch:.04});
    model.root.updateMatrixWorld(true);
    const point=model.names.head.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0,.09,.015));
    const camera=new THREE.PerspectiveCamera(38,sw/sh,.02,8);
    camera.position.copy(point).add(new THREE.Vector3(-.22,.070,.58));
    camera.lookAt(point);R.render(stage,camera);
   };
   return {results,turns,clips:model.motion.clips};
  });
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');
  for(const id of Object.keys(report.results)){
   await page.evaluate(id=>drawHead(id),id);
   await page.screenshot({path:path.join(out,id+'.png')});
  }
  console.log(JSON.stringify(report));
  assert.deepEqual(report.clips,['Walk W_ Briefcase.fbx','Catwalk Walk Start Backwards 180L.fbx']);
  for(const result of Object.values(report.results))assert(result.vertices>10&&result.displacement<.008,'The lower face should turn rigidly');
  for(const turn of report.turns)assert(turn.minimum>.040&&turn.maximumLift<.25&&turn.maximumSpeed<2.6,'The clip should produce grounded continuous turns');
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
