const fs=require('fs'),path=require('path'),THREE=require('three'),{createCanvas,loadImage}=require('@napi-rs/canvas');
(async()=>{
 const folder=path.resolve(__dirname,'../assets/characters/ksyusha'),file=path.join(folder,'ksyusha-asset.json'),asset=JSON.parse(fs.readFileSync(file)),bytes=Buffer.from(asset.mesh,'base64');let offset=0;
 const read=(Type,count)=>{const a=new Type(bytes.buffer,bytes.byteOffset+offset,count);offset=Math.ceil((offset+a.byteLength)/4)*4;return a;};
 const packed=read(Int16Array,asset.vertices*3),positions=Float32Array.from(packed,n=>n/12000),normals=read(Int8Array,asset.vertices*3),uv=Float32Array.from(read(Uint16Array,asset.vertices*2),n=>n/65535);read(Uint8Array,asset.vertices*4);read(Uint8Array,asset.vertices*4);const indices=read(Uint16Array,asset.indexCount);
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('normal',new THREE.Float32BufferAttribute(Float32Array.from(normals,n=>n/127),3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));const face=[];for(let k=0;k<indices.length;k+=3){const tri=[indices[k],indices[k+1],indices[k+2]];if(tri.every(i=>uv[i*2]<.90)&&tri.some(i=>positions[i*3+1]>1.50&&positions[i*3+1]<1.62&&Math.abs(positions[i*3])<.095&&positions[i*3+2]>.02))face.push(...tri);}geometry.setIndex(face);
 const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide})),ray=new THREE.Raycaster();mesh.updateMatrixWorld();
 const cast=(x,y)=>{ray.set(new THREE.Vector3(x,y,.4),new THREE.Vector3(0,0,-1));return ray.intersectObject(mesh)[0];};
 const hitAt=(x,y)=>{
  // The source has a malformed duplicate over the left eyebrow. Reconstruct
  // this small area from the intact right side while retaining the source skin.
  if(x<-.001)return hitAt(-x,y);
  const direct=cast(x,y);if(direct)return direct;
  // The low-poly source has small uncovered areas beneath the fringe. Sample
  // the closest neighbouring skin rather than fitting a lid to a hair strand.
  for(const radius of [.0005,.001,.002,.003,.004,.006,.008])for(let side=0;side<8;side++){
   const a=side*Math.PI/4,hit=cast(x+Math.cos(a)*radius,y+Math.sin(a)*radius);if(hit)return hit;
  }
  throw Error('Missing Ksyusha face at '+[x,y]);
 };
 const profile={columns:48,rows:48,halfWidth:.033,halfHeight:.045,eyeWidth:.0155,upper:.0065,lower:.0040,irisRadius:.0055,pupilRadius:.0018,centers:[[-.035,1.542,0],[.035,1.542,0]],depths:[],normals:[],skinTop:[],skinBottom:[],skinSurface:[]};
 geometry.attributes.position.copyArray(positions);geometry.attributes.position.needsUpdate=true;geometry.attributes.normal.copyArray(Float32Array.from(normals,n=>n/127));
 const image=await loadImage(Buffer.from(asset.maps.color.split(',')[1],'base64')),canvas=createCanvas(image.width,image.height),g=canvas.getContext('2d');g.drawImage(image,0,0);const pixels=g.getImageData(0,0,image.width,image.height).data;
 const colorAt=(x,y)=>{const hit=hitAt(x,y),xx=Math.round(hit.uv.x*(image.width-1)),yy=Math.round(hit.uv.y*(image.height-1)),i=(yy*image.width+xx)*4;return [pixels[i]/255,pixels[i+1]/255,pixels[i+2]/255];};
 for(const center of profile.centers){
  center[2]=hitAt(center[0],center[1]).point.z+.001;
  profile.skinTop.push(Array.from({length:profile.columns+1},(_,i)=>colorAt(center[0]+(i/profile.columns*2-1)*profile.halfWidth,center[1]+.015)));
  profile.skinBottom.push(Array.from({length:profile.columns+1},(_,i)=>colorAt(center[0]+(i/profile.columns*2-1)*profile.halfWidth,center[1]-.024)));
  const depths=[],eyeNormals=[],surface=[];for(let j=0;j<=profile.rows;j++)for(let i=0;i<=profile.columns;i++){
   const u=i/profile.columns*2-1,v=j/profile.rows*2-1,hit=hitAt(center[0]+u*profile.halfWidth,center[1]+v*profile.halfHeight);depths.push(hit.point.z+.0008);const pixel=(Math.round(hit.uv.y*(image.height-1))*image.width+Math.round(hit.uv.x*(image.width-1)))*4;surface.push(pixels[pixel]/255,pixels[pixel+1]/255,pixels[pixel+2]/255);
   const ids=[hit.face.a,hit.face.b,hit.face.c],vertices=ids.map(id=>new THREE.Vector3().fromBufferAttribute(geometry.attributes.position,id)),bary=THREE.Triangle.getBarycoord(hit.point,...vertices,new THREE.Vector3()),normal=new THREE.Vector3();ids.forEach((id,k)=>normal.addScaledVector(new THREE.Vector3().fromBufferAttribute(geometry.attributes.normal,id),bary.getComponent(k)));if(center[0]<0)normal.x=-normal.x;eyeNormals.push(...normal.normalize().toArray());
  }
  // Heal the original generated eye outlines before drawing larger eyelids.
  // Keep the surrounding skin at the patch boundary for an invisible join.
  const side=profile.skinTop.length-1;
  for(let j=0;j<=profile.rows;j++)for(let i=0;i<=profile.columns;i++){
   const x=(i/profile.columns*2-1)*profile.halfWidth,y=(j/profile.rows*2-1)*profile.halfHeight;
   const erase=(1-THREE.MathUtils.smoothstep(Math.abs(x),.021,.029))*(1-THREE.MathUtils.smoothstep(Math.abs(y+.003),.014,.022));
   const blend=THREE.MathUtils.clamp((y+.024)/.039,0,1),offset=(j*(profile.columns+1)+i)*3;
   for(let k=0;k<3;k++)surface[offset+k]=THREE.MathUtils.lerp(surface[offset+k],THREE.MathUtils.lerp(profile.skinBottom[side][i][k],profile.skinTop[side][i][k],blend),erase);
  }
  profile.depths.push(depths);profile.normals.push(eyeNormals);profile.skinSurface.push(surface);
 }
 asset.mesh=bytes.toString('base64');fs.writeFileSync(file,JSON.stringify(asset));fs.writeFileSync(path.join(folder,'eye-profile.json'),JSON.stringify(profile));console.log(JSON.stringify({centers:profile.centers,reference:'reference.jpg',eyeWidth:profile.eyeWidth*2,iris:'dark brown'}));
})().catch(e=>{console.error(e);process.exitCode=1});
