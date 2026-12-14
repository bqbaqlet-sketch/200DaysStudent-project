// Exercise actual media elements and sample decoding independently of the accelerated story checks.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright'),{browserOptions}=require('./test-runtime.cjs');
const root=path.join(__dirname,'..');
(async()=>{
 const browser=await chromium.launch({...browserOptions(),headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
 try{
  const page=await browser.newPage({viewport:{width:844,height:390}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/three.min.js',r=>r.fulfill({path:require.resolve('three/build/three.min.js'),contentType:'application/javascript'}));
  await page.addInitScript(()=>{window.requestAnimationFrame=()=>0;Element.prototype.requestFullscreen=()=>Promise.reject()});
  const file=fs.readdirSync(root).find(f=>f!=='index.html'&&f.endsWith('.html'));
  await page.goto(pathToFileURL(path.join(root,file)).href,{waitUntil:'load',timeout:120000});
  await page.evaluate(()=>{mainMenu.start('tester');gameAudio.unlock();gameWeather.audio.tick(2,'autumn');});
  await page.waitForFunction(()=>gameAudio.debug.decoded.includes('lunch-hall')&&gameWeather.audio.debug.playing,undefined,{polling:100,timeout:45000});
  const mix=await page.evaluate(async()=>{
   const before=gameWeather.audio.debug;
   const clip=new Audio(secondVoice('finish').file);
   await clip.play();
   const during=gameWeather.audio.debug;
   await new Promise(resolve=>clip.addEventListener('ended',resolve,{once:true}));
   await new Promise(resolve=>setTimeout(resolve,560));
   gameWeather.audio.tick(1,'autumn');
   return {before,during,after:gameWeather.audio.debug,time:clip.currentTime};
  });
  assert(mix.time>1.9&&mix.during.ducked&&mix.during.actual<mix.before.actual/10);
  assert(!mix.after.ducked&&mix.after.actual===mix.before.actual);
  const samples=await page.evaluate(()=>{
   switchLocation('college2',{fresh:true});gameTime.set(2,8,41);
   C.position.set(8.52,1.7,-7.96);feetY=0;yaw=0;gameAudio.update(.05);
   const names=gameAudio.debug.decoded.filter(s=>/^player_water_|^(drink-water|lunch-hall)$/.test(s));
   const room=()=>gameAudio.debug.loops.some(e=>e.name==='lunch-hall');
   const crowd=room();gameTime.set(2,8,52);gameAudio.update(.05);
   return {names,crowd,duringClass:room(),errors:gameAudio.debug.stats.errors};
  });
  console.log(JSON.stringify({mix,samples}));
  assert.equal(samples.names.length,8);assert(samples.crowd&&!samples.duringClass);
  assert.deepEqual(samples.errors,[]);assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e.stack.slice(0,750));process.exitCode=1;});
