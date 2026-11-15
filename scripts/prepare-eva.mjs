import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import * as THREE from 'three';
import {createCanvas,loadImage} from '@napi-rs/canvas';
import {repairEvaLipHighlight} from './lib/repair-eva-lips.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),out=path.join(root,'assets/characters/eva');
const source=fs.readFileSync(path.join(out,'source/original.glb'));
const jsonBytes=source.readUInt32LE(12),g=JSON.parse(source.subarray(20,20+jsonBytes)),bin=source.subarray(28+jsonBytes);
function access(id){
 const a=g.accessors[id],view=g.bufferViews[a.bufferView],Type={5126:Float32Array,5125:Uint32Array,5123:Uint16Array}[a.componentType],width={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type];
 if(!Type||!width||view.byteStride&&view.byteStride!==width*Type.BYTES_PER_ELEMENT)throw Error('Unsupported Eva accessor');
 return new Type(bin.buffer,bin.byteOffset+(view.byteOffset??0)+(a.byteOffset??0),a.count*width);
}
const node=g.nodes.find(n=>n.mesh!==undefined),primitive=g.meshes[node.mesh].primitives[0];
const pp=Float32Array.from(access(primitive.attributes.POSITION)),nn=Float32Array.from(access(primitive.attributes.NORMAL)),uu=Float32Array.from(access(primitive.attributes.TEXCOORD_0)),originalIndex=access(primitive.indices),count=pp.length/3;
if(count>=65536||!pp.every(Number.isFinite)||!nn.every(Number.isFinite))throw Error('Invalid Eva geometry');
const height=1.67,bounds=new THREE.Box3(),point=new THREE.Vector3();
for(let i=0;i<pp.length;i+=3)bounds.expandByPoint(point.fromArray(pp,i));
const scale=height/(bounds.max.y-bounds.min.y),centerX=(bounds.min.x+bounds.max.x)/2;
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
for(let i=0;i<pp.length;i+=3){
 const x=(pp[i]-centerX)*scale,y=(pp[i+1]-bounds.min.y)*scale,z=pp[i+2]*scale;
 pp[i]=x;pp[i+1]=y;pp[i+2]=z;
 // Keep the supplied face. Recess only the painted/generated eye fragments
 // under the fitted lids, so they do not poke through during a blink.
 const eye=Math.hypot((Math.abs(x)-.0405)/.023,(y-1.537)/.0126);
 if(z>.04&&y>1.51&&y<1.565)pp[i+2]-=.008*(1-smooth(.95,1.20,eye));
}
const cleanIndex=[],a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();let removedDegenerate=0;
for(let i=0;i<originalIndex.length;i+=3){
 const ids=[originalIndex[i],originalIndex[i+1],originalIndex[i+2]];
 if(ids.some(id=>id>=count))throw Error('Eva index out of range');
 a.fromArray(pp,ids[0]*3);b.fromArray(pp,ids[1]*3).sub(a);c.fromArray(pp,ids[2]*3).sub(a);
 if(b.cross(c).lengthSq()<1e-14){removedDegenerate++;continue;}cleanIndex.push(...ids);
}
const indices=Uint16Array.from(cleanIndex),originalNormals=nn.slice(),face=[];
for(let i=0;i<count;i++)if(pp[i*3+1]>1.425&&pp[i*3+1]<1.635&&Math.abs(pp[i*3])<.088&&pp[i*3+2]>.025)face.push(i);
// Smooth UV-seam lighting from immutable source normals; preserve the silhouette.
for(const i of face){
 const p=point.fromArray(pp,i*3),average=new THREE.Vector3();
 for(const j of face){const d=p.distanceToSquared(new THREE.Vector3().fromArray(pp,j*3));if(d<.009**2)average.addScaledVector(new THREE.Vector3().fromArray(originalNormals,j*3),Math.exp(-d/(2*.004**2)));}
 if(average.lengthSq())new THREE.Vector3().fromArray(originalNormals,i*3).lerp(average.normalize(),.70).normalize().toArray(nn,i*3);
}
const material=g.materials[primitive.material],pbr=material.pbrMetallicRoughness,maps={};let colorPixels,colorSize,lipPixelsRepaired=0;
for(const [key,id] of Object.entries({color:pbr.baseColorTexture.index,normal:material.normalTexture.index,surface:pbr.metallicRoughnessTexture.index})){
 const view=g.bufferViews[g.images[g.textures[id].source].bufferView],image=await loadImage(bin.subarray(view.byteOffset??0,(view.byteOffset??0)+view.byteLength));
 const size=key==='color'?1536:1024,canvas=createCanvas(size,size);canvas.getContext('2d').drawImage(image,0,0,size,size);
 if(key==='color'){lipPixelsRepaired=repairEvaLipHighlight(canvas,pp,uu,indices);colorPixels=canvas.getContext('2d').getImageData(0,0,size,size).data;colorSize=size;}
 const bytes=await canvas.encode('webp',key==='color'?95:93);fs.writeFileSync(path.join(out,key+'.webp'),bytes);maps[key]='data:image/webp;base64,'+bytes.toString('base64');
}
// Fit the lower, narrower A pose and keep the brown hair on torso/head.
const joints=[['hips',-1,[0,.855,-.012]],['body',0,[0,1.025,-.012]],['head',1,[0,1.415,-.004]],
 ['armL',1,[-.170,1.325,-.008]],['elbowL',3,[-.310,1.080,-.006]],['handL',4,[-.448,.852,.008]],
 ['thighL',0,[-.095,.850,-.012]],['shinL',6,[-.100,.455,.004]],['footL',7,[-.105,.083,.020]],
 ['armR',1,[.170,1.325,-.008]],['elbowR',9,[.310,1.080,-.006]],['handR',10,[.448,.852,.008]],
 ['thighR',0,[.095,.850,-.012]],['shinR',12,[.100,.455,.004]],['footR',13,[.105,.083,.020]]];
const si=new Uint8Array(count*4),sw=new Uint8Array(count*4);let hairVertices=0;
const segment=(px,py,pz,ax,ay,az,bx,by,bz)=>{const dx=bx-ax,dy=by-ay,dz=bz-az,t=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy+(pz-az)*dz)/(dx*dx+dy*dy+dz*dz)));return Math.hypot(px-ax-t*dx,py-ay-t*dy,pz-az-t*dz);};
for(let i=0;i<count;i++){
 const x=pp[i*3],y=pp[i*3+1],ax=Math.abs(x),right=x>0,weights=new Map(),add=(id,w)=>weights.set(id,(weights.get(id)??0)+w);
 // Depth separates the jacket back/side from her close-fitting sleeves.
 // An XY-only test would pull the jacket along with the nearby forearm.
 const z=pp[i*3+2],armDistance=Math.min(segment(ax,y,z,.170,1.325,-.008,.310,1.080,-.006),segment(ax,y,z,.310,1.080,-.006,.448,.852,.008),segment(ax,y,z,.448,.852,.008,.505,.745,.008));
 const pixel=(Math.round(uu[i*2+1]*(colorSize-1))*colorSize+Math.round(uu[i*2]*(colorSize-1)))*4,r=colorPixels[pixel],green=colorPixels[pixel+1],blue=colorPixels[pixel+2];
 const hair=y>1.22&&ax<.245&&r<125&&green<115&&blue<115;
 if(hair)hairVertices++;
 const bodyDistance=Math.max(0,ax-(y>1.10?.16:.18));
 const arm=hair?0:smooth(-.035,.035,bodyDistance-armDistance)*smooth(.64,.72,y)*(1-smooth(1.37,1.42,y));
 if(arm>.0001){const along=(ax-.170)*.49-(y-1.325)*.87,elbow=smooth(.21,.33,along),hand=smooth(.48,.59,along),base=right?9:3;add(1,1-arm);add(base,arm*(1-elbow));add(base+1,arm*elbow*(1-hand));add(base+2,arm*elbow*hand);}
 else if(y<.90){const leg=1-smooth(.80,.90,y),knee=1-smooth(.41,.51,y),foot=1-smooth(.10,.18,y),side=smooth(-.040,.040,x);add(0,1-leg);for(const [base,s] of [[6,1-side],[12,side]]){add(base,leg*s*(1-knee));add(base+1,leg*s*knee*(1-foot));add(base+2,leg*s*knee*foot);}}
 else{const head=smooth(1.385,1.435,y),body=smooth(.875,1.025,y);add(0,(1-body)*(1-head));add(1,body*(1-head));add(2,head);}
 const list=[...weights].filter(([,w])=>w>0).sort((a,b)=>b[1]-a[1]).slice(0,4),sum=list.reduce((n,[,w])=>n+w,0);let total=0;
 list.forEach(([id,w],j)=>{si[i*4+j]=id;sw[i*4+j]=Math.round(w/sum*255);total+=sw[i*4+j]});sw[i*4]+=255-total;
}
const chunks=[];let packedBytes=0;
for(const array of [Int16Array.from(pp,v=>Math.round(v*12000)),Int8Array.from(nn,v=>Math.round(Math.max(-1,Math.min(1,v))*127)),Uint16Array.from(uu,v=>Math.round(Math.max(0,Math.min(1,v))*65535)),si,sw,indices]){
 const bytes=Buffer.from(array.buffer,array.byteOffset,array.byteLength);chunks.push(bytes);packedBytes+=bytes.length;const pad=(4-packedBytes%4)%4;if(pad){chunks.push(Buffer.alloc(pad));packedBytes+=pad;}
}
const asset={vertices:count,indexCount:indices.length,joints,mesh:Buffer.concat(chunks).toString('base64'),maps,armBindCorrection:true,restHandsInLap:true};
fs.writeFileSync(path.join(out,'eva-asset.json'),JSON.stringify(asset));
const metadata={characterId:'eva-108',characterName:'Ева',sourceArchive:'5ef35f4d-ca03-46ba-ae46-31797877ec5f.zip',source:'source/original.glb',sourceSha256:createHash('sha256').update(source).digest('hex'),reference:'supplied PBR model; no separate photo',sourceTriangles:originalIndex.length/3,triangles:indices.length/3,removedDegenerate,vertices:count,joints:joints.length,height,hairVertices,lipPixelsRepaired,textureSizes:{color:1536,normal:1024,surface:1024},simplificationError:0,packedGeometryBytes:packedBytes,repairs:['fitted A-pose skeleton and normalized weights','3D sleeve/torso separation','hair follows torso/head','smooth facial seam normals','subdued baked lower-lip highlight','recessed broken source eye fragments','fitted eyes and blinking']};
fs.writeFileSync(path.join(out,'preparation.json'),JSON.stringify(metadata,null,2)+'\n');console.log(JSON.stringify(metadata,null,2));
