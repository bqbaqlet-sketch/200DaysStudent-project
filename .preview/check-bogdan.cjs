const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const {browserOptions, startTester} = require('./test-runtime.cjs');

const root = path.resolve(__dirname, '..');
const game = fs.readdirSync(root).find(name => name.endsWith('.html') && name !== 'index.html');
const out = path.join(__dirname, 'bogdan-qa');
fs.mkdirSync(out, {recursive: true});

(async () => {
 const browser = await chromium.launch({...browserOptions(), headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
 try {
  const page = await browser.newPage({viewport: {width: 1100, height: 760}});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/three.min.js', route => route.fulfill({path: require.resolve('three/build/three.min.js'), contentType: 'application/javascript'}));
  await page.addInitScript(() => { requestAnimationFrame = () => 0; Element.prototype.requestFullscreen = () => Promise.reject(); });
  await page.goto(pathToFileURL(path.join(root, game)).href, {waitUntil: 'load', timeout: 60000});
  await startTester(page);
  const result = await page.evaluate(async () => {
   switchLocation('college1', {fresh: true});
   gameTime.set(1, 8, 0);
   const actor = activeWorld.bogdan108, anchor = actor.root.parent;
   const seat = activeWorld.student108Seats.find(s => s.id === 'bogdan-108');
   const ilya = activeWorld.student108Seats.find(s => s.id === 'student-front-108');
   const boris = activeWorld.student108Seats.find(s => s.id === 'boris-108');
   const pose = {seated: actor.state.phase === 'seated', seat: [seat.tableX, seat.tableZ, seat.side],
    ilya: [ilya.tableX, ilya.tableZ, ilya.side], boris: [boris.tableX, boris.tableZ, boris.side], walk: actor.model.root.userData.walkSource, idle: bogdanMotion.seated.sourceClip};
   for(const npc of [actor, activeWorld.frontStudent108, activeWorld.boris108]) {
    for(const key of ['map', 'normalMap', 'roughnessMap']) await npc.model.mesh.material[key].image.decode();
   }
   const worldPoint = (x,y,z) => anchor.localToWorld(new THREE.Vector3(x,y,z));
   C.position.copy(worldPoint(7.3,2.2,13.85));
   C.lookAt(worldPoint(4.3,1.03,15.24));
   C.updateMatrixWorld();
   notice.style.display = 'none';
   hud.textContent='Корпус 1 · Кабинет 108';
   applyGameLighting(activeWorld);
   R.render(activeWorld.scene, C);
   return pose;
  });
  assert(result.seated);
  assert.deepEqual(result.seat,[3.25,15.51,-1]);
  assert.deepEqual(result.ilya,[6.65,15.51,-1]);
  assert.deepEqual(result.boris,[4.95,15.51,-1]);
  assert.equal(result.walk,'Walk_Loop');
  assert.equal(result.idle,'Sitting_Idle_Loop');
  await page.screenshot({path: path.join(out, 'bogdan-in-classroom.png')});

  const motion = await page.evaluate(async () => {
   const model = buildBogdanModel(), {root, mesh, names} = model;
   const stage = new THREE.Scene();
   stage.background = new THREE.Color(0xd1d0cc);
   stage.add(new THREE.HemisphereLight(0xffffff,0x726960,1.35));
   stage.add(root);
   for(const key of ['map', 'normalMap', 'roughnessMap']) await mesh.material[key].image.decode();
   model.setSeatedAt(0);
   const p = mesh.geometry.attributes.position, idx = mesh.geometry.index;
   const a = new THREE.Vector3(), b = new THREE.Vector3();
   const sampleVertices = [];
   for(let i=0;i<p.count;i++)if(p.getY(i)<.032)sampleVertices.push(i);
   const edges = [];
   for(let i=0;i<idx.count;i+=3)for(let j=0;j<3;j++){
    const v=idx.getX(i+j), u=idx.getX(i+(j+1)%3);
    const length=a.fromBufferAttribute(p,v).distanceTo(b.fromBufferAttribute(p,u));
    if(length>=.012)edges.push([v,u,length]);
   }
   let minSole=Infinity, maxSole=-Infinity, maxStretch=0, maxTime=0, maxEdge=null, maxWalkStretch=0;
   const joints=[];
   const sample=time=>{
    const walking=time<1;
    model.pose({time,walking:walking?1:0,gait:time,height:walking?model.standingHeight:.535,sitting:walking?0:1});
    root.updateMatrixWorld(true);
    for(const name of ['head','footL','footR','handL','handR']){
     const position=names[name].getWorldPosition(a);
     if(!position.toArray().every(Number.isFinite))throw Error('Bad joint '+name);
    }
    for(const [v,u,length] of edges){
     mesh.boneTransform(v,a.fromBufferAttribute(p,v));
     mesh.boneTransform(u,b.fromBufferAttribute(p,u));
     if(!a.toArray().every(Number.isFinite)||!b.toArray().every(Number.isFinite))throw Error('Bad skin vertex');
     const ratio=a.distanceTo(b)/length;
     if(ratio>maxStretch){maxStretch=ratio;maxTime=time;maxEdge=[v,u,p.getY(v),p.getY(u)];}
     if(walking)maxWalkStretch=Math.max(maxWalkStretch,ratio);
    }
    if(walking){
     let sole=Infinity;
     for(const i of sampleVertices)sole=Math.min(sole,mesh.boneTransform(i,a.fromBufferAttribute(p,i)).y);
     minSole=Math.min(minSole,sole);
     maxSole=Math.max(maxSole,sole);
     joints.push(names.footL.getWorldPosition(a).z);
    }
   };
   for(let i=0;i<32;i++)sample(i/32);
   for(let i=0;i<12;i++)sample(1.2+i*.31);
   const camera = new THREE.PerspectiveCamera(33,1100/760,.01,20);
   camera.position.set(2.2,1.12,3.1);
   camera.lookAt(0,.95,0);
   window.bogdanPosePreview=phase=>{
    model.pose({time:phase,walking:1,gait:phase,height:model.standingHeight,sitting:0});
    R.render(stage,camera);
   };
   bogdanPosePreview(.30);
   return {minSole,maxSole,maxStretch,maxTime,maxEdge,maxWalkStretch,stepTravel:Math.max(...joints)-Math.min(...joints)};
  });
  fs.writeFileSync(path.join(out,'model-report.json'),JSON.stringify({result,motion,errors},null,2)+'\n');
  console.log(JSON.stringify({result,motion,errors}));
  assert(motion.stepTravel>.40,'The online walk must produce a full step');
  assert(motion.minSole>-.08&&motion.maxSole<.09,'Shoe contact is outside floor tolerance');
  assert(motion.maxWalkStretch<2.4&&motion.maxStretch<2.9,'Skin stretches visibly');
  assert.deepEqual(errors,[]);
  await page.screenshot({path: path.join(out, 'bogdan-walking.png')});
  await page.evaluate(() => bogdanPosePreview(.72));
  await page.screenshot({path: path.join(out, 'bogdan-walking-other-step.png')});
 } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
