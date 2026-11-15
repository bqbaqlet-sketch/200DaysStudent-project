import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import * as THREE from 'three';
import {createCanvas,loadImage} from '@napi-rs/canvas';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),out=path.join(root,'assets/characters/vlad');
const source=fs.readFileSync(path.join(out,'source/original.glb'));
const jsonBytes=source.readUInt32LE(12),g=JSON.parse(source.subarray(20,20+jsonBytes)),bin=source.subarray(28+jsonBytes);
function access(id){
 const a=g.accessors[id],view=g.bufferViews[a.bufferView],Type={5126:Float32Array,5125:Uint32Array,5123:Uint16Array}[a.componentType],width={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type];
 if(!Type||!width||view.byteStride&&view.byteStride!==width*Type.BYTES_PER_ELEMENT)throw Error('Unsupported Vlad accessor');
 return new Type(bin.buffer,bin.byteOffset+(view.byteOffset??0)+(a.byteOffset??0),a.count*width);
}
const node=g.nodes.find(n=>n.mesh!==undefined),primitive=g.meshes[node.mesh].primitives[0];
const pp=Float32Array.from(access(primitive.attributes.POSITION)),nn=Float32Array.from(access(primitive.attributes.NORMAL)),uu=Float32Array.from(access(primitive.attributes.TEXCOORD_0)),originalIndex=access(primitive.indices),count=pp.length/3;
if(count>=65536||!pp.every(Number.isFinite)||!nn.every(Number.isFinite))throw Error('Invalid Vlad geometry');
const height=1.84,bounds=new THREE.Box3(),point=new THREE.Vector3();
for(let i=0;i<pp.length;i+=3)bounds.expandByPoint(point.fromArray(pp,i));
const scale=height/(bounds.max.y-bounds.min.y),centerX=(bounds.min.x+bounds.max.x)/2;
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
for(let i=0;i<pp.length;i+=3){
 const x=(pp[i]-centerX)*scale,y=(pp[i+1]-bounds.min.y)*scale,z=pp[i+2]*scale;
 pp[i]=x;pp[i+1]=y;pp[i+2]=z;
 // Keep the supplied face. Recess only the painted/generated eye fragments
 // under the fitted lids, so they do not poke through during a blink.
 const eye=Math.hypot((Math.abs(x)-.0385)/.023,(y-1.691)/.0126);
 if(z>.04&&y>1.665&&y<1.720)pp[i+2]-=.008*(1-smooth(.95,1.20,eye));
}
const cleanIndex=[],a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();let removedDegenerate=0;
for(let i=0;i<originalIndex.length;i+=3){
 const ids=[originalIndex[i],originalIndex[i+1],originalIndex[i+2]];
 if(ids.some(id=>id>=count))throw Error('Vlad index out of range');
 a.fromArray(pp,ids[0]*3);b.fromArray(pp,ids[1]*3).sub(a);c.fromArray(pp,ids[2]*3).sub(a);
 if(b.cross(c).lengthSq()<1e-14){removedDegenerate++;continue;}cleanIndex.push(...ids);
}
const indices=Uint16Array.from(cleanIndex),originalNormals=nn.slice(),face=[];
for(let i=0;i<count;i++)if(pp[i*3+1]>1.55&&pp[i*3+1]<1.79&&Math.abs(pp[i*3])<.095&&pp[i*3+2]>.025)face.push(i);
// Smooth UV-seam lighting from immutable source normals; preserve the silhouette.
for(const i of face){
 const p=point.fromArray(pp,i*3),average=new THREE.Vector3();
 for(const j of face){const d=p.distanceToSquared(new THREE.Vector3().fromArray(pp,j*3));if(d<.009**2)average.addScaledVector(new THREE.Vector3().fromArray(originalNormals,j*3),Math.exp(-d/(2*.004**2)));}
 if(average.lengthSq())new THREE.Vector3().fromArray(originalNormals,i*3).lerp(average.normalize(),.70).normalize().toArray(nn,i*3);
}
const material=g.materials[primitive.material],pbr=material.pbrMetallicRoughness,maps={};let colorPixels,colorSize;
for(const [key,id] of Object.entries({color:pbr.baseColorTexture.index,normal:material.normalTexture.index,surface:pbr.metallicRoughnessTexture.index})){
 const view=g.bufferViews[g.images[g.textures[id].source].bufferView],image=await loadImage(bin.subarray(view.byteOffset??0,(view.byteOffset??0)+view.byteLength));
 const size=key==='color'?1536:1024,canvas=createCanvas(size,size);canvas.getContext('2d').drawImage(image,0,0,size,size);
 if(key==='color'){colorPixels=canvas.getContext('2d').getImageData(0,0,size,size).data;colorSize=size;}
 const bytes=await canvas.encode('webp',key==='color'?95:93);fs.writeFileSync(path.join(out,key+'.webp'),bytes);maps[key]='data:image/webp;base64,'+bytes.toString('base64');
}
// Fit Vlad's wider A pose and original limb lengths.
const joints=[['hips',-1,[0,.96,-.022]],['body',0,[0,1.12,-.022]],['head',1,[0,1.55,-.008]],
 ['armL',1,[-.185,1.485,-.025]],['elbowL',3,[-.36,1.24,-.020]],['handL',4,[-.52,1.03,-.010]],
 ['thighL',0,[-.095,.955,-.022]],['shinL',6,[-.105,.515,-.012]],['footL',7,[-.11,.09,.015]],
 ['armR',1,[.185,1.485,-.025]],['elbowR',9,[.36,1.24,-.020]],['handR',10,[.52,1.03,-.010]],
 ['thighR',0,[.095,.955,-.022]],['shinR',12,[.105,.515,-.012]],['footR',13,[.11,.09,.015]]];
const si=new Uint8Array(count*4),sw=new Uint8Array(count*4);let hairVertices=0;
const segment=(px,py,pz,ax,ay,az,bx,by,bz)=>{const dx=bx-ax,dy=by-ay,dz=bz-az,t=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy+(pz-az)*dz)/(dx*dx+dy*dy+dz*dz)));return Math.hypot(px-ax-t*dx,py-ay-t*dy,pz-az-t*dz);};
for(let i=0;i<count;i++){
 const x=pp[i*3],y=pp[i*3+1],ax=Math.abs(x),right=x>0,weights=new Map(),add=(id,w)=>weights.set(id,(weights.get(id)??0)+w);
 // Depth separates the jacket back/side from the sweater sleeves.
 // An XY-only test would pull the jacket along with the nearby forearm.
 const z=pp[i*3+2],armDistance=Math.min(segment(ax,y,z,.185,1.485,-.025,.36,1.24,-.020),segment(ax,y,z,.36,1.24,-.020,.52,1.03,-.010),segment(ax,y,z,.52,1.03,-.010,.605,.88,.005));
 const pixel=(Math.round(uu[i*2+1]*(colorSize-1))*colorSize+Math.round(uu[i*2]*(colorSize-1)))*4,r=colorPixels[pixel],green=colorPixels[pixel+1],blue=colorPixels[pixel+2];
 const hair=y>1.61&&ax<.17&&r<85&&green<85&&blue<85;
 if(hair)hairVertices++;
 const bodyDistance=Math.max(0,ax-(y>1.15?.18:.205));
 const arm=hair?0:smooth(-.09,.09,bodyDistance-armDistance)*smooth(.74,.82,y)*(1-smooth(1.51,1.57,y));
 if(arm>.0001){const along=(ax-.185)*.581-(y-1.485)*.814,elbow=smooth(.23,.36,along),hand=smooth(.48,.59,along),base=right?9:3;add(1,1-arm);add(base,arm*(1-elbow));add(base+1,arm*elbow*(1-hand));add(base+2,arm*elbow*hand);}
 else if(y<1.00){const leg=1-smooth(.88,1.00,y),knee=1-smooth(.46,.56,y),foot=1-smooth(.11,.20,y),side=smooth(-.040,.040,x);add(0,1-leg);for(const [base,s] of [[6,1-side],[12,side]]){add(base,leg*s*(1-knee));add(base+1,leg*s*knee*(1-foot));add(base+2,leg*s*knee*foot);}}
 else{const head=smooth(1.54,1.60,y),body=smooth(.96,1.12,y);add(0,(1-body)*(1-head));add(1,body*(1-head));add(2,head);}
 const list=[...weights].filter(([,w])=>w>0).sort((a,b)=>b[1]-a[1]).slice(0,4),sum=list.reduce((n,[,w])=>n+w,0);let total=0;
 list.forEach(([id,w],j)=>{si[i*4+j]=id;sw[i*4+j]=Math.round(w/sum*255);total+=sw[i*4+j]});sw[i*4]+=255-total;
}
// Average UV duplicates, then soften shoulder and cuff weights on the actual surface.
const groups=new Map(),groupOf=new Int32Array(count),members=[];
for(let i=0;i<count;i++){const key=[0,1,2].map(k=>Math.round(pp[i*3+k]*10000)).join(':');let id=groups.get(key);if(id===undefined){id=members.length;groups.set(key,id);members.push([]);}members[id].push(i);groupOf[i]=id;}
const neighbors=members.map(()=>new Set());for(let i=0;i<indices.length;i+=3)for(let k=0;k<3;k++){const a=groupOf[indices[i+k]],b=groupOf[indices[i+(k+1)%3]];if(a!==b){neighbors[a].add(b);neighbors[b].add(a);}}
let values=members.map(ids=>{const v=new Float64Array(15);for(const i of ids)for(let k=0;k<4;k++)v[si[i*4+k]]+=sw[i*4+k]/(255*ids.length);return v;});
for(let pass=0;pass<4;pass++){const previous=values;values=previous.map((v,id)=>{const i=members[id][0],y=pp[i*3+1];if(y<.80||y>1.55||!neighbors[id].size)return v;const out=Float64Array.from(v,x=>x*.45);for(const j of neighbors[id])for(let k=0;k<15;k++)out[k]+=.55*previous[j][k]/neighbors[id].size;return out;});}
for(let i=0;i<count;i++){const list=[...values[groupOf[i]]].map((w,id)=>[id,w]).filter(([,w])=>w>0).sort((a,b)=>b[1]-a[1]).slice(0,4),sum=list.reduce((n,[,w])=>n+w,0);si.fill(0,i*4,i*4+4);sw.fill(0,i*4,i*4+4);let total=0;list.forEach(([id,w],k)=>{si[i*4+k]=id;sw[i*4+k]=Math.round(w/sum*255);total+=sw[i*4+k];});sw[i*4]+=255-total;}
const chunks=[];let packedBytes=0;
for(const array of [Int16Array.from(pp,v=>Math.round(v*12000)),Int8Array.from(nn,v=>Math.round(Math.max(-1,Math.min(1,v))*127)),Uint16Array.from(uu,v=>Math.round(Math.max(0,Math.min(1,v))*65535)),si,sw,indices]){
 const bytes=Buffer.from(array.buffer,array.byteOffset,array.byteLength);chunks.push(bytes);packedBytes+=bytes.length;const pad=(4-packedBytes%4)%4;if(pad){chunks.push(Buffer.alloc(pad));packedBytes+=pad;}
}
const asset={vertices:count,indexCount:indices.length,joints,mesh:Buffer.concat(chunks).toString('base64'),maps,armBindCorrection:true,restHandsInLap:true};
fs.writeFileSync(path.join(out,'vlad-asset.json'),JSON.stringify(asset));
const metadata={characterId:'vlad-108',characterName:'Влад',sourceArchive:'6fb4f3e1-906c-4617-ab85-e54c44900d45.zip',source:'source/original.glb',sourceSha256:createHash('sha256').update(source).digest('hex'),reference:'supplied PBR model; no separate photo',sourceTriangles:originalIndex.length/3,triangles:indices.length/3,removedDegenerate,vertices:count,joints:joints.length,height,hairVertices,textureSizes:{color:1536,normal:1024,surface:1024},simplificationError:0,packedGeometryBytes:packedBytes,repairs:['fitted A-pose skeleton and normalized weights','3D sleeve/torso separation and welded topology weight smoothing','hair follows torso/head','smooth facial seam normals','recessed broken source eye fragments','fitted eyes and blinking']};
fs.writeFileSync(path.join(out,'preparation.json'),JSON.stringify(metadata,null,2)+'\n');console.log(JSON.stringify(metadata,null,2));
