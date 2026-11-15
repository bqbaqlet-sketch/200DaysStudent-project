const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),out=path.join(__dirname,'vlad-qa');fs.mkdirSync(out,{recursive:true});
(async()=>{const browser=await chromium.launch({...require('./test-runtime.cjs').browserOptions(),headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox']});try{
 const page=await browser.newPage({viewport:{width:900,height:900}});
 await page.route('https://vlad.local/model.glb',r=>r.fulfill({path:path.join(root,'assets/characters/vlad/source/original.glb'),headers:{'access-control-allow-origin':'*'}}));
 await page.goto('about:blank');await page.addScriptTag({path:require.resolve('three/build/three.min.js')});await page.addScriptTag({path:require.resolve('three/examples/js/loaders/GLTFLoader.js')});
 const info=await page.evaluate(async()=>{
  const gltf=await new Promise((resolve,reject)=>new THREE.GLTFLoader().load('https://vlad.local/model.glb',resolve,undefined,reject));window.model=gltf.scene;const box=new THREE.Box3().setFromObject(model),scale=1.84/(box.max.y-box.min.y);model.scale.setScalar(scale);model.position.set(-(box.min.x+box.max.x)/2*scale,-box.min.y*scale,0);
  window.scene=new THREE.Scene();scene.background=new THREE.Color('#c9c9c7');scene.add(new THREE.HemisphereLight(0xffffff,0x66685f,.85));const light=new THREE.DirectionalLight(0xfff1e7,.65);light.position.set(-1,3,4);scene.add(light);scene.add(model);
  window.renderer=new THREE.WebGLRenderer({antialias:true});renderer.setSize(900,900);renderer.outputEncoding=THREE.sRGBEncoding;document.body.style.margin=0;document.body.appendChild(renderer.domElement);
  window.camera=new THREE.OrthographicCamera(-.14,.14,1.87,1.59,.01,3);camera.position.z=.6;renderer.render(scene,camera);
  return new THREE.Box3().setFromObject(model);
 });console.log(info);await page.screenshot({path:path.join(out,'source-face.png')});
 await page.evaluate(()=>{camera=new THREE.PerspectiveCamera(35,1,.01,20);camera.position.set(0,1.05,3.6);camera.lookAt(0,.97,0);renderer.render(scene,camera)});await page.screenshot({path:path.join(out,'source-full.png')});
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
