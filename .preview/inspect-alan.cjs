const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),out=path.join(__dirname,'alan-qa');fs.mkdirSync(out,{recursive:true});
(async()=>{const browser=await chromium.launch({...require('./test-runtime.cjs').browserOptions(),headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox']});try{
 const page=await browser.newPage({viewport:{width:1000,height:900}});await page.route('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',r=>r.fulfill({path:require.resolve('three/build/three.min.js'),contentType:'application/javascript'}));await page.addInitScript(()=>{requestAnimationFrame=()=>0;Element.prototype.requestFullscreen=()=>Promise.reject()});
 await page.goto(pathToFileURL(path.join(root,fs.readdirSync(root).find(x=>x!=='index.html'&&x.endsWith('.html')))).href,{waitUntil:'load',timeout:60000});
 if(!await page.evaluate(()=>typeof buildAlanModel==='function'))await page.addScriptTag({content:'const alanAsset='+fs.readFileSync(path.join(root,'assets/characters/alan/alan-asset.json'),'utf8')+';const alanEyes='+fs.readFileSync(path.join(root,'assets/characters/alan/eye-profile.json'),'utf8')+';'+fs.readFileSync(path.join(root,'assets/characters/alan/alan-runtime.js'),'utf8')});
 await page.evaluate(async()=>{
  window.inspectStudent=buildAlanModel();const m=inspectStudent;m.root.scale.set(1,1,1);m.pose({height:m.standingHeight,time:0});window.inspectScene=new THREE.Scene();inspectScene.background=new THREE.Color('#c9c9c7');inspectScene.add(new THREE.HemisphereLight(0xffffff,0x66685f,.85));const light=new THREE.DirectionalLight(0xfff1e7,.65);light.position.set(-1,3,4);inspectScene.add(light);inspectScene.add(m.root);for(const key of ['map','normalMap','roughnessMap'])await m.mesh.material[key].image.decode();R.setSize(1000,900);R.setPixelRatio(1);for(const node of document.body.children)if(node!==R.domElement)node.style.display='none';window.inspectCamera=new THREE.OrthographicCamera(-.12,.12,1.81,1.55,.01,3);inspectCamera.position.z=.6;R.render(inspectScene,inspectCamera);
 });await page.screenshot({path:path.join(out,'face-after.png')});
 await page.evaluate(()=>{inspectStudent.eyes.sample(5.4-.44+.095);R.render(inspectScene,inspectCamera)});await page.screenshot({path:path.join(out,'face-blink.png')});
 await page.evaluate(()=>inspectStudent.eyes.sample(0));
 await page.evaluate(()=>{inspectCamera.position.set(.25,0,.6);inspectCamera.lookAt(0,0,0);R.render(inspectScene,inspectCamera)});await page.screenshot({path:path.join(out,'face-three-quarter.png')});
 await page.evaluate(()=>{inspectCamera=new THREE.PerspectiveCamera(34,1000/900,.02,20);inspectCamera.position.set(0,1.10,3.5);inspectCamera.lookAt(0,.92,0);R.render(inspectScene,inspectCamera)});await page.screenshot({path:path.join(out,'full-after.png')});
 await page.evaluate(()=>{inspectStudent.pose({height:inspectStudent.standingHeight,walking:1,gait:.32,time:1.25});R.render(inspectScene,inspectCamera)});await page.screenshot({path:path.join(out,'walking.png')});
 const deformation=await page.evaluate(()=>{
  const model=inspectStudent,g=model.mesh.geometry,p=g.attributes.position,idx=g.attributes.skinIndex,weights=g.attributes.skinWeight,edges=[],seen=new Set(),a=new THREE.Vector3(),b=new THREE.Vector3();
  for(let i=0;i<g.index.count;i+=3)for(let j=0;j<3;j++){
   const x=g.index.getX(i+j),y=g.index.getX(i+(j+1)%3),ax=Math.abs((p.getX(x)+p.getX(y))/2),h=(p.getY(x)+p.getY(y))/2,key=Math.min(x,y)+':'+Math.max(x,y);
   if(ax<.19||h<.70||h>1.35||seen.has(key))continue;seen.add(key);const length=a.fromBufferAttribute(p,x).distanceTo(b.fromBufferAttribute(p,y));if(length>.002)edges.push([x,y,length]);
  }
  const worst=[];
  for(let i=0;i<160;i++){
   const time=i*.025,distance=time*1.10;model.root.position.z=distance;model.pose({height:model.standingHeight,walking:1,gait:distance/model.cycleLength,time});model.root.updateMatrixWorld(true);
   if(i%10)continue;
   for(const [x,y,length]of edges){model.mesh.boneTransform(x,a.fromBufferAttribute(p,x));model.mesh.boneTransform(y,b.fromBufferAttribute(p,y));const ratio=a.distanceTo(b)/length;if(worst.length>=12&&ratio<=worst.at(-1).ratio)continue;
    const vertex=v=>({index:v,p:[p.getX(v),p.getY(v),p.getZ(v)],bones:[idx.getX(v),idx.getY(v),idx.getZ(v),idx.getW(v)],weights:[weights.getX(v),weights.getY(v),weights.getZ(v),weights.getW(v)]});worst.push({ratio,time,a:vertex(x),b:vertex(y)});worst.sort((a,b)=>b.ratio-a.ratio);worst.length=Math.min(12,worst.length);
   }
  }
  model.root.position.z=0;return worst;
 });fs.writeFileSync(path.join(out,'deformation.json'),JSON.stringify(deformation,null,2)+'\n');console.log(JSON.stringify({worstStretch:deformation[0]}));
 const hands=await page.evaluate(()=>{
  const model=inspectStudent;model.setSeatedAt(0);model.pose({height:.535,sitting:1,walking:0,time:100});model.root.updateMatrixWorld(true);
  const g=model.mesh.geometry,p=g.attributes.position,ids=g.attributes.skinIndex,weights=g.attributes.skinWeight,point=new THREE.Vector3(),result=[];
  const vertex=(i,target)=>{const source=new THREE.Vector3().fromBufferAttribute(p,i).lerp(new THREE.Vector3().fromBufferAttribute(g.morphAttributes.position[0],i),model.mesh.morphTargetInfluences[0]).applyMatrix4(model.mesh.bindMatrix);target.set(0,0,0);for(const get of ['getX','getY','getZ','getW'])if(weights[get](i))target.addScaledVector(source.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(model.mesh.skeleton.bones[ids[get](i)].matrixWorld,model.mesh.skeleton.boneInverses[ids[get](i)])),weights[get](i));return target.applyMatrix4(model.mesh.bindMatrixInverse);};
  for(const bone of [5,11]){
   const points=[];for(let i=0;i<p.count;i++)if(Math.abs(p.getX(i))>.49)for(let k=0;k<4;k++){const get=['getX','getY','getZ','getW'][k];if(ids[get](i)===bone&&weights[get](i)>.5){vertex(i,point);points.push(point.clone());break;}}
   const minY=Math.min(...points.map(p=>p.y));
   const lowest=[];for(let i=0;i<p.count;i++)if(Math.abs(p.getX(i))>.49){vertex(i,point);if(point.y<minY+.003)lowest.push({i,source:[p.getX(i),p.getY(i),p.getZ(i)],posed:point.toArray()});}
   result.push({bone,vertices:points.length,minY,maxY:Math.max(...points.map(p=>p.y)),lowest:lowest.slice(0,4)});
  }
  const table=new THREE.Mesh(new THREE.BoxGeometry(1.16,.034,.58),new THREE.MeshStandardMaterial({color:0xdfcba7,roughness:.8}));table.position.set(0,.747,.485);inspectScene.add(table);inspectCamera.position.set(.70,1.30,1.65);inspectCamera.lookAt(0,.91,.12);R.render(inspectScene,inspectCamera);return result;
 });fs.writeFileSync(path.join(out,'hand-inspection.json'),JSON.stringify({tableTop:.764,hands},null,2)+'\n');console.log(JSON.stringify({hands}));await page.screenshot({path:path.join(out,'seated-hand-inspection.png')});
 await page.evaluate(()=>{for(const node of inspectScene.children.slice())if(node.isMesh)inspectScene.remove(node);inspectCamera.position.set(0,1.10,3.5);inspectCamera.lookAt(0,.92,0)});
 await page.evaluate(()=>{inspectStudent.mesh.skeleton.pose();R.render(inspectScene,inspectCamera)});await page.screenshot({path:path.join(out,'bind-model.png')});
 console.log('Rendered Alan face, three-quarter view and full model');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
