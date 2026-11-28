const fs=require('node:fs'),path=require('node:path'),THREE=require('three');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const {MeshoptSimplifier}=require('meshoptimizer');

const files=[
 ['suit','1f7b8a16a6ea4da49082b4eee85d647b.glb',1.74,0],
 ['happy','happy_student_with_backpack.glb',1.73,0],
 ['cheerful','cheerful_student_with_backpack.glb',1.76,0],
 ['smiling','smiling_student_with_backpack.glb',1.69,0],
 ['hoodie','ufpr_student_portrait_in_green_hoodie.glb',1.78,0],
 ['focused','focused_student.glb',1.75,0],
];
const input=process.argv[2];
if(!input)throw Error('Usage: node scripts/prepare-campus-crowd.cjs <folder with the six GLB files>');
const folder=path.resolve(__dirname,'../assets/characters/campus-crowd');
const types={5120:['getInt8',1,127],5121:['getUint8',1,255],5122:['getInt16',2,32767],5123:['getUint16',2,65535],5125:['getUint32',4,4294967295],5126:['getFloat32',4,1]};
const width={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
const b64=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64');
const quantize=(n,m)=>Math.round(Math.max(-1,Math.min(1,n))*m);
const up=new THREE.Vector3(0,1,0);

async function prepare(id,filename,height,yaw){
 const file=fs.readFileSync(path.join(input,filename)),length=file.readUInt32LE(12);
 const gltf=JSON.parse(file.subarray(20,20+length)),bin=file.subarray(28+length);
 const data=new DataView(bin.buffer,bin.byteOffset,bin.byteLength);
 async function loadTexture(index){
  const view=gltf.bufferViews[gltf.images[index].bufferView],start=view.byteOffset??0;
  return loadImage(bin.subarray(start,start+view.byteLength));
 }
 function accessor(id){
  const a=gltf.accessors[id],v=gltf.bufferViews[a.bufferView],n=width[a.type];
  const [method,size,scale]=types[a.componentType],stride=v.byteStride??n*size,start=(v.byteOffset??0)+(a.byteOffset??0);
  return (i,k=0)=>a.normalized?Math.max(-1,data[method](start+i*stride+k*size,true)/scale):data[method](start+i*stride+k*size,true);
 }
 const position=new THREE.Vector3(),normal=new THREE.Vector3(),bounds=new THREE.Box3(),parts=[];
 function visit(index,parent){
  const n=gltf.nodes[index];
  const transform=n.matrix?new THREE.Matrix4().fromArray(n.matrix):new THREE.Matrix4().compose(
   new THREE.Vector3(...(n.translation??[0,0,0])),new THREE.Quaternion(...(n.rotation??[0,0,0,1])),new THREE.Vector3(...(n.scale??[1,1,1])));
  transform.premultiply(parent);
  if(n.mesh!==undefined)for(const primitive of gltf.meshes[n.mesh].primitives){
   const {POSITION,NORMAL,TEXCOORD_0}=primitive.attributes,vertices=gltf.accessors[POSITION].count;
   const p=accessor(POSITION),normalAt=accessor(NORMAL),uv=accessor(TEXCOORD_0??POSITION);
   const material=gltf.materials[primitive.material],pbr=material.pbrMetallicRoughness??{};
   const uvTransform=pbr.baseColorTexture?.extensions?.KHR_texture_transform??{};
   const [u0,v0]=uvTransform.offset??[0,0],[su,sv]=uvTransform.scale??[1,1];
   const normals=new THREE.Matrix3().getNormalMatrix(transform);
   const points=new Float32Array(vertices*3),attrs=new Float32Array(vertices*5);
   for(let i=0;i<vertices;i++){
    position.set(p(i,0),p(i,1),p(i,2)).applyMatrix4(transform).applyAxisAngle(up,yaw);
    normal.set(normalAt(i,0),normalAt(i,1),normalAt(i,2)).applyMatrix3(normals).normalize().applyAxisAngle(up,yaw);
    bounds.expandByPoint(position);position.toArray(points,i*3);normal.toArray(attrs,i*5);
    if(TEXCOORD_0!==undefined){attrs[i*5+3]=u0+uv(i,0)*su;attrs[i*5+4]=v0+uv(i,1)*sv;}
   }
   const readIndex=accessor(primitive.indices),indices=Uint32Array.from({length:gltf.accessors[primitive.indices].count},(_,i)=>readIndex(i));
   if(transform.determinant()<0)for(let i=0;i<indices.length;i+=3)[indices[i+1],indices[i+2]]=[indices[i+2],indices[i+1]];
   parts.push({points,attrs,indices,material,pbr});
  }
  for(const child of n.children??[])visit(child,transform);
 }
 for(const root of gltf.scenes[gltf.scene??0].nodes)visit(root,new THREE.Matrix4());
 const middle=bounds.getCenter(new THREE.Vector3()),scale=height/(bounds.max.y-bounds.min.y);
 // Sketchfab splits a single surface into several 16-bit meshes. Simplify
 // them together so vertices at those cuts still share the same edges.
 if(id!=='suit'){
  if(parts.some(part=>part.material!==parts[0].material))throw Error('Expected one material for '+filename);
  const vertices=parts.reduce((sum,part)=>sum+part.points.length/3,0);
  const points=new Float32Array(vertices*3),attrs=new Float32Array(vertices*5);
  const indices=new Uint32Array(parts.reduce((sum,part)=>sum+part.indices.length,0));
  const sameVertex=new Map();
  let count=0,written=0;
  for(const part of parts){
   const remap=new Uint32Array(part.points.length/3);
   for(let i=0;i<remap.length;i++){
    const xyz=part.points.subarray(i*3,i*3+3),a=part.attrs.subarray(i*5,i*5+5);
    const key=[...xyz,...a].map(value=>Math.round(value*1e6)).join(',');
    let index=sameVertex.get(key);
    if(index===undefined){
     index=count++;sameVertex.set(key,index);
     points.set(xyz,index*3);attrs.set(a,index*5);
    }
    remap[i]=index;
   }
   for(const index of part.indices)indices[written++]=remap[index];
  }
  const {material,pbr}=parts[0];
  parts.splice(0,parts.length,{points:points.subarray(0,count*3),attrs:attrs.subarray(0,count*5),indices,material,pbr});
 }
 const byTexture=new Map(),imageIds=new Map();
 function getBucket(part){
  const {material,pbr}=part,texture=pbr.baseColorTexture?.index;
  const image=texture===undefined?null:gltf.textures[texture].source;
  const opacity=pbr.baseColorFactor?.[3]??1,alpha=material.alphaMode==='BLEND'&&image===null?opacity:1;
  const cutout=material.alphaMode==='BLEND'&&image!==null,doubleSided=!!material.doubleSided;
  const key=JSON.stringify([image,alpha,cutout,doubleSided]);
  if(!byTexture.has(key))byTexture.set(key,{image,alpha,cutout,doubleSided,entries:[]});
  return byTexture.get(key);
 }
 const total=parts.reduce((sum,part)=>sum+part.indices.length/3,0),target=id==='suit'?5600:21000;
 for(const part of parts){
  const {points,attrs,indices,pbr}=part,color=(pbr.baseColorFactor??[1,1,1]).slice(0,3).map(n=>quantize(n,255));
  for(let i=0;i<points.length;i+=3){
   points[i]=(points[i]-middle.x)*scale;points[i+1]=(points[i+1]-bounds.min.y)*scale;points[i+2]=(points[i+2]-middle.z)*scale;
  }
  const desired=Math.min(indices.length,Math.max(105,Math.round(indices.length/3/total*target)*3));
  // Keep the original UV islands on the scans. In particular, do not allow a
  // collapse to move a triangle onto a different part of the texture atlas.
  const [simplified]=MeshoptSimplifier.simplifyWithAttributes(indices,points,3,attrs,5,[.30,.30,.30,1.8,1.8],null,desired,.016,['Regularize','LockBorder']);
  const [remap,count]=MeshoptSimplifier.compactMesh(simplified),pos=new Int16Array(count*3),nor=new Int8Array(count*3),uv=new Uint16Array(count*2),rgb=new Uint8Array(count*3);
  for(let old=0;old<remap.length;old++){
   const dest=remap[old];if(dest===0xffffffff)continue;
   for(let j=0;j<3;j++){
    pos[dest*3+j]=Math.round(points[old*3+j]*12000);
    nor[dest*3+j]=quantize(attrs[old*5+j],127);
   }
   rgb.set(color,dest*3);
   for(let j=0;j<2;j++)uv[dest*2+j]=Math.round(Math.max(0,Math.min(1,attrs[old*5+3+j]))*65535);
  }
  const bucket=getBucket(part);
  bucket.entries.push({pos,nor,uv,rgb,indices:Uint16Array.from(simplified),count});
 }
 const maps=[],meshes=[];
 for(const {image,alpha,cutout,doubleSided,entries}of byTexture.values()){
  const vertices=entries.reduce((s,p)=>s+p.count,0);
  if(vertices>=65536)throw Error(filename+' exceeds vertex budget');
  const pos=new Int16Array(vertices*3),nor=new Int8Array(vertices*3),uv=new Uint16Array(vertices*2),rgb=new Uint8Array(vertices*3);
  const indices=new Uint16Array(entries.reduce((s,p)=>s+p.indices.length,0));
  let v=0,i=0;
  for(const part of entries){
   pos.set(part.pos,v*3);nor.set(part.nor,v*3);uv.set(part.uv,v*2);
   rgb.set(part.rgb,v*3);
   for(const index of part.indices)indices[i++]=index+v;
   v+=part.count;
  }
  if(image!==null&&!imageIds.has(image)){
   const source=await loadTexture(image),limit=id==='suit'?1280:2048,factor=Math.min(1,limit/Math.max(source.width,source.height));
   const canvas=createCanvas(Math.round(source.width*factor),Math.round(source.height*factor));
   canvas.getContext('2d').drawImage(source,0,0,canvas.width,canvas.height);
   imageIds.set(image,maps.length);maps.push('data:image/webp;base64,'+(await canvas.encode('webp',94)).toString('base64'));
  }
  meshes.push({vertices,map:imageIds.get(image)??null,alpha,cutout,doubleSided,position:b64(pos),normal:b64(nor),uv:b64(uv),color:b64(rgb),indices:b64(indices)});
 }
 const {title,author,license,source}=gltf.asset.extras;
 return {id,height,credit:{title,author,license,source},sourceTriangles:total,triangles:meshes.reduce((sum,m)=>sum+Buffer.from(m.indices,'base64').length/6,0),maps,meshes};
}

(async()=>{
 await MeshoptSimplifier.ready;fs.mkdirSync(folder,{recursive:true});
 const output=[];
 for(const spec of files){
  const asset=await prepare(...spec);output.push(asset);
  console.log(asset.id,asset.sourceTriangles,'→',asset.triangles,'triangles');
 }
 fs.writeFileSync(path.join(folder,'crowd-assets.json'),JSON.stringify(output)+'\n');
})().catch(error=>{console.error(error);process.exitCode=1;});
