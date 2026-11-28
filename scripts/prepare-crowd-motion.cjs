const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),THREE=require('three');
const {createHash}=require('node:crypto');
const folder=process.argv[2];
if(!folder)throw Error('Usage: node scripts/prepare-crowd-motion.cjs <folder with the three supplied FBX files>');
const loader={...THREE,TextureLoader:class extends THREE.TextureLoader{load(){return new THREE.Texture();}}};
vm.runInNewContext(fs.readFileSync(require.resolve('three/examples/js/loaders/FBXLoader.js'),'utf8'),{
 THREE:loader,fflate:require('three/examples/js/libs/fflate.min.js'),TextDecoder,console
});
const sides=['Right','Left'],euler=new THREE.Euler();
const rotation=bone=>bone.getWorldQuaternion(new THREE.Quaternion());
const position=bone=>bone.getWorldPosition(new THREE.Vector3());
const angles=q=>euler.setFromQuaternion(q,'YXZ').toArray().slice(0,3);

function convert(filename,walk){
 const bytes=fs.readFileSync(path.join(folder,filename));
 const rig=new loader.FBXLoader().parse(Uint8Array.from(bytes).buffer,'');
 const bones={};
 rig.traverse(bone=>{if(bone.isBone)bones[bone.name.replace(/^mixamorig:?/,'')]=bone;});
 const clip=rig.animations.find(clip=>clip.duration>0&&clip.tracks.length);
 if(!clip||!bones.Spine2||!bones.LeftFoot||!bones.RightArm)throw Error('Missing humanoid animation in '+filename);
 const mixer=new THREE.AnimationMixer(rig),action=mixer.clipAction(clip);
 action.setLoop(THREE.LoopOnce,1).play();action.clampWhenFinished=true;
 const frameCount=walk?64:Math.ceil(clip.duration*24),keys=[];
 rig.updateMatrixWorld(true);
 const armLengths=sides.map(side=>position(bones[side+'Arm']).distanceTo(position(bones[side+'ForeArm']))+
  position(bones[side+'ForeArm']).distanceTo(position(bones[side+'Hand'])));
 for(let frame=0;frame<=frameCount;frame++){
  mixer.setTime(clip.duration*frame/frameCount);rig.updateMatrixWorld(true);
  const hip=position(bones.Hips),chest=rotation(bones.Spine2),head=rotation(bones.Head);
  const chestInverse=chest.clone().invert();
  const arm=sides.flatMap((side,i)=>{
   const shoulder=position(bones[side+'Arm']),elbow=position(bones[side+'ForeArm']),wrist=position(bones[side+'Hand']);
   const vector=p=>p.sub(shoulder).applyQuaternion(chestInverse).divideScalar(armLengths[i]).toArray();
   return [...vector(elbow),...vector(wrist)];
  });
  keys.push([hip.y*.01,...angles(chest),...angles(chestInverse.clone().multiply(head)),...arm,
   ...sides.map(side=>position(bones[side+'Foot']).y*.01)]);
 }
 const mean=keys[0].map((_,i)=>keys.slice(0,-1).reduce((sum,row)=>sum+row[i],0)/frameCount);
 const footBase=mean.slice(19).map((_,i)=>Math.min(...keys.map(row=>row[19+i])));
 const peak=keys.slice(0,-1).reduce((best,row,i)=>row[19]>keys[best][19]?i:best,0);
 const samples=keys.flatMap(row=>row.map((n,i)=>Math.round((n-(i<19?mean[i]:footBase[i-19]))*10000)));
 return {source:filename,sha256:createHash('sha256').update(bytes).digest('hex'),duration:clip.duration,
  frameCount,channels:mean.length,offset:walk?(peak/frameCount+.19)%1:0,at:Buffer.from(Int16Array.from(samples).buffer).toString('base64')};
}

const data={walk:convert('Dwarf Walk.fbx',true),talk:[convert('Talking.fbx',false),convert('Talking (1).fbx',false)]};
fs.writeFileSync(path.resolve(__dirname,'../assets/characters/campus-crowd/crowd-motion.json'),JSON.stringify(data)+'\n');
for(const clip of [data.walk,...data.talk])console.log(clip.source,clip.duration.toFixed(2)+'s',clip.frameCount+' frames');
