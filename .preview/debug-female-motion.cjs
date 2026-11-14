const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
(async()=>{const browser=await chromium.launch({...require('./test-runtime.cjs').browserOptions(),headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox']});try{
 const page=await browser.newPage({viewport:{width:1200,height:800}});
 await page.route('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',r=>r.fulfill({path:require.resolve('three/build/three.min.js'),contentType:'application/javascript'}));
 await page.addInitScript(()=>{requestAnimationFrame=()=>0;Element.prototype.requestFullscreen=()=>Promise.reject()});
 await page.goto(pathToFileURL(path.join(root,fs.readdirSync(root).find(f=>f!=='index.html'&&f.endsWith('.html')))).href,{waitUntil:'load',timeout:60000});
 await page.evaluate(()=>{mainMenu.render(0);mainMenu.render(5601)});await page.locator('#testerMode').click();
 const report=await page.evaluate(()=>{
  switchLocation('apartment');gameTime.set(1,7,10);C.position.set(0,1.7,-2);const actor=activeWorld.mom,base=clockElapsedMs,duration=actor.state.duration,rows=[];
  let previous=null,max=0,at=null;
  for(let t=0;t<duration+.1;t+=.025){
   clockElapsedMs=base+t*1000;actor.update(clockElapsedMs,null,false);activeWorld.bathroomDoor.update(.025,null);actor.model.root.updateWorldMatrix(true,true);
   const p=actor.model.names.hips.getWorldPosition(new THREE.Vector3()),row={t,hip:p.toArray(),local:actor.model.names.hips.position.toArray(),root:actor.model.root.position.toArray(),yaw:actor.model.root.rotation.y,walking:actor.state.walking,elapsed:actor.state.elapsed};
   if(previous){const d=p.distanceTo(new THREE.Vector3(...previous.hip));if(d>max){max=d;at={d,before:previous,after:row};}if(d>.06)rows.push({d,before:previous,after:row});}previous=row;
  }
  return {max,at,rows,duration};
 });console.log(JSON.stringify(report,null,2));
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
