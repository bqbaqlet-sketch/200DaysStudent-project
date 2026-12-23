import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import * as THREE from 'three';
import {createCanvas,loadImage} from '@napi-rs/canvas';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),folder=path.join(root,'assets/items/backpack');
const source=fs.readFileSync(path.join(folder,'source/original.glb'));
const size=source.readUInt32LE(12),gltf=JSON.parse(source.subarray(20,20+size)),bin=source.subarray(28+size);
function read(id){
 const a=gltf.accessors[id],view=gltf.bufferViews[a.bufferView],Type={5126:Float32Array,5123:Uint16Array,5125:Uint32Array}[a.componentType],width={SCALAR:1,VEC2:2,VEC3:3}[a.type];
 if(!Type||!width||view.byteStride)throw Error('Unsupported backpack accessor');
 return new Type(bin.buffer,bin.byteOffset+(view.byteOffset||0)+(a.byteOffset||0),a.count*width);
}
const positions=[],normals=[],uv=[],indices=[],point=new THREE.Vector3(),normal=new THREE.Vector3();
function visit(index,parent){
 const node=gltf.nodes[index],local=node.matrix?new THREE.Matrix4().fromArray(node.matrix):new THREE.Matrix4().compose(new THREE.Vector3().fromArray(node.translation||[0,0,0]),new THREE.Quaternion().fromArray(node.rotation||[0,0,0,1]),new THREE.Vector3().fromArray(node.scale||[1,1,1]));
 const world=parent.clone().multiply(local),normalMatrix=new THREE.Matrix3().getNormalMatrix(world);
 if(node.mesh!==undefined)for(const primitive of gltf.meshes[node.mesh].primitives){
  const p=read(primitive.attributes.POSITION),n=read(primitive.attributes.NORMAL),t=read(primitive.attributes.TEXCOORD_0),offset=positions.length/3;
  for(let i=0;i<p.length;i+=3){point.fromArray(p,i).applyMatrix4(world);positions.push(point.x,point.y,point.z);normal.fromArray(n,i).applyMatrix3(normalMatrix).normalize();normals.push(normal.x,normal.y,normal.z);}
  uv.push(...t);for(const i of read(primitive.indices))indices.push(i+offset);
 }
 for(const child of node.children||[])visit(child,world);
}
for(const node of gltf.scenes[gltf.scene||0].nodes)visit(node,new THREE.Matrix4());
const bounds=new THREE.Box3();for(let i=0;i<positions.length;i+=3)bounds.expandByPoint(point.fromArray(positions,i));
const sourceSize=bounds.getSize(new THREE.Vector3()),height=.44,scale=height/sourceSize.y,cx=(bounds.min.x+bounds.max.x)/2,cz=(bounds.min.z+bounds.max.z)/2;
for(let i=0;i<positions.length;i+=3){positions[i]=(positions[i]-cx)*scale;positions[i+1]=(positions[i+1]-bounds.min.y)*scale;positions[i+2]=(positions[i+2]-cz)*scale;}
const imageSource=gltf.images[0],view=gltf.bufferViews[imageSource.bufferView],image=await loadImage(bin.subarray(view.byteOffset||0,(view.byteOffset||0)+view.byteLength));
const canvas=createCanvas(1024,1024);canvas.getContext('2d').drawImage(image,0,0,1024,1024);const color=await canvas.encode('webp',96);fs.writeFileSync(path.join(folder,'color.webp'),color);
const arrays=[Int16Array.from(positions,v=>Math.round(v*12000)),Int8Array.from(normals,v=>Math.round(v*127)),Uint16Array.from(uv,v=>Math.round(Math.max(0,Math.min(1,v))*65535)),Uint16Array.from(indices)];
const chunks=[];let length=0;for(const array of arrays){const bytes=Buffer.from(array.buffer,array.byteOffset,array.byteLength);chunks.push(bytes);length+=bytes.length;const pad=(4-length%4)%4;if(pad){chunks.push(Buffer.alloc(pad));length+=pad;}}
const shellIndexCount=gltf.meshes[gltf.nodes.find(node=>node.name==='Pepe_Backpack').mesh].primitives.reduce((n,p)=>n+gltf.accessors[p.indices].count,0);
const asset={vertices:positions.length/3,indexCount:indices.length,shellIndexCount,height,width:sourceSize.x*scale,depth:sourceSize.z*scale,mesh:Buffer.concat(chunks).toString('base64'),color:'data:image/webp;base64,'+color.toString('base64')};
fs.writeFileSync(path.join(folder,'backpack-asset.json'),JSON.stringify(asset));
const report={sourceArchive:'pepe-backpack-roblox-ugc.zip',sourceSha256:createHash('sha256').update(source).digest('hex'),vertices:asset.vertices,triangles:indices.length/3,dimensions:[asset.width,height,asset.depth],sourceNodes:gltf.nodes.map(n=>n.name),sourceTransformsApplied:true,textureSize:1024};
fs.writeFileSync(path.join(folder,'preparation.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
