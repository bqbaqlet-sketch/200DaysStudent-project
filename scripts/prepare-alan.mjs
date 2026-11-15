import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import * as THREE from 'three';
import {createCanvas,loadImage} from '@napi-rs/canvas';
import {readCharacterObj} from './lib/read-character-obj.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),out=path.join(root,'assets/characters/alan');
const source=fs.readFileSync(path.join(out,'source/base.obj'));
const parsed=readCharacterObj(source.toString('utf8'));
const pp=parsed.positions,nn=parsed.normals,uu=parsed.uv,originalIndex=parsed.indices,count=pp.length/3;
if(count>=65536||!pp.every(Number.isFinite)||!nn.every(Number.isFinite))throw Error('Invalid Alan geometry');
const height=1.80,bounds=new THREE.Box3(),point=new THREE.Vector3();
for(let i=0;i<pp.length;i+=3)bounds.expandByPoint(point.fromArray(pp,i));
const scale=height/(bounds.max.y-bounds.min.y),centerX=(bounds.min.x+bounds.max.x)/2;
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
for(let i=0;i<pp.length;i+=3){
 const x=(pp[i]-centerX)*scale,y=(pp[i+1]-bounds.min.y)*scale,z=pp[i+2]*scale;
 pp[i]=x;pp[i+1]=y;pp[i+2]=z;
 // Keep the supplied face. Recess only the painted/generated eye fragments
 // under the fitted lids, so they do not poke through during a blink.
 const eye=Math.hypot((Math.abs(x)-.039)/.023,(y-1.655)/.0126);
 if(z>.04&&y>1.63&&y<1.685)pp[i+2]-=.008*(1-smooth(.95,1.20,eye));
}
const cleanIndex=[],a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();let removedDegenerate=0;
for(let i=0;i<originalIndex.length;i+=3){
 const ids=[originalIndex[i],originalIndex[i+1],originalIndex[i+2]];
 if(ids.some(id=>id>=count))throw Error('Alan index out of range');
 a.fromArray(pp,ids[0]*3);b.fromArray(pp,ids[1]*3).sub(a);c.fromArray(pp,ids[2]*3).sub(a);
 if(b.cross(c).lengthSq()<1e-14){removedDegenerate++;continue;}cleanIndex.push(...ids);
}
const indices=Uint16Array.from(cleanIndex),originalNormals=nn.slice(),face=[];
for(let i=0;i<count;i++)if(pp[i*3+1]>1.525&&pp[i*3+1]<1.755&&Math.abs(pp[i*3])<.088&&pp[i*3+2]>.025)face.push(i);
// Smooth UV-seam lighting from immutable source normals; preserve the silhouette.
for(const i of face){
 const p=point.fromArray(pp,i*3),average=new THREE.Vector3();
 for(const j of face){const d=p.distanceToSquared(new THREE.Vector3().fromArray(pp,j*3));if(d<.009**2)average.addScaledVector(new THREE.Vector3().fromArray(originalNormals,j*3),Math.exp(-d/(2*.004**2)));}
 if(average.lengthSq())new THREE.Vector3().fromArray(originalNormals,i*3).lerp(average.normalize(),.70).normalize().toArray(nn,i*3);
}
const maps={};let colorPixels,colorSize;
for(const key of ['color','normal','surface']){
 const size=key==='color'?1536:1024,canvas=createCanvas(size,size),ctx=canvas.getContext('2d');
 if(key==='surface'){
  const rough=await loadImage(path.join(out,'source/texture_roughness.png')),metal=await loadImage(path.join(out,'source/texture_metallic.png'));
  ctx.drawImage(rough,0,0,size,size);const roughPixels=ctx.getImageData(0,0,size,size).data;
  ctx.drawImage(metal,0,0,size,size);const metalPixels=ctx.getImageData(0,0,size,size).data,pixels=ctx.createImageData(size,size);
  for(let i=0;i<pixels.data.length;i+=4){pixels.data[i]=255;pixels.data[i+1]=roughPixels[i];pixels.data[i+2]=metalPixels[i];pixels.data[i+3]=255;}ctx.putImageData(pixels,0,0);
 }else{const image=await loadImage(path.join(out,'source/texture_'+(key==='color'?'diffuse':'normal')+'.png'));ctx.drawImage(image,0,0,size,size);}
 if(key==='color'){colorPixels=ctx.getImageData(0,0,size,size).data;colorSize=size;}
 const bytes=await canvas.encode('webp',key==='color'?95:93);fs.writeFileSync(path.join(out,key+'.webp'),bytes);maps[key]='data:image/webp;base64,'+bytes.toString('base64');
}
// Fit Alan's wider A pose and original limb lengths.
const joints=[['hips',-1,[0,.925,-.025]],['body',0,[0,1.10,-.025]],['head',1,[0,1.525,-.012]],
 ['armL',1,[-.18,1.46,-.050]],['elbowL',3,[-.37,1.22,-.04]],['handL',4,[-.505,1.025,-.015]],
 ['thighL',0,[-.098,.920,-.025]],['shinL',6,[-.103,.50,-.015]],['footL',7,[-.108,.095,.005]],
 ['armR',1,[.18,1.46,-.050]],['elbowR',9,[.37,1.22,-.04]],['handR',10,[.505,1.025,-.015]],
 ['thighR',0,[.098,.920,-.025]],['shinR',12,[.103,.50,-.015]],['footR',13,[.108,.095,.005]]];
const si=new Uint8Array(count*4),sw=new Uint8Array(count*4);let hairVertices=0;
const segment=(px,py,pz,ax,ay,az,bx,by,bz)=>{const dx=bx-ax,dy=by-ay,dz=bz-az,t=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy+(pz-az)*dz)/(dx*dx+dy*dy+dz*dz)));return Math.hypot(px-ax-t*dx,py-ay-t*dy,pz-az-t*dz);};
for(let i=0;i<count;i++){
 const x=pp[i*3],y=pp[i*3+1],ax=Math.abs(x),right=x>0,weights=new Map(),add=(id,w)=>weights.set(id,(weights.get(id)??0)+w);
 // Depth separates the jacket back/side from the sweater sleeves.
 // An XY-only test would pull the jacket along with the nearby forearm.
 const z=pp[i*3+2],armDistance=Math.min(segment(ax,y,z,.18,1.46,-.050,.37,1.22,-.04),segment(ax,y,z,.37,1.22,-.04,.505,1.025,-.015),segment(ax,y,z,.505,1.025,-.015,.581,.845,.0));
 const pixel=(Math.round(uu[i*2+1]*(colorSize-1))*colorSize+Math.round(uu[i*2]*(colorSize-1)))*4,r=colorPixels[pixel],green=colorPixels[pixel+1],blue=colorPixels[pixel+2];
 const hair=y>1.59&&ax<.15&&r<85&&green<85&&blue<85;
 if(hair)hairVertices++;
 const bodyDistance=Math.max(0,ax-(y>1.10?.18:.205));
 const arm=hair?0:smooth(-.09,.09,bodyDistance-armDistance)*smooth(.64,.72,y)*(1-smooth(1.50,1.55,y));
 if(arm>.0001){const along=(ax-.18)*.621-(y-1.46)*.784,elbow=smooth(.24,.37,along),hand=smooth(.49,.60,along),base=right?9:3;add(1,1-arm);add(base,arm*(1-elbow));add(base+1,arm*elbow*(1-hand));add(base+2,arm*elbow*hand);}
 else if(y<.97){const leg=1-smooth(.87,.97,y),knee=1-smooth(.44,.54,y),foot=1-smooth(.105,.19,y),side=smooth(-.040,.040,x);add(0,1-leg);for(const [base,s] of [[6,1-side],[12,side]]){add(base,leg*s*(1-knee));add(base+1,leg*s*knee*(1-foot));add(base+2,leg*s*knee*foot);}}
 else{const head=smooth(1.49,1.55,y),body=smooth(.945,1.10,y);add(0,(1-body)*(1-head));add(1,body*(1-head));add(2,head);}
 const list=[...weights].filter(([,w])=>w>0).sort((a,b)=>b[1]-a[1]).slice(0,4),sum=list.reduce((n,[,w])=>n+w,0);let total=0;
 list.forEach(([id,w],j)=>{si[i*4+j]=id;sw[i*4+j]=Math.round(w/sum*255);total+=sw[i*4+j]});sw[i*4]+=255-total;
}
const chunks=[];let packedBytes=0;
for(const array of [Int16Array.from(pp,v=>Math.round(v*12000)),Int8Array.from(nn,v=>Math.round(Math.max(-1,Math.min(1,v))*127)),Uint16Array.from(uu,v=>Math.round(Math.max(0,Math.min(1,v))*65535)),si,sw,indices]){
 const bytes=Buffer.from(array.buffer,array.byteOffset,array.byteLength);chunks.push(bytes);packedBytes+=bytes.length;const pad=(4-packedBytes%4)%4;if(pad){chunks.push(Buffer.alloc(pad));packedBytes+=pad;}
}
const asset={vertices:count,indexCount:indices.length,joints,mesh:Buffer.concat(chunks).toString('base64'),maps,armBindCorrection:true,restHandsInLap:true};
fs.writeFileSync(path.join(out,'alan-asset.json'),JSON.stringify(asset));
const metadata={characterId:'alan-108',characterName:'Алан',sourceArchive:'3fc6b086-71ce-4086-b203-a3bb2df2b336.zip',source:'source/base.obj',sourceSha256:createHash('sha256').update(source).digest('hex'),reference:'supplied OBJ and texture maps; no separate photo',sourceFormat:'OBJ',sourcePositionVertices:parsed.sourceVertices,objUvFlipped:true,sourceTriangles:originalIndex.length/3,triangles:indices.length/3,removedDegenerate,vertices:count,joints:joints.length,height,hairVertices,textureSizes:{color:1536,normal:1024,surface:1024},simplificationError:0,packedGeometryBytes:packedBytes,repairs:['fitted A-pose skeleton and normalized weights','3D sleeve/torso separation','hair follows torso/head','smooth facial seam normals','recessed broken source eye fragments','fitted eyes and blinking']};
fs.writeFileSync(path.join(out,'preparation.json'),JSON.stringify(metadata,null,2)+'\n');console.log(JSON.stringify(metadata,null,2));
