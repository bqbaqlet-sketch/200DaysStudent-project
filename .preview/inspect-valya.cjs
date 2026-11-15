const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),out=path.join(__dirname,'valya-qa');fs.mkdirSync(out,{recursive:true});
(async()=>{const browser=await chromium.launch({...require('./test-runtime.cjs').browserOptions(),headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox']});try{
 const page=await browser.newPage({viewport:{width:1000,height:900}});await page.route('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',r=>r.fulfill({path:require.resolve('three/build/three.min.js'),contentType:'application/javascript'}));await page.addInitScript(()=>{requestAnimationFrame=()=>0;Element.prototype.requestFullscreen=()=>Promise.reject()});
 await page.goto(pathToFileURL(path.join(root,fs.readdirSync(root).find(x=>x!=='index.html'&&x.endsWith('.html')))).href,{waitUntil:'load',timeout:60000});
 await page.evaluate(async()=>{
  window.inspectStudent=buildValyaModel();const m=inspectStudent;m.root.scale.set(1,1,1);m.pose({height:m.standingHeight,time:0});window.inspectScene=new THREE.Scene();inspectScene.background=new THREE.Color('#c9c9c7');inspectScene.add(new THREE.HemisphereLight(0xffffff,0x66685f,.85));const light=new THREE.DirectionalLight(0xfff1e7,.65);light.position.set(-1,3,4);inspectScene.add(light);inspectScene.add(m.root);for(const key of ['map','normalMap','roughnessMap'])await m.mesh.material[key].image.decode();R.setSize(1000,900);R.setPixelRatio(1);for(const node of document.body.children)if(node!==R.domElement)node.style.display='none';window.inspectCamera=new THREE.OrthographicCamera(-.12,.12,1.68,1.44,.01,3);inspectCamera.position.z=.6;R.render(inspectScene,inspectCamera);
 });await page.screenshot({path:path.join(out,'face-after.png')});
 await page.evaluate(()=>{inspectStudent.eyes.sample(4.8-.83+.095);R.render(inspectScene,inspectCamera)});await page.screenshot({path:path.join(out,'face-blink.png')});
 await page.evaluate(()=>inspectStudent.eyes.sample(0));
 await page.evaluate(()=>{inspectCamera.position.set(.25,0,.6);inspectCamera.lookAt(0,0,0);R.render(inspectScene,inspectCamera)});await page.screenshot({path:path.join(out,'face-three-quarter.png')});
 await page.evaluate(()=>{inspectCamera=new THREE.PerspectiveCamera(34,1000/900,.02,20);inspectCamera.position.set(0,1.10,3.5);inspectCamera.lookAt(0,.92,0);R.render(inspectScene,inspectCamera)});await page.screenshot({path:path.join(out,'full-after.png')});
 await page.evaluate(()=>{inspectStudent.pose({height:inspectStudent.standingHeight,walking:1,gait:.32,time:1.25});R.render(inspectScene,inspectCamera)});await page.screenshot({path:path.join(out,'walking.png')});
 const hands=await page.evaluate(()=>{
  const model=inspectStudent;model.setSeatedAt(0);model.pose({height:.535,sitting:1,walking:0,time:100});model.root.updateMatrixWorld(true);
  const g=model.mesh.geometry,p=g.attributes.position,ids=g.attributes.skinIndex,weights=g.attributes.skinWeight,point=new THREE.Vector3(),result=[];
  for(const bone of [5,11]){
   const points=[];for(let i=0;i<p.count;i++)if(Math.abs(p.getX(i))>.50)for(let k=0;k<4;k++){const get=['getX','getY','getZ','getW'][k];if(ids[get](i)===bone&&weights[get](i)>.5){model.mesh.boneTransform(i,point.fromBufferAttribute(p,i));points.push(point.clone());break;}}
   result.push({bone,vertices:points.length,minY:Math.min(...points.map(p=>p.y)),maxY:Math.max(...points.map(p=>p.y))});
  }
  const table=new THREE.Mesh(new THREE.BoxGeometry(1.16,.034,.58),new THREE.MeshStandardMaterial({color:0xdfcba7,roughness:.8}));table.position.set(0,.747,.485);inspectScene.add(table);inspectCamera.position.set(.70,1.30,1.65);inspectCamera.lookAt(0,.91,.12);R.render(inspectScene,inspectCamera);return result;
 });fs.writeFileSync(path.join(out,'hand-inspection.json'),JSON.stringify({tableTop:.764,hands},null,2)+'\n');console.log(JSON.stringify({hands}));await page.screenshot({path:path.join(out,'seated-hand-inspection.png')});
 await page.evaluate(()=>{for(const node of inspectScene.children.slice())if(node.isMesh)inspectScene.remove(node);inspectCamera.position.set(0,1.10,3.5);inspectCamera.lookAt(0,.92,0)});
 await page.evaluate(()=>{inspectStudent.mesh.skeleton.pose();R.render(inspectScene,inspectCamera)});await page.screenshot({path:path.join(out,'bind-model.png')});
 console.log('Rendered Valya face, three-quarter view and full model');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
