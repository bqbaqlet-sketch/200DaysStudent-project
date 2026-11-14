const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),out=path.join(__dirname,'irina-qa');fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({...require('./test-runtime.cjs').browserOptions(),headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:800,height:900}});
  await page.goto('about:blank');await page.addScriptTag({path:require.resolve('three/build/three.min.js')});
  await page.addScriptTag({path:require.resolve('three/examples/js/loaders/GLTFLoader.js')});
  await page.route('https://irina.local/model.glb',route=>route.fulfill({path:path.join(root,'assets/characters/irina/source/base_basic_pbr.glb'),contentType:'model/gltf-binary',headers:{'access-control-allow-origin':'*'}}));
  await page.route('https://irina.local/voice.mp3',route=>route.fulfill({path:path.join(root,'assets/voices/irina-late.mp3'),contentType:'audio/mpeg',headers:{'access-control-allow-origin':'*'}}));
  const metadata=await page.evaluate(async()=>{
   const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setSize(800,900);renderer.outputEncoding=THREE.sRGBEncoding;document.body.style.margin='0';document.body.append(renderer.domElement);
   const gltf=await new Promise((resolve,reject)=>new THREE.GLTFLoader().load('https://irina.local/model.glb',resolve,undefined,reject));
   const scene=new THREE.Scene();scene.background=new THREE.Color(0xa8b1b8);scene.add(gltf.scene);scene.add(new THREE.HemisphereLight(0xffffff,0x6a625b,.9));const light=new THREE.DirectionalLight(0xfff4e7,.65);light.position.set(-2,4,4);scene.add(light);
   const camera=new THREE.PerspectiveCamera(38,800/900,.01,20);
   window.irinaView=(side,head=false)=>{camera.position.set(head?.02:0,head?1.74:1,side*(head?.65:3.25));camera.lookAt(0,head?1.74:1,0);renderer.render(scene,camera)};
   const audio=await (await fetch('https://irina.local/voice.mp3')).arrayBuffer(),context=new AudioContext(),buffer=await context.decodeAudioData(audio);let peak=0;for(const value of buffer.getChannelData(0))peak=Math.max(peak,Math.abs(value));await context.close();
   return {voiceDuration:buffer.duration,voicePeak:peak};
  });
  for(const side of [1,-1]){await page.evaluate(side=>irinaView(side),side);await page.screenshot({path:path.join(out,'source-'+side+'.png')});await page.evaluate(side=>irinaView(side,true),side);await page.screenshot({path:path.join(out,'source-face-'+side+'.png')});}
  fs.writeFileSync(path.join(out,'source.json'),JSON.stringify(metadata,null,2));console.log(metadata);
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
