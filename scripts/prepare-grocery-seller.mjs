import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {createCanvas,loadImage} from '@napi-rs/canvas';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const folder=path.join(root,'assets/characters/grocery-seller');
const source=fs.readFileSync(path.join(folder,'source/original.glb'));
const jsonLength=source.readUInt32LE(12),gltf=JSON.parse(source.subarray(20,20+jsonLength)),bin=source.subarray(28+jsonLength);
function accessor(id){
 const a=gltf.accessors[id],view=gltf.bufferViews[a.bufferView];
 const Type={5126:Float32Array,5123:Uint16Array,5125:Uint32Array}[a.componentType],width={SCALAR:1,VEC2:2,VEC3:3}[a.type];
 if(!Type||!width||view.byteStride)throw Error('Unsupported grocery seller accessor');
 return new Type(bin.buffer,bin.byteOffset+(view.byteOffset||0)+(a.byteOffset||0),a.count*width);
}
const primitive=gltf.meshes[0].primitives[0],positions=Float32Array.from(accessor(primitive.attributes.POSITION));
const normals=accessor(primitive.attributes.NORMAL),uv=accessor(primitive.attributes.TEXCOORD_0),index=accessor(primitive.indices);
const sourceHeight=gltf.accessors[primitive.attributes.POSITION].max[1],height=1.80,scale=height/sourceHeight;
for(let i=0;i<positions.length;i++)positions[i]*=scale;
const joints=[['hips',-1,[0,.94,-.025]],['body',0,[0,1.12,-.025]],['head',1,[0,1.62,-.012]],
 ['armL',1,[-.205,1.49,-.055]],['elbowL',3,[-.49,1.49,-.055]],['handL',4,[-.775,1.49,-.055]],
 ['thighL',0,[-.105,.94,-.035]],['shinL',6,[-.12,.49,-.055]],['footL',7,[-.12,.085,.015]],
 ['armR',1,[.205,1.49,-.055]],['elbowR',9,[.49,1.49,-.055]],['handR',10,[.775,1.49,-.055]],
 ['thighR',0,[.105,.94,-.035]],['shinR',12,[.12,.49,-.055]],['footR',13,[.12,.085,.015]]].map(([name,parent,p])=>[name,parent,p.map(v=>v*scale)]);
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const count=positions.length/3,skinIndex=new Uint8Array(count*4),skinWeight=new Uint8Array(count*4);
for(let i=0;i<count;i++){
 const x=positions[i*3]/scale,y=positions[i*3+1]/scale,ax=Math.abs(x),weights=new Map();
 const add=(id,w)=>{if(w>0)weights.set(id,(weights.get(id)||0)+w);};
 const arm=smooth(.16,.26,ax)*smooth(1.30,1.41,y)*(1-smooth(1.57,1.63,y));
 if(arm>0){
  const base=x>0?9:3,elbow=smooth(.40,.57,ax),hand=smooth(.70,.81,ax);
  add(1,1-arm);add(base,arm*(1-elbow));add(base+1,arm*elbow*(1-hand));add(base+2,arm*elbow*hand);
 }else if(y<1.02){
  const leg=1-smooth(.86,1.02,y),knee=1-smooth(.40,.58,y),foot=1-smooth(.10,.20,y),side=smooth(-.045,.045,x);
  add(0,1-leg);
  for(const [base,weight]of [[6,1-side],[12,side]]){add(base,leg*weight*(1-knee));add(base+1,leg*weight*knee*(1-foot));add(base+2,leg*weight*knee*foot);}
 }else{
  const head=smooth(1.54,1.65,y),body=smooth(.97,1.16,y);
  add(0,(1-body)*(1-head));add(1,body*(1-head));add(2,head);
 }
 const sorted=[...weights].sort((a,b)=>b[1]-a[1]).slice(0,4),sum=sorted.reduce((n,v)=>n+v[1],0);
 let total=0;sorted.forEach(([id,w],j)=>{skinIndex[i*4+j]=id;skinWeight[i*4+j]=Math.round(w/sum*255);total+=skinWeight[i*4+j];});skinWeight[i*4]+=255-total;
}
const material=gltf.materials[primitive.material],pbr=material.pbrMetallicRoughness,maps={};
for(const [name,id]of Object.entries({color:pbr.baseColorTexture.index,normal:material.normalTexture.index,surface:pbr.metallicRoughnessTexture.index})){
 const imageSource=gltf.images[gltf.textures[id].source],view=gltf.bufferViews[imageSource.bufferView];
 const image=await loadImage(bin.subarray(view.byteOffset||0,(view.byteOffset||0)+view.byteLength));
 const size=name==='color'?1536:1024,canvas=createCanvas(size,size);canvas.getContext('2d').drawImage(image,0,0,size,size);
 const bytes=await canvas.encode('webp',94);fs.writeFileSync(path.join(folder,name+'.webp'),bytes);maps[name]='data:image/webp;base64,'+bytes.toString('base64');
}
const chunks=[];let length=0;
for(const array of [Int16Array.from(positions,v=>Math.round(v*12000)),Int8Array.from(normals,v=>Math.round(Math.max(-1,Math.min(1,v))*127)),Uint16Array.from(uv,v=>Math.round(Math.max(0,Math.min(1,v))*65535)),skinIndex,skinWeight,Uint16Array.from(index)]){
 const bytes=Buffer.from(array.buffer,array.byteOffset,array.byteLength);chunks.push(bytes);length+=bytes.length;
 const pad=(4-length%4)%4;if(pad){chunks.push(Buffer.alloc(pad));length+=pad;}
}
fs.writeFileSync(path.join(folder,'seller-asset.json'),JSON.stringify({vertices:count,indexCount:index.length,joints,mesh:Buffer.concat(chunks).toString('base64'),maps}));
const report={source:'source/original.glb',sourceArchive:'1035bb82-ee86-48a1-8141-3794a5e13a80.zip',sourceSha256:createHash('sha256').update(source).digest('hex'),height,sourceHeight,vertices:count,triangles:index.length/3,joints:joints.length,textureSizes:{color:1536,normal:1024,surface:1024},packedGeometryBytes:length};
fs.writeFileSync(path.join(folder,'preparation.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
