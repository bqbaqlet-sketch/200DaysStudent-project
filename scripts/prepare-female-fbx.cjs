const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),THREE=require('three');
const {createHash}=require('node:crypto');
const [walkFile,turnFile]=process.argv.slice(2);
if(!walkFile||!turnFile)throw Error('Usage: node scripts/prepare-female-fbx.cjs <walk.fbx> <turn.fbx>');

// Use the version of FBXLoader bundled with the project's Three.js version.
const loader={...THREE,TextureLoader:class extends THREE.TextureLoader{load(){return new THREE.Texture();}}};
vm.runInNewContext(fs.readFileSync(require.resolve('three/examples/js/loaders/FBXLoader.js'),'utf8'),{
 THREE:loader,fflate:require('three/examples/js/libs/fflate.min.js'),console,TextDecoder
});
const sides=['Right','Left'],frames=64,up=new THREE.Vector3(0,1,0);
const radians=a=>Math.atan2(Math.sin(a),Math.cos(a));
const position=bone=>bone.getWorldPosition(new THREE.Vector3());
const rotation=bone=>bone.getWorldQuaternion(new THREE.Quaternion());
const yawOf=q=>new THREE.Euler().setFromQuaternion(q,'YXZ').y;

function convert(file,loop){
 const source=fs.readFileSync(file);
 const rig=new loader.FBXLoader().parse(Uint8Array.from(source).buffer,path.dirname(file)+'/');
 const bones={};rig.traverse(object=>{if(object.isBone)bones[object.name.replace(/^mixamorig:?/,'')]=object;});
 const clip=rig.animations.find(clip=>clip.duration>0&&clip.tracks.length);
 if(!clip||!bones.Hips||!bones.Spine2)throw Error('Expected a Mixamo motion in '+file);
 rig.updateMatrixWorld(true);
 const armLength=sides.map(side=>position(bones[side+'Arm']).distanceTo(position(bones[side+'ForeArm']))+
  position(bones[side+'ForeArm']).distanceTo(position(bones[side+'Hand']))).map(length=>length*.01);
 const legLength=sides.map(side=>position(bones[side+'UpLeg']).distanceTo(position(bones[side+'Leg']))+
  position(bones[side+'Leg']).distanceTo(position(bones[side+'Foot']))).map(length=>length*.01);
 const hipBind=rotation(bones.Hips).invert(),spineBind=rotation(bones.Spine2).invert();
 const mixer=new THREE.AnimationMixer(rig),action=mixer.clipAction(clip);
 action.setLoop(THREE.LoopOnce,1).play();action.clampWhenFinished=true;
 const poses=[];
 for(let i=0;i<=frames;i++){
  mixer.setTime(i/frames*clip.duration);rig.updateMatrixWorld(true);
  const hip=position(bones.Hips).multiplyScalar(.01);
  const hipTurn=rotation(bones.Hips).multiply(hipBind),yaw=yawOf(hipTurn);
  const unturn=new THREE.Quaternion().setFromAxisAngle(up,-yaw);
  const torso=rotation(bones.Spine2).multiply(spineBind).premultiply(unturn);
  const arm=sides.map(side=>position(bones[side+'Hand']).sub(position(bones[side+'Arm'])).multiplyScalar(.01).applyQuaternion(unturn));
  const feet=sides.map(side=>{
   const bone=bones[side+'Foot'],point=position(bone).multiplyScalar(.01);
   const local=point.clone().sub(hip).applyQuaternion(unturn);
   return {point,local,yaw:yawOf(rotation(bone))};
  });
  poses.push({hip,yaw,hipTurn:hipTurn.premultiply(unturn),torso,arm,feet});
 }
 const first=poses[0],last=poses[frames],delta=radians(last.yaw-first.yaw);
 const footMin=sides.map((_,i)=>Math.min(...poses.map(p=>p.feet[i].point.y)));
 const stride=last.hip.z-first.hip.z,hipMean=poses.slice(0,frames).reduce((sum,p)=>sum+p.hip.y,0)/frames;
 const footYaw=[0,0];
 const sample=poses.map((p,i)=>{
  const f=i/frames;
  return [
   p.hip.x-THREE.MathUtils.lerp(first.hip.x,last.hip.x,f),p.hip.y-(loop?hipMean:first.hip.y),
   ...p.hipTurn.toArray(),...p.torso.toArray(),
   ...p.arm.flatMap(v=>v.toArray()),
   ...p.feet.flatMap(({point,local,yaw},side)=>{
    if(i)footYaw[side]+=radians(yaw-poses[i-1].feet[side].yaw);
    return [local.x-first.feet[side].local.x,point.y-footMin[side],
     local.z-first.feet[side].local.z,footYaw[side]];
   }),
   loop?0:Math.min(1,Math.max(0,radians(p.yaw-first.yaw)/delta))
  ];
 });
 // Put the right-foot swing peak at the solver's phase .81. Foot tracking
 // still uses world contacts, while the swing curve comes from this clip.
 const peak=poses.slice(0,frames).reduce((best,p,i)=>p.feet[0].point.y>poses[best].feet[0].point.y?i:best,0);
 const phase=loop?(peak/frames+.19)%1:0;
 if(loop?stride<.3:Math.abs(delta)<2.7)throw Error('Unexpected motion in '+file);
 return {source:path.basename(file),sha256:createHash('sha256').update(source).digest('hex'),duration:clip.duration,frames,
  channels:sample[0].length,phase,armLength,legLength,samples:Buffer.from(Float32Array.from(sample.flat()).buffer).toString('base64')};
}

const data={walk:convert(walkFile,true),turn:convert(turnFile,false)};
const out=path.resolve(__dirname,'../assets/characters/shared/female-fbx-motion.json');
fs.writeFileSync(out,JSON.stringify(data)+'\n');
for(const clip of Object.values(data))console.log(clip.source,clip.duration.toFixed(2)+'s',clip.frames+' samples');
