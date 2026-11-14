import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import * as THREE from 'three';
import {MeshoptSimplifier} from 'meshoptimizer';
import {createCanvas,loadImage} from '@napi-rs/canvas';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),out=path.join(root,'assets/characters/ksyusha');
const source=fs.readFileSync(path.join(out,'source/original.glb'));
const jsonBytes=source.readUInt32LE(12),g=JSON.parse(source.subarray(20,20+jsonBytes)),bin=source.subarray(28+jsonBytes);
function access(id){
 const a=g.accessors[id],view=g.bufferViews[a.bufferView],Type={5126:Float32Array,5125:Uint32Array,5123:Uint16Array}[a.componentType],width={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type];
 if(!Type||!width||view.byteStride&&view.byteStride!==width*Type.BYTES_PER_ELEMENT)throw Error('Unsupported Ksyusha accessor');
 return new Type(bin.buffer,bin.byteOffset+(view.byteOffset??0)+(a.byteOffset??0),a.count*width);
}
const node=g.nodes.find(n=>n.mesh!==undefined),primitive=g.meshes[node.mesh].primitives[0];
const position=Float32Array.from(access(primitive.attributes.POSITION)),normal=Float32Array.from(access(primitive.attributes.NORMAL)),uv=Float32Array.from(access(primitive.attributes.TEXCOORD_0)),index=Uint32Array.from(access(primitive.indices));
const height=1.68,bounds=new THREE.Box3(),point=new THREE.Vector3();
for(let i=0;i<position.length;i+=3)bounds.expandByPoint(point.fromArray(position,i));
const scale=height/(bounds.max.y-bounds.min.y),centerX=(bounds.min.x+bounds.max.x)/2;
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
for(let i=0;i<position.length;i+=3){
 const x=(position[i]-centerX)*scale,y=(position[i+1]-bounds.min.y)*scale,z=position[i+2]*scale;
 // A very small cheek/chin correction keeps the reference's natural proportions.
 const chin=(1-smooth(1.45,1.50,y))*smooth(1.415,1.45,y)*smooth(.018,.055,z);
 position[i]=x*(1-.025*chin);position[i+1]=y;position[i+2]=z;
}
await MeshoptSimplifier.ready;
// This supplied model is already light (8,777 triangles); preserve its detail.
const cleaned=[];
for(let i=0;i<index.length;i+=3){
 const tri=[index[i],index[i+1],index[i+2]];
 // A tiny disconnected duplicate of the left eyebrow hangs in front of the
 // eye in the source. The fitted skin/lid surface replaces that bad island.
 const duplicate=tri.every(v=>uv[v*2]>.960&&uv[v*2+1]>.616&&uv[v*2+1]<.672);
 if(!duplicate)cleaned.push(...tri);
}
const simplified=Uint32Array.from(cleaned),error=0;
const [remap,count]=MeshoptSimplifier.compactMesh(simplified);if(count>=65536)throw Error('Ksyusha exceeds packed vertex limit');
const pp=new Float32Array(count*3),nn=new Float32Array(count*3),uu=new Float32Array(count*2);
for(let i=0;i<remap.length;i++){const destination=remap[i];if(destination===0xffffffff)continue;pp.set(position.subarray(i*3,i*3+3),destination*3);nn.set(normal.subarray(i*3,i*3+3),destination*3);uu.set(uv.subarray(i*2,i*2+2),destination*2);}
// Smooth close facial normals across UV seams, keeping lips, brows and silhouette.
const face=[];
for(let i=0;i<count;i++)if(pp[i*3+1]>1.43&&pp[i*3+1]<1.64&&Math.abs(pp[i*3])<.093&&pp[i*3+2]>.035)face.push(i);
for(const i of face){
 const average=new THREE.Vector3(),p=point.fromArray(pp,i*3);
 for(const j of face){const d=p.distanceToSquared(new THREE.Vector3().fromArray(pp,j*3));if(d<.008**2)average.addScaledVector(new THREE.Vector3().fromArray(nn,j*3),Math.exp(-d/(2*.0035**2)));}
 if(average.lengthSq())new THREE.Vector3().fromArray(nn,i*3).lerp(average.normalize(),.55).normalize().toArray(nn,i*3);
}
const material=g.materials[primitive.material],pbr=material.pbrMetallicRoughness,maps={};let colorPixels,colorSize;
for(const [key,id] of Object.entries({color:pbr.baseColorTexture.index,normal:material.normalTexture.index,surface:pbr.metallicRoughnessTexture.index})){
 const view=g.bufferViews[g.images[g.textures[id].source].bufferView],image=await loadImage(bin.subarray(view.byteOffset??0,(view.byteOffset??0)+view.byteLength));
 const size=key==='color'?1536:1024,canvas=createCanvas(size,size);canvas.getContext('2d').drawImage(image,0,0,size,size);
 if(key==='color'){colorPixels=canvas.getContext('2d').getImageData(0,0,size,size).data;colorSize=size;}
 const bytes=await canvas.encode('webp',key==='color'?95:93);fs.writeFileSync(path.join(out,key+'.webp'),bytes);maps[key]='data:image/webp;base64,'+bytes.toString('base64');
}
const joints=[['hips',-1,[0,.875,-.012]],['body',0,[0,1.030,-.012]],['head',1,[0,1.463,.003]],
 ['armL',1,[-.163,1.345,-.006]],['elbowL',3,[-.304,1.150,-.003]],['handL',4,[-.437,.993,.008]],
 ['thighL',0,[-.088,.870,-.012]],['shinL',6,[-.097,.480,.004]],['footL',7,[-.103,.090,.020]],
 ['armR',1,[.163,1.345,-.006]],['elbowR',9,[.304,1.150,-.003]],['handR',10,[.437,.993,.008]],
 ['thighR',0,[.088,.870,-.012]],['shinR',12,[.097,.480,.004]],['footR',13,[.103,.090,.020]]];
const si=new Uint8Array(count*4),sw=new Uint8Array(count*4);
for(let i=0;i<count;i++){
 const x=pp[i*3],y=pp[i*3+1],ax=Math.abs(x),right=x>0,weights=new Map(),add=(id,w)=>weights.set(id,(weights.get(id)??0)+w);
 const pixel=(Math.round(uu[i*2+1]*(colorSize-1))*colorSize+Math.round(uu[i*2]*(colorSize-1)))*4;
 const dark=colorPixels[pixel]<130&&colorPixels[pixel+1]<110&&colorPixels[pixel+2]<105;
 const oldEye=Math.abs(x+.035)<.025&&Math.abs(y-1.542)<.012&&pp[i*3+2]<.124;
 if(x<0&&y>1.49&&y<1.60&&pp[i*3+2]>.078&&(!dark||oldEye)){
  // Recess malformed overlapping skin on the left socket beneath the clean
  // fitted surface reconstructed from the intact side. Dark hair stays above.
  const r=Math.hypot((x+.035)/.034,(y-1.542)/.045),blend=1-smooth(.65,1.15,r);pp[i*3+2]-=.020*blend;
 }
 const hair=dark&&y>.99&&ax<.255;
 // The long hair stays with the torso/head rather than following the sleeves.
 const segment=(px,py,ax,ay,bx,by)=>{const dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy)));return Math.hypot(px-ax-t*dx,py-ay-t*dy);};
 const armDistance=Math.min(segment(ax,y,.163,1.345,.304,1.150),segment(ax,y,.304,1.150,.437,.993),segment(ax,y,.437,.993,.54,.84));
 const bodyDistance=Math.max(0,ax-(y>1.10?.14:.17));
 const arm=hair?0:smooth(-.04,.04,bodyDistance-armDistance)*smooth(.70,.78,y)*(1-smooth(1.40,1.46,y));
 if(arm>.0001){const along=(ax-.163)*.59-(y-1.345)*.81,elbow=smooth(.18,.30,along),hand=smooth(.39,.48,along),base=right?9:3;add(1,1-arm);add(base,arm*(1-elbow));add(base+1,arm*elbow*(1-hand));add(base+2,arm*elbow*hand);}
 else if(y<.90){const leg=1-smooth(.83,.92,y),knee=1-smooth(.42,.52,y),foot=1-smooth(.105,.19,y),side=smooth(-.040,.040,x);add(0,1-leg);for(const [base,s] of [[6,1-side],[12,side]]){add(base,leg*s*(1-knee));add(base+1,leg*s*knee*(1-foot));add(base+2,leg*s*knee*foot);}}
 else{const head=smooth(1.42,1.485,y),body=smooth(.89,1.04,y);add(0,(1-body)*(1-head));add(1,body*(1-head));add(2,head);}
 const list=[...weights].filter(([,w])=>w>0).sort((a,b)=>b[1]-a[1]).slice(0,4),sum=list.reduce((n,[,w])=>n+w,0);let total=0;
 list.forEach(([id,w],j)=>{si[i*4+j]=id;sw[i*4+j]=Math.round(w/sum*255);total+=sw[i*4+j]});sw[i*4]+=255-total;
}
const chunks=[];let packedBytes=0;
for(const array of [Int16Array.from(pp,v=>Math.round(v*12000)),Int8Array.from(nn,v=>Math.round(Math.max(-1,Math.min(1,v))*127)),Uint16Array.from(uu,v=>Math.round(Math.max(0,Math.min(1,v))*65535)),si,sw,Uint16Array.from(simplified)]){
 const b=Buffer.from(array.buffer,array.byteOffset,array.byteLength);chunks.push(b);packedBytes+=b.length;const pad=(4-packedBytes%4)%4;if(pad){chunks.push(Buffer.alloc(pad));packedBytes+=pad;}
}
const asset={vertices:count,indexCount:simplified.length,joints,mesh:Buffer.concat(chunks).toString('base64'),maps,armBindCorrection:true,restHandsInLap:true};
fs.writeFileSync(path.join(out,'ksyusha-asset.json'),JSON.stringify(asset));
const metadata={characterId:'ksyusha-108',characterName:'Ксюша',sourceArchive:'b769fb69-1fa7-4d14-9915-1261732d1c10.zip',source:'source/original.glb',sourceSha256:createHash('sha256').update(source).digest('hex'),reference:'reference.jpg',sourceTriangles:index.length/3,triangles:simplified.length/3,vertices:count,joints:joints.length,height,textureSizes:{color:1536,normal:1024,surface:1024},simplificationError:error,packedGeometryBytes:packedBytes};
fs.writeFileSync(path.join(out,'preparation.json'),JSON.stringify(metadata,null,2)+'\n');console.log(JSON.stringify(metadata,null,2));
