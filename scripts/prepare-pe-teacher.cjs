const fs=require('node:fs'),path=require('node:path'),THREE=require('three');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const folder=path.resolve(__dirname,'../assets/characters/pe-teacher');
const widths={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
const types={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array};
const encode=array=>Buffer.from(array.buffer,array.byteOffset,array.byteLength).toString('base64');
const decode=value=>new Float32Array(Uint8Array.from(Buffer.from(value,'base64')).buffer);

async function prepare(){
 const file=fs.readFileSync(path.join(folder,'source/original.glb'));
 const jsonSize=file.readUInt32LE(12),g=JSON.parse(file.subarray(20,20+jsonSize)),bin=file.subarray(28+jsonSize);
 const viewBytes=index=>{
  const {byteOffset=0,byteLength}=g.bufferViews[index];
  return bin.subarray(byteOffset,byteOffset+byteLength);
 };
 function access(index){
  const a=g.accessors[index],view=g.bufferViews[a.bufferView],Type=types[a.componentType],width=widths[a.type];
  if(view.byteStride&&view.byteStride!==width*Type.BYTES_PER_ELEMENT)throw Error('Unexpected interleaved data');
  return new Type(bin.buffer,bin.byteOffset+(view.byteOffset??0)+(a.byteOffset??0),a.count*width);
 }
 const primitive=g.meshes[0].primitives[0],attributes=primitive.attributes;
 const positions=access(attributes.POSITION),normals=access(attributes.NORMAL),uvs=access(attributes.TEXCOORD_0),indices=access(primitive.indices);
 const count=positions.length/3,indicesOfJoints=new Uint8Array(count*4),weights=new Uint8Array(count*4);
 const inJoints=[access(attributes.JOINTS_0),access(attributes.JOINTS_1)];
 const inWeights=[access(attributes.WEIGHTS_0),access(attributes.WEIGHTS_1)];
 for(let i=0;i<count*4;i+=4){
  const influences=[];
  for(let part=0;part<2;part++)for(let j=i;j<i+4;j++)influences.push([inJoints[part][j],inWeights[part][j]]);
  const top=influences.sort((a,b)=>b[1]-a[1]).slice(0,4);
  const sum=top.reduce((sum,[,w])=>sum+w,0);
  if(sum<=0)throw Error('Vertex without skin weights');
  let total=0;
  top.forEach(([joint,w],k)=>{indicesOfJoints[i+k]=joint;weights[i+k]=Math.round(w/sum*255);total+=weights[i+k];});
  weights[i]+=255-total;
 }
 const material=g.materials[primitive.material],pbr=material.pbrMetallicRoughness,maps={};
 for(const [name,index]of Object.entries({color:pbr.baseColorTexture.index,normal:material.normalTexture.index,surface:pbr.metallicRoughnessTexture.index})){
  const image=await loadImage(viewBytes(g.images[g.textures[index].source].bufferView));
  const size=name==='color'?1280:768,canvas=createCanvas(size,size);
  canvas.getContext('2d').drawImage(image,0,0,size,size);
  maps[name]='data:image/webp;base64,'+(await canvas.encode('webp',92)).toString('base64');
 }
 const chunks=[],saturate=n=>Math.max(0,Math.min(1,n));
 for(const array of [Int16Array.from(positions,n=>Math.round(n*12000)),Int8Array.from(normals,n=>Math.round(Math.max(-1,Math.min(1,n))*127)),
  Uint16Array.from(uvs,n=>Math.round(saturate(n)*65535)),indicesOfJoints,weights,Uint16Array.from(indices)]){
  const bytes=Buffer.from(array.buffer,array.byteOffset,array.byteLength);
  chunks.push(bytes,Buffer.alloc((4-bytes.length%4)%4));
 }
 const idle=g.animations[0],duration=Math.max(...idle.samplers.map(s=>access(s.input).at(-1)));
 function track(node,path,times,values){
  const width=path==='rotation'?4:3;
  const constant=values.every((n,i)=>Math.abs(n-values[i%width])<1e-6);
  if(constant)return {node,path,times:encode(times.subarray(0,1)),values:encode(values.subarray(0,width))};
  return {node,path,times:encode(times),values:encode(values)};
 }
 const idleTracks=idle.channels.map(({target,sampler})=>{
  const source=idle.samplers[sampler],times=access(source.input),values=access(source.output);
  const width=target.path==='rotation'?4:3,at=Array.from(times.keys()).filter(i=>i%2===0||i===times.length-1);
  return track(target.node,target.path,Float32Array.from(at,i=>times[i]),Float32Array.from(at.flatMap(i=>Array.from(values.subarray(i*width,(i+1)*width)))));
 });
 const donor=JSON.parse(fs.readFileSync(path.join(folder,'../medvedev/medvedev-asset.json'),'utf8'));
 const walk=donor.animations.find(clip=>clip.name==='Medvedev_Walk_Source');
 const targetNodes=new Map(g.nodes.map((node,index)=>[node.name,index]));
 const hip=g.nodes[targetNodes.get('Hips')].translation,donorHip=donor.nodes.find(n=>n.name==='Hips').translation,ratio=hip[1]/donorHip[1];
 const walkTracks=walk.tracks.flatMap(({node,path,times,values})=>{
  const source=donor.nodes[node],target=targetNodes.get(source.name);
  if(target===undefined)return [];
  const dest=g.nodes[target],keys=decode(times),samples=decode(values);
  if(path==='rotation'){
   const rest=new THREE.Quaternion().fromArray(source.rotation??[0,0,0,1]).invert();
   const bind=new THREE.Quaternion().fromArray(dest.rotation??[0,0,0,1]),q=new THREE.Quaternion();
   for(let i=0;i<samples.length;i+=4)q.fromArray(samples,i).multiply(rest).multiply(bind).normalize().toArray(samples,i);
  }else if(path==='translation'&&source.name==='Hips'){
   const startZ=samples[2],stride=samples.at(-1)-startZ;
   for(let i=0;i<keys.length;i++){
    samples[i*3]=hip[0]+(samples[i*3]-donorHip[0])*ratio;
    samples[i*3+1]=hip[1]+(samples[i*3+1]-donorHip[1])*ratio;
    samples[i*3+2]=hip[2]+(samples[i*3+2]-startZ-stride*keys[i]/walk.duration)*ratio;
   }
  }else return [];
  return track(target,path,keys,samples);
 });
 const asset={vertices:count,indexCount:indices.length,mesh:Buffer.concat(chunks).toString('base64'),maps,nodes:g.nodes,roots:g.scenes[g.scene??0].nodes,
  skin:g.skins[0].joints,inverseBind:encode(access(g.skins[0].inverseBindMatrices)),stride:donor.stride*ratio,
  idle:{duration,tracks:idleTracks},walk:{duration:walk.duration,tracks:walkTracks}};
 fs.writeFileSync(path.join(folder,'pe-teacher-asset.json'),JSON.stringify(asset)+'\n');
 console.log(`${count} vertices, ${indices.length/3} triangles, ${asset.skin.length} bones`);
}

prepare().catch(error=>{console.error(error);process.exitCode=1;});
