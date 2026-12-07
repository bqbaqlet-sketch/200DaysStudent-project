const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const {browserOptions, withoutRendering} = require('./test-runtime.cjs');
const project = path.resolve(__dirname, '..');
const output = path.join(__dirname, 'swing-boy-qa');
fs.mkdirSync(output, {recursive: true});

(async () => {
 const browser = await chromium.launch({...browserOptions(), headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-sandbox']});
 const errors = [];
 try {
  const page = await browser.newPage({viewport: {width: 760, height: 650}});
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', msg => {if (msg.type() === 'error' && /WebGLProgram|shader error/i.test(msg.text())) errors.push(msg.text());});
  const three = fs.readFileSync(require.resolve('three/build/three.min.js'), 'utf8');
  await page.route('**/three.min.js', route => route.fulfill({body: withoutRendering(three), contentType: 'application/javascript'}));
  await page.addInitScript(() => {requestAnimationFrame = () => 0; Element.prototype.requestFullscreen = () => Promise.reject();});
  const game = fs.readdirSync(project).find(n => n !== 'index.html' && n.endsWith('.html'));
  await page.goto(pathToFileURL(path.join(project, game)).href, {waitUntil: 'load', timeout: 120000});
  await page.evaluate(() => {
   mainMenu.start('tester');
   switchLocation('home');
   gameWeather.preview(9, 18);
   gameTime.set(gameTime.get().day, 12, 0);
   activeWorld.updateCharacters(null, true);
   window.boy = activeWorld.yardChildren.actors.find(a => a.activity === 'swing');
   activeWorld.pedestrians.container.visible = false;
  });
  await page.waitForFunction(() => boy.child.model.mesh.material.map.image.complete, null, {timeout: 30000});

  const report = await page.evaluate(() => {
   const {child, swing} = boy, {model, chainHands} = child;
   const pose = (t, blend = 1) => activeWorld.yardChildren.activities.swing(boy, t, blend);
   const rest = chainHands.open.attributes.position;
   const points = ['L', 'R'].map((side, i) => {
    const thumb = [], fingers = [], sign = i ? 1 : -1;
    for (let v = 0; v < rest.count; v++) {
     const x = rest.getX(v) * sign, z = rest.getZ(v);
     // Independent landmarks on the original OBJ. The thumb branches at +Z
     // near X=.60. Use the skin surface, not an IK target, to test contact.
     if (x > .619 && z > .045) thumb.push(v);
     if (x > .678 && z < .022) fingers.push(v);
    }
    const pads = [[-.067, -.050], [-.050, -.025], [-.025, .002], [.002, .022]]
     .map(([lo, hi]) => fingers.filter(v => rest.getZ(v) >= lo && rest.getZ(v) < hi));
    return {side, thumb, fingers, pads};
   });
   function skinPoint(i, p) {
    const geom = model.mesh.geometry;
    return model.mesh.boneTransform(i, p.fromBufferAttribute(geom.attributes.position, i)).applyMatrix4(model.mesh.matrixWorld);
   }
   const samples = [];
   for (let frame = 0; frame < 49; frame++) {
    pose(frame * .16);
    const seat = swing.sample().seat, part = swing.part.group;
    const board = part.worldToLocal(seat.clone());
    let meshSeatGap = Infinity;
    const p = new THREE.Vector3();
    for (let v = 0; v < rest.count; v++) {
     if (rest.getY(v)<.66 || rest.getY(v)>.92) continue;
     part.worldToLocal(skinPoint(v,p)).sub(board);
     if (Math.abs(p.x)<.29 && Math.abs(p.z)<.19) meshSeatGap=Math.min(meshSeatGap,p.y);
    }
    const hands = points.map(({side, thumb, fingers, pads}, i) => {
     const grip = boy.handGrips[i], hand = model.names['hand' + side];
     const center = hand.localToWorld(chainHands.frames[i].center.clone());
     const wrist = hand.getWorldPosition(new THREE.Vector3());
     const forward = new THREE.Vector3(Math.sin(boy.root.rotation.y), 0, Math.cos(boy.root.rotation.y));
     forward.addScaledVector(grip.axis, -forward.dot(grip.axis)).normalize();
     function contact(vertices, direction) {
      let clearance = Infinity, minRadius = Infinity, axial = 0;
      for (const v of vertices) {
       const delta = skinPoint(v,p).sub(grip.center), height = delta.dot(grip.axis);
       axial += height;
       delta.addScaledVector(grip.axis,-height);
       const radius = delta.length();
       minRadius = Math.min(minRadius,radius);
       if (direction*delta.dot(forward) > .005) clearance = Math.min(clearance, Math.abs(radius-.012));
      }
      return {clearance, minRadius, axial: axial/vertices.length};
     }
     const arm = model.names['arm'+side].getWorldPosition(new THREE.Vector3());
     const elbow = model.names['elbow'+side].getWorldPosition(new THREE.Vector3());
     return {name: side, thumb: contact(thumb,-1), fingers: contact(fingers,1),
      padClearance: pads.map(pad => contact(pad,1).clearance),
      boneContact: center.distanceTo(grip.center), attachment: part.worldToLocal(center).toArray(),
      wristDepth: wrist.clone().sub(grip.center).dot(forward),
      correctSide: boy.root.worldToLocal(wrist.clone()).x * (i ? -1 : 1) > 0,
      elbowAngle: elbow.clone().sub(arm).angleTo(elbow.clone().sub(wrist))*180/Math.PI};
    });
    samples.push({theta:swing.theta,meshSeatGap,hands});
   }
   function thumbMovement() {
    const {position} = model.mesh.geometry.attributes;
    const tip = points[0].thumb.reduce((best,v) => rest.getZ(v)>rest.getZ(best)?v:best);
    return new THREE.Vector3().fromBufferAttribute(position,tip).distanceTo(new THREE.Vector3().fromBufferAttribute(rest,tip));
   }
   const transitions=[];
   for(const blend of [0,.4,.6,.74,1,.74,.6,.4,0]){
    pose(0,blend);
    const frame=chainHands.frames[0];
    const miss=model.names.handL.localToWorld(frame.center.clone()).distanceTo(boy.handGrips[0].center);
    transitions.push({blend,thumb:thumbMovement(),miss});
   }
   const openAtRelease = model.mesh.geometry === chainHands.open;
   child.groundPose({height:model.standingHeight,time:1,walking:1,gait:.25},activeWorld.outdoorSurfaces);
   return {samples,transitions,openAtRelease,openWalking:model.mesh.geometry===chainHands.open};
  });
  fs.writeFileSync(path.join(output,'report.json'), JSON.stringify(report,null,2));

  for (const view of ['front','side','left-hand','right-hand','forward','backward']) {
   await page.evaluate(view => {
    const unit=boy.swing;
    const omega=Math.sqrt(9.81/unit.length);
    const time=view==='forward'?Math.PI*2.5/omega:view==='backward'?Math.PI*3.5/omega:0;
    activeWorld.yardChildren.activities.swing(boy,time);
    const at=unit.sample().seat.clone();
    const forward=new THREE.Vector3(Math.sin(boy.root.rotation.y),0,Math.cos(boy.root.rotation.y));
    const right=new THREE.Vector3(Math.cos(boy.root.rotation.y),0,-Math.sin(boy.root.rotation.y));
    if(view.endsWith('hand')){
     at.copy(boy.handGrips[view==='left-hand'?0:1].center);
     C.position.copy(at).addScaledVector(forward,.30).addScaledVector(right, view==='left-hand'?.20:-.20);
     C.position.y+=.10;
    }else{
     at.y+=.24;
     C.position.copy(at).addScaledVector(forward,view==='side'?1.05:1.48).addScaledVector(right,view==='side'?1.32:0);
     C.position.y+=.15;
    }
    C.lookAt(at);
    C.updateMatrixWorld();
    applyGameLighting(activeWorld);
    R.nativeRender.call(R,activeWorld.scene,C);
   },view);
   await page.screenshot({path:path.join(output,view+'.png')});
  }
  for(const row of report.samples){
   assert(row.meshSeatGap>-.005 && row.meshSeatGap<.025,'Trousers must rest on top of the seat');
   row.hands.forEach((hand,i)=>{
    assert(hand.correctSide && hand.wristDepth<-.012,'The wrist must stay behind its own chain');
    assert(hand.elbowAngle>35 && hand.elbowAngle<150,'Keep the elbow bent and relaxed');
    assert(hand.boneContact<.002);
    const first=report.samples[0].hands[i].attachment;
    assert(Math.hypot(...hand.attachment.map((n,k)=>n-first[k]))<.002,'The grip must not slide along the tilted chain');
    assert(hand.thumb.clearance<.004 && hand.fingers.clearance<.004,'Skin must reach opposite sides of the chain: '+JSON.stringify(hand));
    assert(hand.padClearance.every(gap => gap < .008),'Each fingertip must curl around its own chain');
    assert(Math.min(hand.thumb.minRadius,hand.fingers.minRadius)>.009,'The pads must stay outside the chain core');
    assert(hand.thumb.axial>hand.fingers.axial+.008,'The actual thumb must be above the other fingers');
   });
  }
  assert(report.openAtRelease && report.openWalking);
  const middle=report.transitions.filter(p=>p.blend===.6);
  assert(middle.every(p=>p.miss<.004 && p.thumb<.0005),'Reach first, close the thumb last; open before withdrawing');
  assert(report.transitions[4].thumb>.02);
  assert.deepEqual(errors,[]);
  console.log('PASS both grips: opposed thumb pads, finger contact, fixed holds through the swing, approach and release.');
 } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
