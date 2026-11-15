import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import * as THREE from 'three';
import {createCanvas,loadImage} from '@napi-rs/canvas';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),out=path.join(root,'assets/characters/sonya');
const source=fs.readFileSync(path.join(out,'source/original.glb'));
const jsonBytes=source.readUInt32LE(12),g=JSON.parse(source.subarray(20,20+jsonBytes)),bin=source.subarray(28+jsonBytes);
function access(id){
 const a=g.accessors[id],view=g.bufferViews[a.bufferView],Type={5126:Float32Array,5125:Uint32Array,5123:Uint16Array}[a.componentType],width={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type];
 if(!Type||!width||view.byteStride&&view.byteStride!==width*Type.BYTES_PER_ELEMENT)throw Error('Unsupported Sonya accessor');
 return new Type(bin.buffer,bin.byteOffset+(view.byteOffset??0)+(a.byteOffset??0),a.count*width);
}
const node=g.nodes.find(n=>n.mesh!==undefined),primitive=g.meshes[node.mesh].primitives[0];
const pp=Float32Array.from(access(primitive.attributes.POSITION)),nn=Float32Array.from(access(primitive.attributes.NORMAL)),uu=Float32Array.from(access(primitive.attributes.TEXCOORD_0)),indices=Uint16Array.from(access(primitive.indices)),count=pp.length/3;
if(count>=65536)throw Error('Sonya exceeds packed vertex limit');
const height=1.64,bounds=new THREE.Box3(),point=new THREE.Vector3();
for(let i=0;i<pp.length;i+=3)bounds.expandByPoint(point.fromArray(pp,i));
const scale=height/(bounds.max.y-bounds.min.y),centerX=(bounds.min.x+bounds.max.x)/2;
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
for(let i=0;i<pp.length;i+=3){
 const x=(pp[i]-centerX)*scale,y=(pp[i+1]-bounds.min.y)*scale,z=pp[i+2]*scale;
 // Retain the supplied identity, with a slightly softer oval and tapered chin.
 const face=smooth(.028,.060,z)*(1-smooth(.075,.092,Math.abs(x)));
 const chin=smooth(1.375,1.405,y)*(1-smooth(1.425,1.45,y))*face;
 const cheeks=smooth(1.43,1.455,y)*(1-smooth(1.49,1.51,y))*face;
 const nose=Math.exp(-((x/.018)**2+((y-1.477)/.025)**2))*smooth(.080,.093,z);
 pp[i]=x*(1-.035*chin+.018*cheeks-.025*nose);pp[i+1]=y;pp[i+2]=z-.0018*nose;
 // Generated eyelash/socket fragments must remain behind the fitted lids,
 // including the outer corners during blinks and oblique views.
 const eye=Math.hypot((Math.abs(x)-.0355)/.023,(y-1.5075)/.0126);
 if(z>.045&&y>1.48&&y<1.535)pp[i+2]-=.009*(1-smooth(.65,1.15,eye));
}
// Average seam normals from an immutable copy; do not soften the hair or lips.
const originalNormals=nn.slice(),face=[];
for(let i=0;i<count;i++)if(pp[i*3+1]>1.395&&pp[i*3+1]<1.57&&Math.abs(pp[i*3])<.081&&pp[i*3+2]>.035)face.push(i);
for(const i of face){
 const p=point.fromArray(pp,i*3),average=new THREE.Vector3();
 for(const j of face){const d=p.distanceToSquared(new THREE.Vector3().fromArray(pp,j*3));if(d<.009**2)average.addScaledVector(new THREE.Vector3().fromArray(originalNormals,j*3),Math.exp(-d/(2*.004**2)));}
 if(average.lengthSq())new THREE.Vector3().fromArray(originalNormals,i*3).lerp(average.normalize(),.7).normalize().toArray(nn,i*3);
}
const material=g.materials[primitive.material],pbr=material.pbrMetallicRoughness,maps={};let colorPixels,colorSize;
for(const [key,id] of Object.entries({color:pbr.baseColorTexture.index,normal:material.normalTexture.index,surface:pbr.metallicRoughnessTexture.index})){
 const view=g.bufferViews[g.images[g.textures[id].source].bufferView],image=await loadImage(bin.subarray(view.byteOffset??0,(view.byteOffset??0)+view.byteLength));
 const size=key==='color'?1536:1024,canvas=createCanvas(size,size);canvas.getContext('2d').drawImage(image,0,0,size,size);
 if(key==='color'){colorPixels=canvas.getContext('2d').getImageData(0,0,size,size).data;colorSize=size;}
 const bytes=await canvas.encode('webp',key==='color'?95:93);fs.writeFileSync(path.join(out,key+'.webp'),bytes);maps[key]='data:image/webp;base64,'+bytes.toString('base64');
}
// Joint positions follow this model's A pose and its actual 1.64 m proportions.
const joints=[['hips',-1,[0,.835,-.016]],['body',0,[0,.990,-.016]],['head',1,[0,1.390,-.012]],
 ['armL',1,[-.145,1.305,-.018]],['elbowL',3,[-.284,1.080,-.010]],['handL',4,[-.417,.858,.002]],
 ['thighL',0,[-.083,.830,-.016]],['shinL',6,[-.090,.450,.005]],['footL',7,[-.098,.077,.018]],
 ['armR',1,[.145,1.305,-.018]],['elbowR',9,[.284,1.080,-.010]],['handR',10,[.417,.858,.002]],
 ['thighR',0,[.083,.830,-.016]],['shinR',12,[.090,.450,.005]],['footR',13,[.098,.077,.018]]];
const si=new Uint8Array(count*4),sw=new Uint8Array(count*4);
const segment=(px,py,ax,ay,bx,by)=>{const dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy)));return Math.hypot(px-ax-t*dx,py-ay-t*dy);};
for(let i=0;i<count;i++){
 const x=pp[i*3],y=pp[i*3+1],ax=Math.abs(x),right=x>0,weights=new Map(),add=(id,w)=>weights.set(id,(weights.get(id)??0)+w);
 const pixel=(Math.round(uu[i*2+1]*(colorSize-1))*colorSize+Math.round(uu[i*2]*(colorSize-1)))*4;
 const dark=colorPixels[pixel]<115&&colorPixels[pixel+1]<95&&colorPixels[pixel+2]<95;
 const hair=dark&&y>.98&&ax<.22;
 const armDistance=Math.min(segment(ax,y,.145,1.305,.284,1.080),segment(ax,y,.284,1.080,.417,.858),segment(ax,y,.417,.858,.48,.77));
 const bodyDistance=Math.max(0,ax-(y>1.10?.13:.155));
 const arm=hair?0:smooth(-.035,.035,bodyDistance-armDistance)*smooth(.69,.75,y)*(1-smooth(1.35,1.40,y));
 if(arm>.0001){const along=(ax-.145)*.53-(y-1.305)*.85,elbow=smooth(.20,.31,along),hand=smooth(.44,.52,along),base=right?9:3;add(1,1-arm);add(base,arm*(1-elbow));add(base+1,arm*elbow*(1-hand));add(base+2,arm*elbow*hand);}
 else if(y<.88){const leg=1-smooth(.79,.88,y),knee=1-smooth(.40,.49,y),foot=1-smooth(.095,.175,y),side=smooth(-.035,.035,x);add(0,1-leg);for(const [base,s] of [[6,1-side],[12,side]]){add(base,leg*s*(1-knee));add(base+1,leg*s*knee*(1-foot));add(base+2,leg*s*knee*foot);}}
 else{const head=smooth(1.365,1.435,y),body=smooth(.85,1.00,y);add(0,(1-body)*(1-head));add(1,body*(1-head));add(2,head);}
 const list=[...weights].filter(([,w])=>w>0).sort((a,b)=>b[1]-a[1]).slice(0,4),sum=list.reduce((n,[,w])=>n+w,0);let total=0;
 list.forEach(([id,w],j)=>{si[i*4+j]=id;sw[i*4+j]=Math.round(w/sum*255);total+=sw[i*4+j]});sw[i*4]+=255-total;
}
const chunks=[];let packedBytes=0;
for(const array of [Int16Array.from(pp,v=>Math.round(v*12000)),Int8Array.from(nn,v=>Math.round(Math.max(-1,Math.min(1,v))*127)),Uint16Array.from(uu,v=>Math.round(Math.max(0,Math.min(1,v))*65535)),si,sw,indices]){
 const b=Buffer.from(array.buffer,array.byteOffset,array.byteLength);chunks.push(b);packedBytes+=b.length;const pad=(4-packedBytes%4)%4;if(pad){chunks.push(Buffer.alloc(pad));packedBytes+=pad;}
}
const asset={vertices:count,indexCount:indices.length,joints,mesh:Buffer.concat(chunks).toString('base64'),maps,armBindCorrection:true,restHandsInLap:true};
fs.writeFileSync(path.join(out,'sonya-asset.json'),JSON.stringify(asset));
const metadata={characterId:'sonya-108',characterName:'Соня',sourceArchive:'f879e8ae-0860-434b-b66b-4bd4788d0f3a.zip',source:'source/original.glb',sourceSha256:createHash('sha256').update(source).digest('hex'),reference:'reference.jpg',referenceSha256:createHash('sha256').update(fs.readFileSync(path.join(out,'reference.jpg'))).digest('hex'),sourceTriangles:indices.length/3,triangles:indices.length/3,vertices:count,joints:joints.length,height,textureSizes:{color:1536,normal:1024,surface:1024},simplificationError:0,packedGeometryBytes:packedBytes,faceAdjustments:['soft seam normals','subtle oval cheeks and tapered chin','slightly narrower nose tip','fitted dark brown almond eyes']};
fs.writeFileSync(path.join(out,'preparation.json'),JSON.stringify(metadata,null,2)+'\n');console.log(JSON.stringify(metadata,null,2));
