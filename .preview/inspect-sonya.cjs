const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),out=path.join(__dirname,'sonya-qa');fs.mkdirSync(out,{recursive:true});
(async()=>{const browser=await chromium.launch({...require('./test-runtime.cjs').browserOptions(),headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox']});try{
 const page=await browser.newPage({viewport:{width:1000,height:900}});await page.route('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',r=>r.fulfill({path:require.resolve('three/build/three.min.js'),contentType:'application/javascript'}));await page.addInitScript(()=>{requestAnimationFrame=()=>0;Element.prototype.requestFullscreen=()=>Promise.reject()});
 await page.goto(pathToFileURL(path.join(root,fs.readdirSync(root).find(x=>x!=='index.html'&&x.endsWith('.html')))).href,{waitUntil:'load',timeout:60000});
 await page.evaluate(async()=>{
  window.inspectStudent=buildSonyaModel();const m=inspectStudent;m.root.scale.set(1,1,1);m.pose({height:m.standingHeight,time:0});window.inspectScene=new THREE.Scene();inspectScene.background=new THREE.Color('#c9c9c7');inspectScene.add(new THREE.HemisphereLight(0xffffff,0x66685f,.85));const light=new THREE.DirectionalLight(0xfff1e7,.65);light.position.set(-1,3,4);inspectScene.add(light);inspectScene.add(m.root);for(const key of ['map','normalMap','roughnessMap'])await m.mesh.material[key].image.decode();R.setSize(1000,900);R.setPixelRatio(1);for(const node of document.body.children)if(node!==R.domElement)node.style.display='none';window.inspectCamera=new THREE.OrthographicCamera(-.12,.12,1.65,1.41,.01,3);inspectCamera.position.z=.6;R.render(inspectScene,inspectCamera);
 });await page.screenshot({path:path.join(out,'face-after.png')});
 await page.evaluate(()=>{inspectStudent.eyes.sample(5.2-1.37+.095);R.render(inspectScene,inspectCamera)});await page.screenshot({path:path.join(out,'face-blink.png')});
 await page.evaluate(()=>inspectStudent.eyes.sample(0));
 await page.evaluate(()=>{inspectCamera.position.set(.25,0,.6);inspectCamera.lookAt(0,0,0);R.render(inspectScene,inspectCamera)});await page.screenshot({path:path.join(out,'face-three-quarter.png')});
 await page.evaluate(()=>{inspectCamera=new THREE.PerspectiveCamera(34,1000/900,.02,20);inspectCamera.position.set(0,1.10,3.5);inspectCamera.lookAt(0,.92,0);R.render(inspectScene,inspectCamera)});await page.screenshot({path:path.join(out,'full-after.png')});
 await page.evaluate(()=>{inspectStudent.mesh.skeleton.pose();R.render(inspectScene,inspectCamera)});await page.screenshot({path:path.join(out,'bind-model.png')});
 console.log('Rendered Sonya face, three-quarter view and full model');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
