// Equivalent world switches with the real WebGL renderer. Run from the repository.
const {chromium}=require('playwright');
const {browserOptions}=require('./test-runtime.cjs');
const {pathToFileURL}=require('url'),path=require('path'),fs=require('fs'),assert=require('assert/strict');
const label=process.argv[2]||'local',desktop=process.argv.includes('--desktop');
(async()=>{
 const browser=await chromium.launch({...browserOptions(),headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-precise-memory-info']});
 let server;
 try{
 const p=await browser.newPage(desktop?{viewport:{width:1280,height:720}}:{viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:3});
 const errors=[],rows=[];
 p.on('crash',()=>{throw Error('page crashed')});
 p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
 p.on('console',msg=>{if(/Scene loading failed|GL_INVALID|WebGLProgram.*error|CONTEXT_LOST_WEBGL/.test(msg.text())){console.error(msg.text());errors.push(msg.text());}});
 await p.route('https://cdnjs.cloudflare.com/**/three.min.js',r=>r.fulfill({path:require.resolve('three/build/three.min.js'),contentType:'application/javascript'}));
 p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url().slice(-100));});
 const cdp=await p.context().newCDPSession(p);
 if(process.argv.includes('--limited'))await p.addInitScript(()=>{
  Object.defineProperty(navigator,'deviceMemory',{value:2});
  Object.defineProperty(navigator,'hardwareConcurrency',{value:4});
 });
 if(process.argv.includes('--standard'))await p.addInitScript(()=>{
  Object.defineProperty(navigator,'deviceMemory',{value:8});
  Object.defineProperty(navigator,'hardwareConcurrency',{value:8});
 });
 await p.addInitScript(()=>{
  const raf=requestAnimationFrame.bind(window);
  window.requestAnimationFrame=f=>f.name==='loop'?0:raf(f);
  Element.prototype.requestFullscreen=()=>Promise.reject();
  window.slowest=0;
  new PerformanceObserver(list=>{for(const e of list.getEntries())slowest=Math.max(slowest,e.duration)}).observe({type:'longtask'});
 });
 if(process.argv.includes('--dist')){
  process.env.PORT=process.env.PORT||'17887';
  server=require('../scripts/serve.cjs');
  await require('node:events').once(server,'listening');
 }
 const entry=server?'http://127.0.0.1:'+process.env.PORT+'/index.html':process.env.GAME_INDEX||'index.html';
 await p.goto(/^http/.test(entry)?entry:pathToFileURL(path.resolve(entry)).href,{waitUntil:'load',timeout:120000});
 await p.waitForFunction(()=>typeof mainMenu!=='undefined',null,{polling:50,timeout:45000});
 if(process.argv.includes('--limited'))assert(await p.evaluate(()=>mobileGraphics.limited));
 if(process.argv.includes('--standard'))assert(await p.evaluate(()=>mobileGraphics.mobile&&!mobileGraphics.limited));
 for(const name of ['college','home','entrance4','apartment','entrance4','home','college','college1','college','college2','college','college1','college','college2','college']){
  const n=rows.length;
  await p.evaluate(({n,name})=>{
   window.before=performance.now();window.slowest=0;window.peak=performance.memory.usedJSHeapSize;
   window.monitor=setInterval(()=>peak=Math.max(peak,performance.memory.usedJSHeapSize),20);
   if(!n){mainMenu.render(100);mainMenu.render(5700);document.getElementById('testerMode').click();}
   else void requestLocation(name,{fresh:true,exitingCollege:true,fromApartment:true,exiting:true,restarting:true});
  },{name,n});
  await p.waitForFunction(name=>!sceneLoading.active&&currentLocation===name||document.querySelector('#sceneLoading[data-failed]'),name,{polling:40,timeout:120000});
  const time=await p.evaluate(()=>{clearInterval(monitor);if(sceneLoading.active)throw Error('transition failed');return Math.round(performance.now()-before)});
  await cdp.send('HeapProfiler.collectGarbage');
  const heap=await cdp.send('Runtime.getHeapUsage');
  const info=await p.evaluate(()=>{
   const assets=mobileGraphics.assets(Object.values(locations).filter(Boolean).map(w=>w.scene).concat(playerAvatar.root));
   const curr=mobileGraphics.assets([activeWorld.scene]);
   const tex=new Map(),buffers=new Set(),groups={};
   for(const [image,textures] of assets.images){
    const w=image.width||0,h=image.height||0;
    const key=(image.tagName||'data')+' '+w+'x'+h;
    const v=groups[key]??={count:0,mb:0};v.count++;v.mb+=w*h/262144;
    tex.set(image,w*h/262144);
   }
   for(const g of assets.geometries)for(const a of [...Object.values(g.attributes),g.index])if(a?.array)buffers.add(a.array.buffer);
   const sum=l=>+l.reduce((a,b)=>a+b,0).toFixed(1);
   return {peak:Math.round(window.peak/1048576),slow:slowest,rgba:sum([...tex.values()]),here:sum([...curr.images.keys()].map(k=>tex.get(k)||0)),buffers:sum([...buffers].map(b=>b.byteLength/1048576)),images:tex.size,geometry:assets.geometries.size,draw:R.info.render.calls,tris:R.info.render.triangles,gpuTex:R.info.memory.textures,losses:renderingRecovery.losses,gl:R.getContext().getError(),largest:Object.entries(groups).sort((a,b)=>b[1].mb-a[1].mb).slice(0,24)};
  });
  const row={name,time,heap:Math.round(heap.usedSize/1048576),arrays:Math.round(heap.backingStorageSize/1048576),...info};
  rows.push(row);const {largest,...small}=row;console.log(JSON.stringify(small));
  fs.writeFileSync(path.join(__dirname,label+'-transitions.json'),JSON.stringify(rows,null,1));
  assert.equal(info.gl,0);assert.equal(info.losses,0);
  const first=rows.find(x=>x.name===name);
  assert(Math.abs(info.here-first.here)<1,'Changed active image size on re-entry to '+name);
  if(!desktop&&name==='college1')assert(info.here<96,'First building texture budget exceeded');
  if(!desktop&&name==='college'&&n>7)assert(info.rgba<150,'Offscreen texture budget exceeded');
 }
 assert.deepEqual(errors,[]);
 }finally{await browser.close();server?.close();}
})().catch(e=>{console.error(String(e.stack).slice(-1250));process.exitCode=1});
