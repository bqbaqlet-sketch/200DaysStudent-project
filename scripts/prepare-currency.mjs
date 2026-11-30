import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import * as THREE from 'three';
import {createCanvas,loadImage} from '@napi-rs/canvas';
const require=createRequire(import.meta.url),root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),folder=path.join(root,'assets/items/currency'),source=path.join(folder,'source');
const library={...THREE};vm.runInNewContext(fs.readFileSync(require.resolve('three/examples/js/loaders/OBJLoader.js'),'utf8'),{THREE:library,console});
const bytes=fs.readFileSync(path.join(source,'base.obj')),object=new library.OBJLoader().parse(bytes.toString()),parts=[];object.updateMatrixWorld(true);object.traverse(o=>{if(o.isMesh)parts.push(o);});
const initial=new THREE.Box3().setFromObject(object),extent=initial.getSize(new THREE.Vector3()),thin=['x','y','z'].reduce((a,b)=>extent[a]<extent[b]?a:b),rotation=new THREE.Matrix4();
if(thin==='z')rotation.makeRotationX(-Math.PI/2);else if(thin==='x')rotation.makeRotationZ(Math.PI/2);
const positions=[],normals=[],uv=[],indices=[],point=new THREE.Vector3(),normal=new THREE.Vector3(),bounds=new THREE.Box3();
for(const part of parts){const matrix=rotation.clone().multiply(part.matrixWorld),nm=new THREE.Matrix3().getNormalMatrix(matrix),geometry=part.geometry;
 for(let i=0;i<geometry.attributes.position.count;i++){
  point.fromBufferAttribute(geometry.attributes.position,i).applyMatrix4(matrix);positions.push(...point.toArray());bounds.expandByPoint(point);
  normal.fromBufferAttribute(geometry.attributes.normal,i).applyMatrix3(nm).normalize();normals.push(...normal.toArray());uv.push(geometry.attributes.uv.getX(i),1-geometry.attributes.uv.getY(i));indices.push(indices.length);
 }
}
const dimensions=bounds.getSize(new THREE.Vector3()),scale=.28/Math.max(dimensions.x,dimensions.z),cx=(bounds.min.x+bounds.max.x)/2,cz=(bounds.min.z+bounds.max.z)/2;
for(let i=0;i<positions.length;i+=3){positions[i]=(positions[i]-cx)*scale;positions[i+1]=(positions[i+1]-bounds.min.y)*scale;positions[i+2]=(positions[i+2]-cz)*scale;}
if(indices.length>65535)throw Error('Currency mesh requires a larger index format');
const maps={};
for(const [key,file,size]of [['color','texture_diffuse.png',1536],['normal','texture_normal.png',768],['surface','texture_pbr.png',768]]){const image=await loadImage(path.join(source,file)),canvas=createCanvas(size,size);canvas.getContext('2d').drawImage(image,0,0,size,size);const encoded=await canvas.encode('webp',key==='color'?95:90);fs.writeFileSync(path.join(folder,key+'.webp'),encoded);maps[key]='data:image/webp;base64,'+encoded.toString('base64');}
const arrays=[Int16Array.from(positions,v=>Math.round(v*12000)),Int8Array.from(normals,v=>Math.round(v*127)),Uint16Array.from(uv,v=>Math.round(THREE.MathUtils.clamp(v,0,1)*65535)),Uint16Array.from(indices)],chunks=[];
for(const array of arrays){const buffer=Buffer.from(array.buffer);chunks.push(buffer);if(buffer.length%4)chunks.push(Buffer.alloc(4-buffer.length%4));}
const asset={vertices:indices.length,indexCount:indices.length,mesh:Buffer.concat(chunks).toString('base64'),maps,dimensions:dimensions.toArray().map(v=>v*scale)};
fs.writeFileSync(path.join(folder,'currency-asset.json'),JSON.stringify(asset));
const report={sourceArchive:'e46ea0b2-f27e-4e7c-a2a5-68123426f00d.zip',sourceSha256:createHash('sha256').update(bytes).digest('hex'),vertices:asset.vertices,triangles:indices.length/3,dimensions:asset.dimensions,faceUpAxis:thin,textureColorSize:1536,denomination:100};
fs.writeFileSync(path.join(folder,'preparation.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
