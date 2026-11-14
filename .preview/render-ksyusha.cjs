const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),out=path.join(__dirname,'ksyusha-qa');
(async()=>{const browser=await chromium.launch({...require('./test-runtime.cjs').browserOptions(),headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox']});try{
 const page=await browser.newPage({viewport:{width:1280,height:800}});
 await page.route('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',r=>r.fulfill({path:require.resolve('three/build/three.min.js'),contentType:'application/javascript'}));
 await page.addInitScript(()=>{requestAnimationFrame=()=>0;Element.prototype.requestFullscreen=()=>Promise.reject()});
 await page.goto(pathToFileURL(path.join(root,fs.readdirSync(root).find(f=>f!=='index.html'&&f.endsWith('.html')))).href,{waitUntil:'load',timeout:60000});
 await page.evaluate(()=>{mainMenu.render(0);mainMenu.render(5601)});await page.locator('#testerMode').click();
 await page.evaluate(async()=>{
  switchLocation('college1');gameTime.set(1,8,40);
  for(const actor of [activeWorld.student108,activeWorld.sanya108,activeWorld.alexey108,activeWorld.misha108,activeWorld.frontStudent108,activeWorld.kira108,activeWorld.ksyusha108])for(const key of ['map','normalMap','roughnessMap'])await actor.model.mesh.material[key].image.decode();
  notice.style.display='none';window.drawKsyusha=(position,target)=>{const a=activeWorld.ksyusha108.root.parent;C.position.copy(a.localToWorld(new THREE.Vector3(...position)));C.lookAt(a.localToWorld(new THREE.Vector3(...target)));C.updateMatrixWorld();hud.textContent=zone(C.position.x,C.position.z);applyGameLighting(activeWorld);R.render(activeWorld.scene,C);};
  drawKsyusha([8.6,1.85,14.85],[5.25,1.06,13.2]);
 });await page.screenshot({path:path.join(out,'ksyusha-behind-misha.png')});
 await page.evaluate(()=>drawKsyusha([5.65,1.52,13.55],[4.465,1.17,13.035]));await page.screenshot({path:path.join(out,'ksyusha-close.png')});
 console.log('Rendered classroom and Ksyusha close-up');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
