import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import * as THREE from 'three';
import {createCanvas,loadImage} from '@napi-rs/canvas';
const require=createRequire(import.meta.url),root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),folder=path.join(root,'assets/characters/yard-children'),library={...THREE};
vm.runInNewContext(fs.readFileSync(require.resolve('three/examples/js/loaders/OBJLoader.js'),'utf8'),{THREE:library,console});
const specs=[
 {id:'child1',height:1.17,archive:'a6badccb-0787-4321-9783-536b741d61da.zip',activity:'swing'},
 {id:'child2',height:1.22,neck:.80,archive:'c4f2c8ba-efed-4218-bfef-2471ba62247e.zip',activity:'ball'},
 {id:'child3',height:1.14,archive:'1bd3e355-7979-4d19-b019-206f460d460e.zip',activity:'sand'},
 {id:'child4',height:1.20,archive:'912eccc6-c9c7-4001-ac09-7563dff7ba5a.zip',activity:'chalk'},
 {id:'winter',height:1.22,archive:'c19f564e-0513-4348-818d-ba04d5d579e0.zip',activity:'snowman'}
];
const smooth=(a,b,x)=>{const t=THREE.MathUtils.clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);},median=a=>{a.sort((x,y)=>x-y);return a.length?a[a.length>>1]:0;};
// The small fingers need intermediate vertices to follow the curved chain.
// Share edge midpoints within each UV island, leaving the rest of the OBJ intact.
function refineSwingHands(positions,normals,uv,indices){
 const midpoints=new Map(),triangles=[];
 function midpoint(a,b){
  const key=Math.min(a,b)+':'+Math.max(a,b);
  if(midpoints.has(key))return midpoints.get(key);
  const vertex=positions.length/3;
  for(let k=0;k<3;k++)positions.push((positions[a*3+k]+positions[b*3+k])/2);
  const normal=new THREE.Vector3().fromArray(normals,a*3).add(new THREE.Vector3().fromArray(normals,b*3)).normalize();
  normals.push(normal.x,normal.y,normal.z);
  for(let k=0;k<2;k++)uv.push((uv[a*2+k]+uv[b*2+k])/2);
  midpoints.set(key,vertex);
  return vertex;
 }
 function split(a,b,c){
  const corners=[a,b,c];
  let longest=.012*.012,edge=-1;
  for(let i=0;i<3;i++){
   const v=corners[i]*3,w=corners[(i+1)%3]*3;
   if(Math.min(Math.abs(positions[v]),Math.abs(positions[w]))<.58)continue;
   const length=(positions[v]-positions[w])**2+(positions[v+1]-positions[w+1])**2+(positions[v+2]-positions[w+2])**2;
   if(length>longest){longest=length;edge=i;}
  }
  if(edge<0){triangles.push(a,b,c);return;}
  const start=corners[edge],end=corners[(edge+1)%3],opposite=corners[(edge+2)%3],m=midpoint(start,end);
  split(start,m,opposite);
  split(m,end,opposite);
 }
 for(let i=0;i<indices.length;i+=3)split(indices[i],indices[i+1],indices[i+2]);
 indices.length=0;
 indices.push(...triangles);
}
async function prepare(spec){
 const dir=path.join(folder,'source',spec.id),bytes=fs.readFileSync(path.join(dir,'base.obj')),object=new library.OBJLoader().parse(bytes.toString()),positions=[],normals=[],uv=[],indices=[],unique=new Map(),bounds=new THREE.Box3();object.updateMatrixWorld(true);
 object.traverse(mesh=>{if(!mesh.isMesh)return;const g=mesh.geometry,nm=new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld),p=new THREE.Vector3(),n=new THREE.Vector3();
  for(let i=0;i<g.attributes.position.count;i++){
   p.fromBufferAttribute(g.attributes.position,i).applyMatrix4(mesh.matrixWorld);n.fromBufferAttribute(g.attributes.normal,i).applyMatrix3(nm).normalize();const u=g.attributes.uv.getX(i),v=1-g.attributes.uv.getY(i),key=[...p.toArray(),...n.toArray(),u,v].map(v=>Math.round(v*1e6)).join(',');
   if(!unique.has(key)){unique.set(key,positions.length/3);positions.push(...p.toArray());normals.push(...n.toArray());uv.push(u,v);bounds.expandByPoint(p);}indices.push(unique.get(key));
  }
 });
 const h=1.7,scale=h/(bounds.max.y-bounds.min.y),center=bounds.getCenter(new THREE.Vector3());
 for(let i=0;i<positions.length;i+=3){positions[i]=(positions[i]-center.x)*scale;positions[i+1]=(positions[i+1]-bounds.min.y)*scale;positions[i+2]=(positions[i+2]-center.z)*scale;}
 if(spec.activity==='swing')refineSwingHands(positions,normals,uv,indices);
 const extent=Math.max(...positions.filter((_,i)=>i%3===0).map(Math.abs));
 function slice(x){const y=[],z=[];for(let i=0;i<positions.length;i+=3)if(Math.abs(Math.abs(positions[i])-x)<h*.025&&positions[i+1]>h*.34){y.push(positions[i+1]);z.push(positions[i+2]);}return [median(y),median(z)];}
 // On the swing boy the thumb already branches near X=.60. Put the twist
 // joint at the wrist crease so the palm and the entire thumb turn together.
 const wristX=spec.activity==='swing'?.568:extent-.04*h;
 const elbowX=.105*h+(wristX-.105*h)*.53,elbow=slice(elbowX),wrist=slice(wristX),nearArm=slice(.18*h),shoulderY=Math.max(.64*h,Math.min(.81*h,nearArm[0]+.015*h)),hipY=shoulderY*.64;
 let neckY=shoulderY+.065*h,neckWidth=Infinity;
 for(let y=shoulderY+.025*h;y<.88*h;y+=.008*h){const xs=[];for(let i=0;i<positions.length;i+=3)if(Math.abs(positions[i+1]-y)<.008*h&&Math.abs(positions[i])<.21*h)xs.push(Math.abs(positions[i]));if(xs.length<7)continue;xs.sort((a,b)=>a-b);const width=xs[Math.floor(xs.length*.92)];if(width<neckWidth){neckWidth=width;neckY=y;}}
 if(spec.neck)neckY=spec.neck*h;
 const joints=[['hips',-1,[0,hipY,0]],['body',0,[0,hipY+.11*h,0]],['head',1,[0,neckY+.015*h,0]],
  ['armL',1,[-.105*h,shoulderY,elbow[1]]],['elbowL',3,[-elbowX,...elbow]],['handL',4,[-wristX,...wrist]],
  ['thighL',0,[-.065*h,hipY-.01*h,0]],['shinL',6,[-.068*h,hipY*.53,0]],['footL',7,[-.068*h,.052*h,.025*h]],
  ['armR',1,[.105*h,shoulderY,elbow[1]]],['elbowR',9,[elbowX,...elbow]],['handR',10,[wristX,...wrist]],
  ['thighR',0,[.065*h,hipY-.01*h,0]],['shinR',12,[.068*h,hipY*.53,0]],['footR',13,[.068*h,.052*h,.025*h]]];
 const segments=[];for(const base of [3,9]){const chain=joints.slice(base,base+3).map(j=>new THREE.Vector3(...j[2]));chain.push(chain[2].clone().addScaledVector(chain[2].clone().sub(chain[1]).normalize(),.085*h));for(let part=0;part<3;part++)segments.push({a:chain[part],b:chain[part+1],bone:base+part,part});}
 const skinIndex=new Uint8Array(positions.length/3*4),skinWeight=new Uint8Array(skinIndex.length),point=new THREE.Vector3();
 for(let i=0;i<positions.length/3;i++){
  const x=positions[i*3],y=positions[i*3+1],z=positions[i*3+2],ax=Math.abs(x),weights=new Map(),add=(bone,w)=>{if(w>0)weights.set(bone,(weights.get(bone)||0)+w);};point.set(x,y,z);let nearest=null,best=Infinity,along=0;
  for(const s of segments){const d=s.b.clone().sub(s.a),t=THREE.MathUtils.clamp(point.clone().sub(s.a).dot(d)/d.lengthSq(),0,1),distance=point.distanceTo(s.a.clone().addScaledVector(d,t));if(distance<best){nearest=s;best=distance;along=t;}}
  const arm=Math.max((1-smooth(.04*h,.09*h,best))*smooth(.085*h,.16*h,ax),smooth(.16*h,.22*h,ax)*(1-smooth(.14*h,.23*h,best))),chest=smooth(hipY,hipY+.13*h,y);
  if(arm>.001){const other=nearest.part===2?nearest.bone-1:nearest.bone+1,blend=nearest.part===2?(1-smooth(0,.3,along))*.5:smooth(.65,1,along)*.5;add(nearest.bone,arm*(1-blend));add(other,arm*blend);add(1,(1-arm)*chest);add(0,(1-arm)*(1-chest));}
  else if(y<hipY+.035*h){const leg=1-smooth(hipY-.055*h,hipY+.035*h,y),knee=1-smooth(hipY*.48,hipY*.62,y),foot=1-smooth(.067*h,.125*h,y),side=smooth(-.032*h,.032*h,x);add(0,1-leg);for(const [base,w]of [[6,1-side],[12,side]]){add(base,leg*w*(1-knee));add(base+1,leg*w*knee*(1-foot));add(base+2,leg*w*knee*foot);}}
  else{const head=smooth(neckY-.01*h,neckY+.05*h,y);add(0,(1-chest)*(1-head));add(1,chest*(1-head));add(2,head);}
  const sorted=[...weights].sort((a,b)=>b[1]-a[1]).slice(0,4),sum=sorted.reduce((v,p)=>v+p[1],0);let total=0;sorted.forEach(([bone,w],j)=>{skinIndex[i*4+j]=bone;skinWeight[i*4+j]=Math.round(w/sum*255);total+=skinWeight[i*4+j];});skinWeight[i*4]+=255-total;
 }
 const output=path.join(folder,spec.id);fs.mkdirSync(output,{recursive:true});const maps={};
 for(const [key,file,size]of [['color','texture_diffuse.png',1536],['normal','texture_normal.png',768],['surface','texture_pbr.png',768]]){const image=await loadImage(path.join(dir,file)),canvas=createCanvas(size,size);canvas.getContext('2d').drawImage(image,0,0,size,size);const encoded=await canvas.encode('webp',key==='color'?95:91);fs.writeFileSync(path.join(output,key+'.webp'),encoded);maps[key]='data:image/webp;base64,'+encoded.toString('base64');}
 const arrays=[Int16Array.from(positions,v=>Math.round(v*12000)),Int8Array.from(normals,v=>Math.round(v*127)),Uint16Array.from(uv,v=>Math.round(THREE.MathUtils.clamp(v,0,1)*65535)),skinIndex,skinWeight,Uint16Array.from(indices)],chunks=[];
 for(const a of arrays){const bytes=Buffer.from(a.buffer);chunks.push(bytes);if(bytes.length%4)chunks.push(Buffer.alloc(4-bytes.length%4));}
 const asset={...spec,referenceHeight:h,vertices:positions.length/3,indexCount:indices.length,joints,mesh:Buffer.concat(chunks).toString('base64'),maps,armBindCorrection:true,restHandsInLap:false};
 fs.writeFileSync(path.join(output,'asset.json'),JSON.stringify(asset));const report={...spec,sha256:createHash('sha256').update(bytes).digest('hex'),vertices:asset.vertices,triangles:indices.length/3,hipY:hipY/h,shoulderY:shoulderY/h,neckY:neckY/h,armElbow:elbow.map(n=>n/h),armWrist:wrist.map(n=>n/h)};fs.writeFileSync(path.join(output,'preparation.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));return asset;
}
const assets=[];for(const spec of specs)assets.push(await prepare(spec));fs.writeFileSync(path.join(folder,'children-assets.json'),JSON.stringify(assets));
