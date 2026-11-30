import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import * as THREE from 'three';
import {createCanvas,loadImage} from '@napi-rs/canvas';
const require=createRequire(import.meta.url),root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),folder=path.join(root,'assets/characters/pedestrians');
const loader={...THREE,TextureLoader:class extends THREE.TextureLoader{load(){return new THREE.Texture();}}};
vm.runInNewContext(fs.readFileSync(require.resolve('three/examples/js/loaders/FBXLoader.js'),'utf8'),{THREE:loader,fflate:require('three/examples/js/libs/fflate.min.js'),TextDecoder,console,window:{URL},Blob});
const specs=[
 {id:'man',height:1.82,archive:'5d6252e5-5a70-44d8-966c-2d841aeea0b9.zip',motion:'natural',speed:1.22,stride:1.35},
 {id:'woman1',height:1.68,archive:'fcd3c08e-ae50-4bad-9016-2fee47adf759 (1).zip',motion:'female',speed:1.08,stride:1.22},
 {id:'woman2',height:1.72,archive:'f0c00959-4b1c-40fc-a01f-4d0f68377406.zip',motion:'walk',speed:1.18,stride:1.18},
 {id:'grandpa',height:1.74,archive:'358b7267-bc41-409e-ad9d-64b1de68421b.zip',motion:'grandpa',speed:.78,stride:2.34},
];
const hash=bytes=>createHash('sha256').update(bytes).digest('hex'),smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
function loadGeometry(dir){
 const glb=path.join(dir,'base_basic_pbr.glb');
 if(fs.existsSync(glb)){
  const bytes=fs.readFileSync(glb),length=bytes.readUInt32LE(12),g=JSON.parse(bytes.subarray(20,20+length)),bin=bytes.subarray(28+length),data=new DataView(bin.buffer,bin.byteOffset,bin.byteLength);
  function access(id){const a=g.accessors[id],view=g.bufferViews[a.bufferView],width={SCALAR:1,VEC2:2,VEC3:3}[a.type],types={5126:['getFloat32',4],5125:['getUint32',4],5123:['getUint16',2]},[method,size]=types[a.componentType],start=(view.byteOffset||0)+(a.byteOffset||0),stride=view.byteStride||width*size;return Float32Array.from({length:a.count*width},(_,i)=>data[method](start+Math.floor(i/width)*stride+(i%width)*size,true));}
  const node=g.nodes.find(n=>n.mesh!==undefined),p=g.meshes[node.mesh].primitives[0];
  const matrix=node.matrix?new THREE.Matrix4().fromArray(node.matrix):new THREE.Matrix4().compose(new THREE.Vector3().fromArray(node.translation||[0,0,0]),new THREE.Quaternion().fromArray(node.rotation||[0,0,0,1]),new THREE.Vector3().fromArray(node.scale||[1,1,1]));
  const material=g.materials[p.material],pbr=material.pbrMetallicRoughness;
  const image=id=>{const view=g.bufferViews[g.images[g.textures[id].source].bufferView];return bin.subarray(view.byteOffset||0,(view.byteOffset||0)+view.byteLength);};
  return {bytes,file:'base_basic_pbr.glb',position:access(p.attributes.POSITION),normal:access(p.attributes.NORMAL),uv:access(p.attributes.TEXCOORD_0),index:Uint16Array.from(access(p.indices)),matrix,textures:{color:image(pbr.baseColorTexture.index),normal:image(material.normalTexture.index),surface:image(pbr.metallicRoughnessTexture.index)}};
 }
 const file='base.fbx',bytes=fs.readFileSync(path.join(dir,file)),rig=new loader.FBXLoader().parse(Uint8Array.from(bytes).buffer,'');rig.updateMatrixWorld(true);const meshes=[];rig.traverse(o=>{if(o.isMesh)meshes.push(o);});if(meshes.length!==1)throw Error('Expected one supplied mesh: '+dir);
 const {geometry,matrixWorld}=meshes[0],uv=Float32Array.from(geometry.attributes.uv.array);for(let i=1;i<uv.length;i+=2)uv[i]=1-uv[i];
 return {file,bytes,position:Float32Array.from(geometry.attributes.position.array),normal:Float32Array.from(geometry.attributes.normal.array),uv,index:geometry.index?Uint16Array.from(geometry.index.array):Uint16Array.from({length:geometry.attributes.position.count},(_,i)=>i),matrix:matrixWorld.clone(),textures:{color:fs.readFileSync(path.join(dir,'texture_diffuse.png')),normal:fs.readFileSync(path.join(dir,'texture_normal.png'))}};
}
async function prepare(spec){
 const dir=path.join(folder,'source',spec.id),source=loadGeometry(dir),{position,normal,uv,index}=source,point=new THREE.Vector3(),bounds=new THREE.Box3(),normalMatrix=new THREE.Matrix3().getNormalMatrix(source.matrix);
 for(let i=0;i<position.length;i+=3){point.fromArray(position,i).applyMatrix4(source.matrix);point.toArray(position,i);bounds.expandByPoint(point);point.fromArray(normal,i).applyMatrix3(normalMatrix).normalize().toArray(normal,i);}
 const scale=spec.height/(bounds.max.y-bounds.min.y),middle=bounds.getCenter(new THREE.Vector3());
 for(let i=0;i<position.length;i+=3){position[i]=(position[i]-middle.x)*scale;position[i+1]=(position[i+1]-bounds.min.y)*scale;position[i+2]=(position[i+2]-middle.z)*scale;}
 const h=spec.height,extent=Math.max(...Array.from(position).filter((_,i)=>i%3===0).map(Math.abs));
 function median(values){values.sort((a,b)=>a-b);return values.length?values[Math.floor(values.length/2)]:0;}
 function armSlice(x){const ys=[],zs=[];for(let i=0;i<position.length;i+=3)if(Math.abs(Math.abs(position[i])-x)<.035*h&&position[i+1]>.54*h){ys.push(position[i+1]);zs.push(position[i+2]);}return [median(ys)||h*.79,median(zs)];}
 const wristX=extent-.055*h,elbowX=.10*h+(wristX-.10*h)*.53,elbow=armSlice(elbowX),wrist=armSlice(wristX);
 const joints=[['hips',-1,[0,.515*h,0]],['body',0,[0,.60*h,0]],['head',1,[0,.865*h,0]],
  ['armL',1,[-.105*h,.80*h,elbow[1]]],['elbowL',3,[-elbowX,...elbow]],['handL',4,[-wristX,...wrist]],
  ['thighL',0,[-.058*h,.51*h,0]],['shinL',6,[-.060*h,.275*h,0]],['footL',7,[-.060*h,.055*h,.018*h]],
  ['armR',1,[.105*h,.80*h,elbow[1]]],['elbowR',9,[elbowX,...elbow]],['handR',10,[wristX,...wrist]],
  ['thighR',0,[.058*h,.51*h,0]],['shinR',12,[.060*h,.275*h,0]],['footR',13,[.060*h,.055*h,.018*h]]];
 const segments=[];for(const base of [3,9]){const chain=joints.slice(base,base+3).map(j=>new THREE.Vector3(...j[2]));chain.push(chain[2].clone().addScaledVector(chain[2].clone().sub(chain[1]).normalize(),.075*h));for(let part=0;part<3;part++)segments.push({a:chain[part],b:chain[part+1],bone:base+part,part});}
 const skinIndex=new Uint8Array(position.length/3*4),skinWeight=new Uint8Array(skinIndex.length),v=new THREE.Vector3();
 for(let i=0;i<position.length/3;i++){
  const x=position[i*3],y=position[i*3+1],z=position[i*3+2],ax=Math.abs(x),weights=new Map(),add=(id,w)=>{if(w>0)weights.set(id,(weights.get(id)||0)+w);};v.set(x,y,z);
  let nearest=null,best=Infinity,along=0;
  for(const segment of segments){const delta=segment.b.clone().sub(segment.a),t=THREE.MathUtils.clamp(v.clone().sub(segment.a).dot(delta)/delta.lengthSq(),0,1),distance=v.distanceTo(segment.a.clone().addScaledVector(delta,t));if(distance<best){best=distance;nearest=segment;along=t;}}
  // A-pose fingers can fall below the hips. Keep the entire hand on its arm
  // instead of applying a torso-height cutoff that stretches it toward a leg.
  const arm=Math.max((1-smooth(.035*h,.085*h,best))*smooth(.08*h,.15*h,ax),smooth(.15*h,.21*h,ax)*(1-smooth(.14*h,.22*h,best))),chest=smooth(.51*h,.64*h,y);
  if(arm>.001){const other=nearest.part===2?nearest.bone-1:nearest.bone+1,blend=nearest.part===2?(1-smooth(0,.3,along))*.5:smooth(.65,1,along)*.5;add(nearest.bone,arm*(1-blend));add(other,arm*blend);add(1,(1-arm)*chest);add(0,(1-arm)*(1-chest));}
  else if(y<.55*h){const leg=1-smooth(.47*h,.55*h,y),knee=1-smooth(.25*h,.31*h,y),foot=1-smooth(.065*h,.12*h,y),side=smooth(-.028*h,.028*h,x);add(0,1-leg);for(const [base,factor]of [[6,1-side],[12,side]]){add(base,leg*factor*(1-knee));add(base+1,leg*factor*knee*(1-foot));add(base+2,leg*factor*knee*foot);}}
  else{const head=smooth(.825*h,.90*h,y);add(0,(1-chest)*(1-head));add(1,chest*(1-head));add(2,head);}
  const entries=[...weights].sort((a,b)=>b[1]-a[1]).slice(0,4),sum=entries.reduce((n,e)=>n+e[1],0);let total=0;entries.forEach(([bone,w],j)=>{skinIndex[i*4+j]=bone;skinWeight[i*4+j]=Math.round(w/sum*255);total+=skinWeight[i*4+j];});skinWeight[i*4]+=255-total;
 }
 const maps={},output=path.join(folder,spec.id);fs.mkdirSync(output,{recursive:true});
 for(const name of ['color','normal','surface']){
  let image;
  if(source.textures[name])image=await loadImage(source.textures[name]);
  else{
   const rough=await loadImage(path.join(dir,'texture_roughness.png')),metal=await loadImage(path.join(dir,'texture_metallic.png')),size=768,a=createCanvas(size,size),b=createCanvas(size,size);a.getContext('2d').drawImage(rough,0,0,size,size);b.getContext('2d').drawImage(metal,0,0,size,size);const ac=a.getContext('2d'),pixels=ac.getImageData(0,0,size,size),mp=b.getContext('2d').getImageData(0,0,size,size);for(let i=0;i<pixels.data.length;i+=4){pixels.data[i+1]=pixels.data[i];pixels.data[i]=255;pixels.data[i+2]=mp.data[i];}ac.putImageData(pixels,0,0);image=a;
  }
  const size=name==='color'?1536:768,canvas=createCanvas(size,size);canvas.getContext('2d').drawImage(image,0,0,size,size);const bytes=await canvas.encode('webp',name==='color'?94:91);fs.writeFileSync(path.join(output,name+'.webp'),bytes);maps[name]='data:image/webp;base64,'+bytes.toString('base64');
 }
 const arrays=[Int16Array.from(position,n=>Math.round(n*12000)),Int8Array.from(normal,n=>Math.round(Math.max(-1,Math.min(1,n))*127)),Uint16Array.from(uv,n=>Math.round(Math.max(0,Math.min(1,n))*65535)),skinIndex,skinWeight,index],chunks=[];let offset=0;
 for(const array of arrays){const bytes=Buffer.from(array.buffer,array.byteOffset,array.byteLength);chunks.push(bytes);offset+=bytes.length;const pad=(4-offset%4)%4;if(pad){chunks.push(Buffer.alloc(pad));offset+=pad;}}
 const asset={id:spec.id,vertices:position.length/3,indexCount:index.length,joints,mesh:Buffer.concat(chunks).toString('base64'),maps,armBindCorrection:true,restHandsInLap:true};
 const report={...spec,source:'source/'+spec.id+'/'+source.file,sha256:hash(source.bytes),triangles:index.length/3,vertices:asset.vertices,joints:joints.length,elbow:elbow.map(n=>+n.toFixed(4)),wrist:wrist.map(n=>+n.toFixed(4)),packedBytes:offset};
 fs.writeFileSync(path.join(output,'asset.json'),JSON.stringify(asset));fs.writeFileSync(path.join(output,'preparation.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));return asset;
}
const assets=[];for(const spec of specs)assets.push(await prepare(spec));fs.writeFileSync(path.join(folder,'pedestrian-assets.json'),JSON.stringify(assets));
// Retarget supplied Mixamo clips to the same measured 15-bone format as the
// existing planted-foot locomotion solver. Root motion is supplied by routes.
function motion(filename){
 const bytes=fs.readFileSync(path.join(folder,'source',filename)),rig=new loader.FBXLoader().parse(Uint8Array.from(bytes).buffer,''),bones={};rig.traverse(o=>{if(o.isBone)bones[o.name.replace(/^mixamorig:?/,'')]=o;});
 const clip=rig.animations.find(c=>c.duration>0),mixer=new THREE.AnimationMixer(rig),action=mixer.clipAction(clip);action.setLoop(THREE.LoopOnce,1).play();action.clampWhenFinished=true;rig.updateMatrixWorld(true);
 const position=o=>o.getWorldPosition(new THREE.Vector3()).multiplyScalar(.01),rotation=o=>o.getWorldQuaternion(new THREE.Quaternion()),sides=['Right','Left'],relative=(a,b)=>b.clone().invert().multiply(a);
 const bind=Object.fromEntries(Object.entries(bones).map(([name,bone])=>[name,{p:position(bone),q:rotation(bone)}])),spineBind=relative(bind.Spine2.q,bind.Hips.q),headBind=relative(bind.Head.q,bind.Spine2.q),frames=80,poses=[];
 for(let i=0;i<=frames;i++){mixer.setTime(i/frames*clip.duration);rig.updateMatrixWorld(true);poses.push({hip:position(bones.Hips),hq:rotation(bones.Hips),sq:rotation(bones.Spine2),head:rotation(bones.Head),feet:sides.map(side=>({p:position(bones[side+'Foot']),q:rotation(bones[side+'Foot'])})),arms:sides.map(side=>position(bones[side+'Hand']).sub(position(bones[side+'Arm'])))});}
 const first=poses[0].hip,last=poses[frames].hip,stride=Math.abs(last.z-first.z),footMin=sides.map((_,i)=>Math.min(...poses.map(p=>p.feet[i].p.y))),mean=[0,0],samples=[];
 if(stride<.1)throw Error('Expected forward root motion in '+filename);
 for(let i=0;i<=frames;i++){
  const p=poses[i],f=i/frames,drift=new THREE.Vector3(THREE.MathUtils.lerp(first.x,last.x,f),0,THREE.MathUtils.lerp(first.z,last.z,f));
  const hip=p.hip.clone().sub(drift),row=[...hip.toArray(),...p.hq.clone().multiply(bind.Hips.q.clone().invert()).toArray(),...relative(p.sq,p.hq).multiply(spineBind.clone().invert()).toArray(),...relative(p.head,p.sq).multiply(headBind.clone().invert()).toArray()];
  p.feet.forEach((foot,j)=>{const point=foot.p.clone().sub(drift);row.push(...point.toArray(),...foot.q.clone().multiply(bind[sides[j]+'Foot'].q.clone().invert()).toArray());mean[j]+=point.z/(frames+1);});p.arms.forEach(arm=>row.push(...arm.toArray()));samples.push(...row);
 }
 const reference=sides.map((side,i)=>({footMin:footMin[i],footZ:mean[i],footX:bind[side+'Foot'].p.x-first.x,thighY:bind[side+'UpLeg'].p.y-bind.Hips.p.y,legLength:bind[side+'UpLeg'].p.distanceTo(bind[side+'Leg'].p)+bind[side+'Leg'].p.distanceTo(bind[side+'Foot'].p),armLength:bind[side+'Arm'].p.distanceTo(bind[side+'ForeArm'].p)+bind[side+'ForeArm'].p.distanceTo(bind[side+'Hand'].p)}));
 return {source:filename,sourceClip:filename,sha256:hash(bytes),duration:clip.duration,stride,frames,channels:35,reference,samples:Buffer.from(Float32Array.from(samples).buffer).toString('base64')};
}
const motions={female:motion('Female Walk.fbx'),walk:motion('Walk.fbx'),grandpa:motion('Drunk Walk.fbx')};fs.writeFileSync(path.join(folder,'pedestrian-motion.json'),JSON.stringify(motions));for(const [id,clip]of Object.entries(motions))console.log(id,clip.duration,clip.stride);
