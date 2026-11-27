const fs=require('node:fs'),path=require('node:path'),THREE=require('three'),{createCanvas,loadImage}=require('@napi-rs/canvas');
(async()=>{
 const folder=path.resolve(__dirname,'../assets/characters/bogdan'),asset=JSON.parse(fs.readFileSync(path.join(folder,'bogdan-asset.json'))),bytes=Buffer.from(asset.mesh,'base64');let offset=0;
 const read=(Type,count)=>{const a=new Type(bytes.buffer,bytes.byteOffset+offset,count);offset=Math.ceil((offset+a.byteLength)/4)*4;return a;};
 read(Int16Array,asset.vertices*3);const normals=Float32Array.from(read(Int8Array,asset.vertices*3),n=>n/127),uv=Float32Array.from(read(Uint16Array,asset.vertices*2),n=>n/65535);read(Uint8Array,asset.vertices*4);read(Uint8Array,asset.vertices*4);const indices=read(Uint16Array,asset.indexCount);
 // Fit against the original skin surface before the preparation step recesses
 // broken eyelash fragments. This avoids raising the whole eye patch into a
 // flat plane between forehead and cheek.
 const source=fs.readFileSync(path.join(folder,'source/original.glb')),jsonBytes=source.readUInt32LE(12),gltf=JSON.parse(source.subarray(20,20+jsonBytes)),bin=source.subarray(28+jsonBytes),accessor=gltf.accessors[0],view=gltf.bufferViews[accessor.bufferView];
 const raw=new Float32Array(bin.buffer,bin.byteOffset+(view.byteOffset||0)+(accessor.byteOffset||0),accessor.count*3),scale=1.82/(accessor.max[1]-accessor.min[1]),centerX=(accessor.min[0]+accessor.max[0])/2;
 const positions=Float32Array.from(raw,(v,i)=>i%3===0?(v-centerX)*scale:i%3===1?(v-accessor.min[1])*scale:v*scale);
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setIndex(Array.from(indices));
 const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide})),ray=new THREE.Raycaster();mesh.updateMatrixWorld();
 const cast=(x,y)=>{ray.set(new THREE.Vector3(x,y,.4),new THREE.Vector3(0,0,-1));return ray.intersectObject(mesh)[0];};
 const hitAt=(x,y)=>{
  const hit=cast(x,y);if(hit)return hit;
  for(const radius of [.0005,.001,.002,.003,.004,.006,.008])for(let i=0;i<8;i++){const a=i*Math.PI/4,h=cast(x+Math.cos(a)*radius,y+Math.sin(a)*radius);if(h)return h;}
  throw Error('Missing Bogdan face at '+[x,y]);
 };
 const profile={columns:48,rows:48,halfWidth:.027,halfHeight:.019,eyeWidth:.0155,upper:.0045,lower:.0033,irisRadius:.0053,pupilRadius:.0022,centers:[[-.043,1.661,0],[.043,1.661,0]],depths:[],normals:[],skinTop:[],skinBottom:[],skinSurface:[]};
 const image=await loadImage(Buffer.from(asset.maps.color.split(',')[1],'base64')),canvas=createCanvas(image.width,image.height),ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);const pixels=ctx.getImageData(0,0,image.width,image.height).data;
 const colorAt=hit=>{const x=Math.round(hit.uv.x*(image.width-1)),y=Math.round(hit.uv.y*(image.height-1)),i=(y*image.width+x)*4;return [pixels[i]/255,pixels[i+1]/255,pixels[i+2]/255];};
 const smooth=THREE.MathUtils.smoothstep,mix=THREE.MathUtils.lerp;
 for(const center of profile.centers){
  center[2]=hitAt(center[0],center[1]).point.z+.001;
  const top=[],bottom=[];
  const median=colors=>[0,1,2].map(k=>colors.map(c=>c[k]).sort((a,b)=>a-b)[Math.floor(colors.length/2)]);
  // Forehead/cheek skin, excluding stray hair and the old generated makeup.
  // A broad sample prevents a single dark texel becoming a vertical streak.
  const skinSample=dy=>{
   const samples=[];for(const dx of [-.010,-.005,0,.005,.010])for(const oy of [-.002,0,.002])samples.push(colorAt(hitAt(center[0]+dx,center[1]+dy+oy)));
   const skin=samples.filter(c=>c[0]>.55&&c[1]>.38&&c[2]>.32);return median(skin.length?skin:samples);
  };
  const lowerSkin=skinSample(-.025);let upperSkin=skinSample(.035);
  // His fringe covers the upper-right sample. Use nearby cheek skin instead
  // of stretching the hair colour across the eyelid.
  if(upperSkin[0]<.55||upperSkin[1]<.38||upperSkin[2]<.32)upperSkin=lowerSkin;
  for(let i=0;i<=profile.columns;i++){top.push(upperSkin);bottom.push(lowerSkin);}
  profile.skinTop.push(top);profile.skinBottom.push(bottom);
  const depths=[],eyeNormals=[],surface=[];
  for(let j=0;j<=profile.rows;j++)for(let i=0;i<=profile.columns;i++){
   const x=(i/profile.columns*2-1)*profile.halfWidth,y=(j/profile.rows*2-1)*profile.halfHeight,hit=hitAt(center[0]+x,center[1]+y),color=colorAt(hit);
   const erase=1-smooth(Math.hypot(x/.028,(y+.001)/.018),.95,1.22);
   const blend=THREE.MathUtils.clamp((y+.020)/.0335,0,1);
   surface.push(...color.map((v,k)=>mix(v,mix(bottom[i][k],top[i][k],blend),erase)));
   depths.push(hit.point.z+.0012);
   const ids=[hit.face.a,hit.face.b,hit.face.c],vertices=ids.map(id=>new THREE.Vector3().fromBufferAttribute(geometry.attributes.position,id)),bary=THREE.Triangle.getBarycoord(hit.point,...vertices,new THREE.Vector3()),normal=new THREE.Vector3();
   ids.forEach((id,k)=>normal.addScaledVector(new THREE.Vector3().fromBufferAttribute(geometry.attributes.normal,id),bary.getComponent(k)));eyeNormals.push(...normal.normalize().toArray());
  }
  // Smooth the small source facets while retaining the natural socket depth.
  const sampled=depths.slice(),stride=profile.columns+1;
  for(let j=0;j<=profile.rows;j++)for(let i=0;i<=profile.columns;i++){
   let sum=0,total=0;for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){
    const x=Math.max(0,Math.min(profile.columns,i+dx)),y=Math.max(0,Math.min(profile.rows,j+dy)),weight=Math.exp(-(dx*dx+dy*dy)/5);sum+=sampled[y*stride+x]*weight;total+=weight;
   }depths[j*stride+i]=sum/total;
  }
  // Retain the surrounding skin's lighting; normals derived from socket
  // depth would turn the edge of a thin overlay into a bright raised rim.
  const sampledNormals=eyeNormals.slice();
  for(let j=1;j<profile.rows;j++)for(let i=1;i<profile.columns;i++){
   const k=j*stride+i,normal=new THREE.Vector3();
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)normal.add(new THREE.Vector3().fromArray(sampledNormals,((j+dy)*stride+i+dx)*3));normal.normalize().toArray(eyeNormals,k*3);
  }
  profile.depths.push(depths);profile.normals.push(eyeNormals);profile.skinSurface.push(surface);
 }
 fs.writeFileSync(path.join(folder,'eye-profile.json'),JSON.stringify(profile));console.log(JSON.stringify({centers:profile.centers,reference:'source/original.glb',eyeWidth:profile.eyeWidth*2,iris:'dark brown'}));
})().catch(e=>{console.error(e);process.exitCode=1});
