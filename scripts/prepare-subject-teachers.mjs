// Pass the directory containing the unpacked lyubov/ and polina/ OBJ bundles.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {createCanvas,loadImage} from '@napi-rs/canvas';
import {MeshoptSimplifier} from 'meshoptimizer';
import * as THREE from 'three';
import {readCharacterObj} from './lib/read-character-obj.mjs';

const folder=fileURLToPath(new URL('../assets/characters/subject-teachers/',import.meta.url));
const teachers=[
 {id:'lyubov',height:1.70,hip:.862,spine:1.024,neck:1.356,shoulder:[.167,1.266,-.016],
  elbow:[.388,1.235,-.009],wrist:[.599,1.236,.007],ankle:[.089,.092,-.038],knee:.437,
  eyes:[[-.043,1.517],[.051,1.517]],eyeWidth:.0195,eyeHeight:.0063,hem:.407},
 {id:'polina',height:1.66,hip:.858,spine:1.019,neck:1.351,shoulder:[.153,1.237,-.006],
  elbow:[.37,1.215,-.004],wrist:[.552,1.216,.009],ankle:[.077,.085,-.022],knee:.462,
  eyes:[[-.039,1.482],[.047,1.482]],eyeWidth:.0175,eyeHeight:.0068,hem:.478}
];
if(!process.argv[2])throw Error('Supply the parent directory of the two unpacked character bundles.');
await MeshoptSimplifier.ready;
for(const teacher of teachers)await prepare(teacher);

async function prepare(profile){
 const dir=path.resolve(process.argv[2],profile.id);
 const source=fs.readFileSync(path.join(dir,'base.obj'));
 const obj=readCharacterObj(source.toString('utf8'),{wideIndices:true});
 const geometry=reduce(obj,profile);
 if(profile.id==='lyubov')fitSpectacles(geometry);
 const maps={};
 let color;
 for(const [key,size] of [['color',1536],['normal',768],['surface',768]]){
  const canvas=createCanvas(size,size),ctx=canvas.getContext('2d');
  async function readMap(name){
   const image=await loadImage(path.join(dir,'texture_'+name+'.png'));
   ctx.drawImage(image,0,0,size,size);
   return ctx.getImageData(0,0,size,size);
  }
  if(key==='surface'){
   const rough=await readMap('roughness'),metal=await readMap('metallic');
   for(let i=0;i<rough.data.length;i+=4){
    rough.data[i]=255;rough.data[i+2]=metal.data[i];
   }
   ctx.putImageData(rough,0,0);
  }else if(key==='color')color=await readMap('diffuse');
  else await readMap('normal');
  const bytes=await canvas.encode('webp',key==='color'?93:82);
  maps[key]='data:image/webp;base64,'+bytes.toString('base64');
 }
 const eyes=fitEyes(profile,geometry,color);
 const skin=rig(geometry,profile);
 const asset={vertices:geometry.positions.length/3,indexCount:geometry.indices.length,
  joints:skin.joints,mesh:pack(geometry,skin),maps,eyes,height:profile.height,
  armBindCorrection:true,restHandsInLap:true};
 fs.writeFileSync(path.join(folder,profile.id+'.json'),JSON.stringify(asset));
 console.log(profile.id,{source:createHash('sha256').update(source).digest('hex'),
  sourceTriangles:obj.sourceFaces,vertices:asset.vertices,triangles:asset.indexCount/3,
  joints:asset.joints.length,eyePositions:eyes.centers});
}

function reduce(obj,profile){
 const {positions,uv,normals,indices}=obj;
 let min=Infinity,max=-Infinity;
 for(let i=1;i<positions.length;i+=3){min=Math.min(min,positions[i]);max=Math.max(max,positions[i]);}
 const scale=profile.height/(max-min);
 const attributes=new Float32Array(positions.length/3*5);
 for(let i=0;i<positions.length/3;i++){
  positions[i*3]*=scale;
  positions[i*3+1]=(positions[i*3+1]-min)*scale;
  positions[i*3+2]*=scale;
  for(let k=0;k<3;k++)attributes[i*5+k]=normals[i*3+k];
  attributes[i*5+3]=uv[i*2];
  attributes[i*5+4]=uv[i*2+1];
 }
 // Use surface normals and UVs to retain facial detail and texture boundaries.
 const weights=[.025,.025,.025,.5,.5];
 const [lod]=MeshoptSimplifier.simplifyWithAttributes(indices,positions,3,attributes,5,weights,null,24000*3,.025,['Permissive','RegularizeLight']);
 const [remap,count]=MeshoptSimplifier.compactMesh(lod);
 if(count>=65536)throw Error('Reduced character exceeds the in-game index range');
 const extract=(input,n)=>{
  const out=new Float32Array(count*n);
  for(let i=0;i<remap.length;i++)if(remap[i]<count){
   for(let k=0;k<n;k++)out[remap[i]*n+k]=input[i*n+k];
  }
  return out;
 };
 return {positions:extract(positions,3),normals:extract(normals,3),uv:extract(uv,2),indices:Uint16Array.from(lod)};
}

// The top of the scanned lenses has a 2.5 cm ledge directly over the eyes.
// Fit the lens to the curve of the cheeks before raycasting the eyelids.
function fitSpectacles({positions,normals}){
 for(let i=0;i<positions.length;i+=3){
  const x=positions[i]-.004,ax=Math.abs(x),y=positions[i+1],z=positions[i+2];
  if(ax<.015||ax>.095||y<1.508||y>1.552||z<.08)continue;
  const smooth=THREE.MathUtils.smoothstep;
  const mask=smooth(ax,.015,.029)*(1-smooth(ax,.075,.095))*smooth(y,1.508,1.517)*(1-smooth(y,1.536,1.552));
  const limit=.136-4.6*ax*ax+Math.max(0,y-1.517)*.34;
  if(z<=limit)continue;
  positions[i+2]=THREE.MathUtils.lerp(z,limit,mask);
  const n=new THREE.Vector3().fromArray(normals,i);
  n.lerp(new THREE.Vector3(9.2*x,-.34,1).normalize(),mask).normalize().toArray(normals,i);
 }
}

function pack({positions,normals,uv,indices},{bones,weights}){
 const arrays=[Int16Array.from(positions,x=>Math.round(x*12000)),
  Int8Array.from(normals,x=>Math.round(THREE.MathUtils.clamp(x,-1,1)*127)),
  Uint16Array.from(uv,x=>Math.round(THREE.MathUtils.clamp(x,0,1)*65535)),bones,weights,indices];
 const chunks=[];
 for(const array of arrays){
  chunks.push(Buffer.from(array.buffer,array.byteOffset,array.byteLength));
  const pad=(4-array.byteLength%4)%4;
  if(pad)chunks.push(Buffer.alloc(pad));
 }
 return Buffer.concat(chunks).toString('base64');
}

function fitEyes(p,{positions,normals,uv,indices},color){
 // Fit the animated eyelids to the actual skin surface. Keep the edges inside
 // the spectacle rims on Lyubov and below the eyebrows on both models.
 const glasses=p.id==='lyubov';
 const profile={columns:28,rows:16,halfWidth:glasses?.031:.029,halfHeight:glasses?.015:.019,
  eyeWidth:p.eyeWidth,upper:p.eyeHeight,lower:p.eyeHeight*.73,irisRadius:p.eyeHeight*1.12,
  pupilRadius:.003,centers:[],depths:[],normals:[],skinTop:[],skinBottom:[],skinSurface:[]};
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.BufferAttribute(positions,3));
 geo.setAttribute('normal',new THREE.BufferAttribute(normals,3));
 geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));
 const nearEyes=[];
 for(let i=0;i<indices.length;i+=3){
  const v=indices[i]*3;
  if(Math.abs(positions[v+1]-p.eyes[0][1])<.09&&positions[v+2]>.005)nearEyes.push(indices[i],indices[i+1],indices[i+2]);
 }
 geo.setIndex(nearEyes);
 const mesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));
 const ray=new THREE.Raycaster();
 function cast(x,y){
  ray.set(new THREE.Vector3(x,y,.4),new THREE.Vector3(0,0,-1));
  const hit=ray.intersectObject(mesh)[0];
  if(!hit)throw Error('Missing face near '+[x,y]);
  const offset=(Math.round(hit.uv.y*(color.height-1))*color.width+Math.round(hit.uv.x*(color.width-1)))*4;
  const rgb=[0,1,2].map(i=>color.data[offset+i]/255);
  return {rgb,hit};
 }
 const round=x=>Math.round(x*100000)/100000;
 for(const [cx,cy] of p.eyes){
  const center=cast(cx,cy).hit.point.z+.001;
  profile.centers.push([cx,cy,round(center)]);
  const top=[],bottom=[],surface=[],depths=[],faceNormals=[];
  function skin(y){
   const samples=[-.012,-.006,0,.006,.012].map(dx=>cast(cx+dx,cy+y).rgb);
   return [0,1,2].map(k=>round(samples.map(s=>s[k]).sort((a,b)=>a-b)[2]));
  }
  const high=skin(.013),low=skin(-.012);
  for(let i=0;i<=profile.columns;i++){top.push(high);bottom.push(low);}
  profile.skinTop.push(top);profile.skinBottom.push(bottom);
  for(let j=0;j<=profile.rows;j++)for(let i=0;i<=profile.columns;i++){
   const dx=profile.halfWidth*(2*i/profile.columns-1),dy=profile.halfHeight*(2*j/profile.rows-1);
   const {hit,rgb}=cast(cx+dx,cy+dy);
   const clean=1-THREE.MathUtils.smoothstep(Math.hypot(dx/.025,dy/.011),.89,1.18);
   const blend=THREE.MathUtils.smoothstep(dy,-.013,.013);
   surface.push(...rgb.map((v,k)=>round(THREE.MathUtils.lerp(v,THREE.MathUtils.lerp(low[k],high[k],blend),clean))));
   depths.push(round(hit.point.z+.00125));
   const ids=[hit.face.a,hit.face.b,hit.face.c],corners=ids.map(id=>new THREE.Vector3().fromArray(positions,id*3));
   const bary=THREE.Triangle.getBarycoord(hit.point,...corners,new THREE.Vector3()),normal=new THREE.Vector3();
   ids.forEach((id,k)=>normal.addScaledVector(new THREE.Vector3().fromArray(normals,id*3),bary.getComponent(k)));
   faceNormals.push(...normal.normalize().toArray().map(round));
  }
  profile.depths.push(depths);profile.normals.push(faceNormals);profile.skinSurface.push(surface);
 }
 return profile;
}

function rig({positions},p){
 const joints=[['hips',-1,[0,p.hip,-.016]],['body',0,[0,p.spine,-.016]],['head',1,[0,p.neck,.004]]];
 for(const sign of [-1,1]){
  const side=sign<0?'L':'R',index=joints.length;
  const mirror=([x,y,z])=>[sign*x,y,z];
  joints.push(['arm'+side,1,mirror(p.shoulder)],['elbow'+side,index,mirror(p.elbow)],
   ['hand'+side,index+1,mirror(p.wrist)],['thigh'+side,0,mirror([.086,p.hip,-.016])],
   ['shin'+side,index+3,mirror([.091,p.knee,.002])],['foot'+side,index+4,mirror(p.ankle)]);
 }
 // Fabric follows both thighs across the centre seam and flattens on the seat.
 for(const sign of [-1,1])joints.push(['skirt'+(sign<0?'L':'R'),0,[sign*.086,p.hip,-.016]]);
 const count=positions.length/3,bones=new Uint8Array(count*4),weights=new Uint8Array(count*4);
 const smooth=THREE.MathUtils.smoothstep;
 for(let i=0;i<count;i++){
  const x=positions[i*3],y=positions[i*3+1],z=positions[i*3+2],ax=Math.abs(x);
  const side=x>0?9:3,influence=[];
  function add(id,value){if(value>0)influence.push([id,value]);}
  const shoulder=p.shoulder[0],sleeve=smooth(ax,shoulder-.055,shoulder+.061);
  // Blend only the shoulder seam. Further out the whole sleeve follows
  // the arm, including the folds at the back of the elbow.
  const upperBody=smooth(y,1.081,1.154)*(1-smooth(y,1.325,1.40));
  const arm=sleeve*upperBody*(p.id==='polina'?smooth(z,-.124,-.074):1);
  if(arm>0){
   const elbow=smooth(ax,p.elbow[0]-.053,p.elbow[0]+.053),hand=smooth(ax,p.wrist[0]-.032,p.wrist[0]+.03);
   add(1,1-arm);add(side,arm*(1-elbow));add(side+1,arm*elbow*(1-hand));add(side+2,arm*hand);
  }else if(y>p.hip){
   const torso=smooth(y,p.hip,p.spine+.034);
   const hair=z<-.065&&p.id==='polina';
   const head=hair?smooth(y,1.19,1.43):smooth(y,p.neck-.04,p.neck+.017);
   add(0,1-torso);add(1,torso*(1-head));add(2,head);
  }else{
   const leg=1-smooth(y,p.hip-.175,p.hip+.001);
   const hem=smooth(y,p.hem-.012,p.hem+.006);
   const lateral=smooth(x,-.143,.143),foot=1-smooth(y,p.ankle[1]+.012,p.ankle[1]+.079);
   add(0,1-leg);add(15,leg*hem*(1-lateral));add(16,leg*hem*lateral);
   add(side+4,leg*(1-hem)*(1-foot));add(side+5,leg*(1-hem)*foot);
  }
  influence.sort((a,b)=>b[1]-a[1]);
  let total=0;
  for(const [k,[bone,value]] of influence.slice(0,4).entries()){
   bones[i*4+k]=bone;weights[i*4+k]=Math.round(255*value);total+=weights[i*4+k];
  }
  if(!influence.length||Math.abs(total-255)>2)throw Error('Invalid skin weights at '+i);
  weights[i*4]+=255-total;
 }
 return {joints,bones,weights};
}
