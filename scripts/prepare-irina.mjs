import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {MeshoptSimplifier} from 'meshoptimizer';
import {createCanvas,loadImage} from '@napi-rs/canvas';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const folder=path.join(root,'assets/characters/irina'),source=fs.readFileSync(path.join(folder,'source/base_basic_pbr.glb'));
const jsonBytes=source.readUInt32LE(12),gltf=JSON.parse(source.subarray(20,20+jsonBytes)),bin=source.subarray(28+jsonBytes);
function read(id){
 const accessor=gltf.accessors[id],view=gltf.bufferViews[accessor.bufferView];
 const Type={5126:Float32Array,5125:Uint32Array,5123:Uint16Array}[accessor.componentType],width={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[accessor.type];
 if(!Type||!width||view.byteStride&&view.byteStride!==width*Type.BYTES_PER_ELEMENT)throw Error('Unsupported Irina accessor');
 return new Type(bin.buffer,bin.byteOffset+(view.byteOffset??0)+(accessor.byteOffset??0),accessor.count*width);
}
const primitive=gltf.meshes[0].primitives[0],positions=Float32Array.from(read(primitive.attributes.POSITION));
const normals=read(primitive.attributes.NORMAL),uvs=read(primitive.attributes.TEXCOORD_0),indices=Uint32Array.from(read(primitive.indices));
const bounds=gltf.accessors[primitive.attributes.POSITION],height=1.70,scale=height/(bounds.max[1]-bounds.min[1]),center=(bounds.max[0]+bounds.min[0])/2;
for(let i=0;i<positions.length;i+=3){positions[i]=(positions[i]-center)*scale;positions[i+1]=(positions[i+1]-bounds.min[1])*scale;positions[i+2]*=scale;}
const attributes=new Float32Array(positions.length/3*5);
for(let i=0;i<positions.length/3;i++)attributes.set([...normals.subarray(i*3,i*3+3),...uvs.subarray(i*2,i*2+2)],i*5);
await MeshoptSimplifier.ready;
const [simplified,error]=MeshoptSimplifier.simplifyWithAttributes(indices,positions,3,attributes,5,[.35,.35,.35,.85,.85],null,36000*3,.012,['Regularize']);
const [remap,count]=MeshoptSimplifier.compactMesh(simplified);if(count>=65536)throw Error('Irina exceeds packed vertex limit');
const pp=new Float32Array(count*3),nn=new Float32Array(count*3),uu=new Float32Array(count*2);
for(let i=0;i<remap.length;i++){const destination=remap[i];if(destination===0xffffffff)continue;pp.set(positions.subarray(i*3,i*3+3),destination*3);nn.set(normals.subarray(i*3,i*3+3),destination*3);uu.set(uvs.subarray(i*2,i*2+2),destination*2);}
const material=gltf.materials[primitive.material],pbr=material.pbrMetallicRoughness,maps={};
for(const [name,id]of Object.entries({color:pbr.baseColorTexture.index,normal:material.normalTexture.index,surface:pbr.metallicRoughnessTexture.index})){
 const view=gltf.bufferViews[gltf.images[gltf.textures[id].source].bufferView],image=await loadImage(bin.subarray(view.byteOffset??0,(view.byteOffset??0)+view.byteLength));
 const size=name==='color'?1536:1024,canvas=createCanvas(size,size);canvas.getContext('2d').drawImage(image,0,0,size,size);
 const bytes=await canvas.encode('webp',name==='color'?94:93);fs.writeFileSync(path.join(folder,name+'.webp'),bytes);maps[name]='data:image/webp;base64,'+bytes.toString('base64');
}
// Joint centers follow the supplied A-pose. The original face, glasses and
// clothes remain one mesh; the shared character controller supplies walking/IK.
const joints=[['hips',-1,[0,1.005,-.025]],['body',0,[0,1.170,-.025]],['head',1,[0,1.605,-.010]],
 ['armL',1,[-.205,1.490,-.010]],['elbowL',3,[-.400,1.245,.015]],['handL',4,[-.570,1.065,.035]],
 ['thighL',0,[-.105,.985,-.025]],['shinL',6,[-.120,.530,-.045]],['footL',7,[-.130,.100,-.035]],
 ['armR',1,[.205,1.490,-.010]],['elbowR',9,[.400,1.245,.015]],['handR',10,[.570,1.065,.035]],
 ['thighR',0,[.105,.985,-.025]],['shinR',12,[.120,.530,-.045]],['footR',13,[.130,.100,-.035]]].map(([name,parent,point])=>[name,parent,point.map(value=>value*scale)]);
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const segment=(px,py,ax,ay,bx,by)=>{const dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy)));return Math.hypot(px-ax-t*dx,py-ay-t*dy);};
const skinIndex=new Uint8Array(count*4),skinWeight=new Uint8Array(count*4);
for(let i=0;i<count;i++){
 const x=pp[i*3]/scale,y=pp[i*3+1]/scale,ax=Math.abs(x),weights=new Map(),add=(id,w)=>weights.set(id,(weights.get(id)??0)+w);
 const armDistance=Math.min(segment(ax,y,.205,1.49,.400,1.245),segment(ax,y,.400,1.245,.570,1.065),segment(ax,y,.570,1.065,.645,.985));
 const bodyDistance=Math.max(0,Math.hypot(ax,y-Math.max(1.04,Math.min(1.41,y)))-.185),arm=smooth(-.05,.05,bodyDistance-armDistance);
 if(arm>.0001&&ax>.16&&y<1.57){const elbow=smooth(.350,.455,ax),hand=smooth(.525,.605,ax),base=x>0?9:3;add(1,1-arm);add(base,arm*(1-elbow));add(base+1,arm*elbow*(1-hand));add(base+2,arm*elbow*hand);}
 else if(y<1.04){const leg=smooth(1.04,.91,y),knee=1-smooth(.46,.60,y),foot=1-smooth(.10,.21,y),side=smooth(-.05,.05,x);add(0,1-leg);for(const [base,s]of [[6,1-side],[12,side]]){add(base,leg*s*(1-knee));add(base+1,leg*s*knee*(1-foot));add(base+2,leg*s*knee*foot);}}
 else{const head=smooth(1.56,1.67,y),body=smooth(1.04,1.18,y);add(0,(1-body)*(1-head));add(1,body*(1-head));add(2,head);}
 const list=[...weights].filter(([,weight])=>weight>0).sort((a,b)=>b[1]-a[1]).slice(0,4),sum=list.reduce((n,[,weight])=>n+weight,0);let total=0;
 list.forEach(([id,weight],j)=>{skinIndex[i*4+j]=id;skinWeight[i*4+j]=Math.round(weight/sum*255);total+=skinWeight[i*4+j];});skinWeight[i*4]+=255-total;
}
const chunks=[];let packedBytes=0;
for(const array of [Int16Array.from(pp,value=>Math.round(value*12000)),Int8Array.from(nn,value=>Math.round(Math.max(-1,Math.min(1,value))*127)),Uint16Array.from(uu,value=>Math.round(Math.max(0,Math.min(1,value))*65535)),skinIndex,skinWeight,Uint16Array.from(simplified)]){
 const bytes=Buffer.from(array.buffer,array.byteOffset,array.byteLength);chunks.push(bytes);packedBytes+=bytes.length;const pad=(4-packedBytes%4)%4;if(pad){chunks.push(Buffer.alloc(pad));packedBytes+=pad;}
}
const asset={vertices:count,indexCount:simplified.length,joints,mesh:Buffer.concat(chunks).toString('base64'),maps,armBindCorrection:true,restHandsInLap:true};
fs.writeFileSync(path.join(folder,'irina-asset.json'),JSON.stringify(asset));
const metadata={source:'source/base_basic_pbr.glb',sourceArchive:'e27f8c50-181c-4aa7-8c1a-ff904c6fb85c.zip',sourceSha256:createHash('sha256').update(source).digest('hex'),sourceTriangles:indices.length/3,triangles:simplified.length/3,vertices:count,joints:joints.length,height,sourceScale:scale,textureSizes:{color:1536,normal:1024,surface:1024},simplificationError:error,packedGeometryBytes:packedBytes};
fs.writeFileSync(path.join(folder,'preparation.json'),JSON.stringify(metadata,null,2)+'\n');console.log(JSON.stringify(metadata,null,2));
