const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),out=path.join(__dirname,'andrey-qa');fs.mkdirSync(out,{recursive:true});
(async()=>{const browser=await chromium.launch({...require('./test-runtime.cjs').browserOptions(),headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox']});try{
 const page=await browser.newPage({viewport:{width:900,height:900}});
 await page.route('https://andrey.local/*',r=>r.fulfill({path:path.join(root,'assets/characters/andrey/source',new URL(r.request().url()).pathname.slice(1)),headers:{'access-control-allow-origin':'*'}}));
 await page.goto('about:blank');await page.addScriptTag({path:require.resolve('three/build/three.min.js')});await page.addScriptTag({path:require.resolve('three/examples/js/loaders/OBJLoader.js')});
 const info=await page.evaluate(async()=>{
  window.model=await new THREE.OBJLoader().loadAsync('https://andrey.local/base.obj');
  const loader=new THREE.TextureLoader(),textures=await Promise.all(['diffuse','normal','roughness','metallic'].map(name=>loader.loadAsync('https://andrey.local/texture_'+name+'.png')));textures[0].encoding=THREE.sRGBEncoding;
  const material=new THREE.MeshStandardMaterial({map:textures[0],normalMap:textures[1],roughnessMap:textures[2],metalnessMap:textures[3],metalness:1,roughness:1});model.traverse(node=>{if(node.isMesh)node.material=material;});
  window.scene=new THREE.Scene();scene.background=new THREE.Color('#c9c9c7');scene.add(new THREE.HemisphereLight(0xffffff,0x66685f,.85));const light=new THREE.DirectionalLight(0xfff1e7,.65);light.position.set(-1,3,4);scene.add(light);scene.add(model);
  window.renderer=new THREE.WebGLRenderer({antialias:true});renderer.setSize(900,900);renderer.outputEncoding=THREE.sRGBEncoding;document.body.style.margin=0;document.body.appendChild(renderer.domElement);
  window.camera=new THREE.OrthographicCamera(-.14,.14,1.91,1.63,.01,3);camera.position.z=.6;renderer.render(scene,camera);return new THREE.Box3().setFromObject(model);
 });console.log(info);await page.screenshot({path:path.join(out,'source-face.png')});
 await page.evaluate(()=>{camera=new THREE.PerspectiveCamera(35,1,.01,20);camera.position.set(0,1.05,3.6);camera.lookAt(0,.97,0);renderer.render(scene,camera)});await page.screenshot({path:path.join(out,'source-full.png')});
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
